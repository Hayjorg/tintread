/* AimCam: aim with the phone camera, like a Wii sensor bar made of software.
   The big screen draws four marks in its corners. The phone's back camera finds them, works out how the
   screen sits in the picture, and so knows exactly which point of the screen the camera is aimed at.
   Frames are read on the phone only; no picture is ever sent anywhere.
   Needs vendor/aruco.js (js-aruco2, MIT). */
(function (g) {
  'use strict';
  // A layout says where the four marks sit, in the big screen's game coordinates (W x H), which may reach
  // outside the play area into the empty bars around it. { W, H, cell, border, rects: [{ id, x, y, s }] }
  const IDS = [0, 1, 2, 3]; // top-left, top-right, bottom-right, bottom-left
  let dict = null;
  function dictionary() { if (!dict) dict = new g.AR.Dictionary('ARUCO_MIP_36h12'); return dict; }
  // availX/availY: room in game units beside and above the play area; marks go there when they fit
  function layout(W, H, availX = 0, availY = 0, cell = 15, border = 2) {
    const cells = dictionary().markSize + 2 * border + 1.3, room = Math.max(availX, availY);
    if (room < cells * cell && room >= cells * 10) cell = Math.floor(room / cells); // shrink a little to stay out of the play area
    const s = dictionary().markSize * cell, b = border * cell, need = s + 2 * b + 2 * Math.max(3, cell * 0.45) + 4;
    let xs, ys;
    if (availX >= need) { xs = [-s - b, W + b]; ys = [b, H - b - s]; }
    else if (availY >= need) { xs = [b, W - b - s]; ys = [-s - b, H + b]; }
    else { xs = [b, W - b - s]; ys = [b, H - b - s]; }
    const pos = [[xs[0], ys[0]], [xs[1], ys[0]], [xs[1], ys[1]], [xs[0], ys[1]]];
    return { W, H, cell, border, rects: pos.map(([x, y], i) => ({ id: IDS[i], x, y, s })) };
  }
  const LAYOUT = { W: 880, H: 640, cell: 15, border: 2 };
  function markRects(L = LAYOUT) { return L.rects || layout(L.W, L.H, 0, 0, L.cell, L.border).rects; }
  // Draw the marks as small framed tin plates: a riveted metal frame, a cream face (the quiet zone the
  // detector needs) and dark ink. alpha fades them in and out.
  function drawMarks(ctx, L = LAYOUT, alpha = 1) {
    if (alpha <= 0.01) return;
    const d = dictionary(), n = d.markSize, inner = n - 2, c = L.cell, b = L.border * c, f = Math.max(3, c * 0.45);
    ctx.save(); ctx.globalAlpha = alpha;
    for (const r of markRects(L)) {
      const code = d.codeList[r.id], x0 = r.x - b - f, y0 = r.y - b - f, w = r.s + 2 * (b + f);
      const rr = (x, y, w, h, k) => { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.arcTo(x + w, y, x + w, y + h, k); ctx.arcTo(x + w, y + h, x, y + h, k); ctx.arcTo(x, y + h, x, y, k); ctx.arcTo(x, y, x + w, y, k); ctx.closePath(); };
      ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(x0 + 3, y0 + 4, w, w, f * 1.6); ctx.fill();                  // drop shadow
      const gr = ctx.createLinearGradient(x0, y0, x0 + w, y0 + w); gr.addColorStop(0, '#c9b27a'); gr.addColorStop(1, '#7d6a3e');
      ctx.fillStyle = gr; rr(x0, y0, w, w, f * 1.6); ctx.fill();                                           // brass frame
      ctx.fillStyle = '#5c4c2a'; for (const [px, py] of [[x0 + f / 2, y0 + f / 2], [x0 + w - f / 2, y0 + f / 2], [x0 + w - f / 2, y0 + w - f / 2], [x0 + f / 2, y0 + w - f / 2]]) { ctx.beginPath(); ctx.arc(px, py, f * 0.28, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#f4ecd6'; rr(r.x - b, r.y - b, r.s + 2 * b, r.s + 2 * b, c * 0.5); ctx.fill();      // cream face
      ctx.fillStyle = '#1b1d24'; ctx.fillRect(r.x, r.y, r.s, r.s);                                          // ink
      ctx.fillStyle = '#f4ecd6';
      for (let y = 0; y < inner; y++) for (let x = 0; x < inner; x++) if (code[y * inner + x] === '1') ctx.fillRect(r.x + (x + 1) * c, r.y + (y + 1) * c, c, c);
    }
    ctx.restore();
  }
  // solve a homography from >= 4 point pairs (least squares on the 8 unknowns)
  function homography(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < src.length; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const N = Array.from({ length: 8 }, () => new Array(9).fill(0));
    for (let r = 0; r < A.length; r++) for (let i = 0; i < 8; i++) { for (let j = 0; j < 8; j++) N[i][j] += A[r][i] * A[r][j]; N[i][8] += A[r][i] * b[r]; }
    for (let i = 0; i < 8; i++) {
      let p = i; for (let r = i + 1; r < 8; r++) if (Math.abs(N[r][i]) > Math.abs(N[p][i])) p = r;
      [N[i], N[p]] = [N[p], N[i]]; const d = N[i][i]; if (Math.abs(d) < 1e-12) return null;
      for (let j = i; j < 9; j++) N[i][j] /= d;
      for (let r = 0; r < 8; r++) if (r !== i) { const f = N[r][i]; if (f) for (let j = i; j < 9; j++) N[r][j] -= f * N[i][j]; }
    }
    const h = N.map(row => row[8]); h.push(1); return h;
  }
  const apply = (h, x, y) => { const w = h[6] * x + h[7] * y + h[8]; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };

  // From one camera picture (ImageData), find the marks and return where the picture's middle lands on the screen (0..1).
  function locate(detector, img, L = LAYOUT) {
    const found = detector.detect(img), rects = markRects(L), src = [], dst = [];
    for (const m of found) {
      const r = rects.find(q => q.id === m.id); if (!r) continue;
      const sc = [[r.x, r.y], [r.x + r.s, r.y], [r.x + r.s, r.y + r.s], [r.x, r.y + r.s]];
      m.corners.forEach((c, i) => { src.push([c.x, c.y]); dst.push(sc[i]); });
    }
    if (src.length < 12) return { marks: src.length / 4, point: null }; // three marks or more: two alone can tilt the fix
    const h = homography(src, dst); if (!h) return { marks: found.length, point: null };
    const [u, v] = apply(h, img.width / 2, img.height / 2);
    return { marks: src.length / 4, point: [u / L.W, v / L.H] };
  }

  // Run on the phone: open the back camera and call onFix({ x, y, marks, ms }) for every picture read.
  // Pictures are read in a background worker so the game controls never wait on the camera.
  async function start(onFix, opts = {}) {
    const w = opts.width || 800;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.srcObject = stream; await video.play();
    let stop = false, busy = false, worker = null;
    const base = opts.base || '';
    try { if (g.Worker && g.OffscreenCanvas && g.createImageBitmap) worker = new Worker(base + 'aimcam-worker.js?v=' + (opts.v || 1)); } catch (e) { worker = null; }
    let det = null, cv = null, ctx = null;
    if (worker) worker.onmessage = e => { busy = false; const d = e.data; d.age = performance.now() - d.t; if (!stop) onFix(d); };
    else { det = new g.AR.Detector({ dictionaryName: 'ARUCO_MIP_36h12' }); cv = document.createElement('canvas'); ctx = cv.getContext('2d', { willReadFrequently: true }); }
    const step = async () => {
      if (stop) return;
      const vw = video.videoWidth, vh = video.videoHeight;
      if (vw && !busy) {
        const h = Math.round(w * vh / vw), L = (opts.layout && opts.layout()) || LAYOUT;
        if (worker) {
          busy = true;
          try { const bmp = await createImageBitmap(video, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' }); worker.postMessage({ bmp, L, t: performance.now() }, [bmp]); } catch (e) { busy = false; }
        } else {
          cv.width = w; cv.height = h; ctx.drawImage(video, 0, 0, w, h);
          const t = performance.now(), r = locate(det, ctx.getImageData(0, 0, w, h), L);
          onFix({ x: r.point ? r.point[0] : null, y: r.point ? r.point[1] : null, marks: r.marks, ms: performance.now() - t });
        }
      }
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(step); else requestAnimationFrame(step);
    };
    step();
    return { worker: !!worker, stop() { stop = true; try { worker && worker.terminate(); } catch (e) {} stream.getTracks().forEach(t => t.stop()); } };
  }

  g.AimCam = { LAYOUT, layout, markRects, drawMarks, homography, apply, locate, start };
})(typeof window !== 'undefined' ? window : globalThis);
