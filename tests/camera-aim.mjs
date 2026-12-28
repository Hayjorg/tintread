import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const init = () => { window.TT_PEER_OPTS = { host: '127.0.0.1', port: 9000, path: '/', secure: false }; window.TT_BROKERS = [{ url: 'ws://127.0.0.1:8883' }]; window.TT_ROOM = 'ws://127.0.0.1:8787'; };
const ctx = async (m) => { const c = await b.newContext(m ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }); await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); return p; };
const tv = await ctx(false); await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
await tv.click('#bPhones'); await tv.waitForTimeout(2000); const code = await tv.textContent('#pCode');
const ph = await ctx(true); await ph.goto('http://localhost:8080/index.html'); await ph.waitForTimeout(300);
await ph.click('#bBeRemote'); await ph.fill('#rCode', code); await ph.click('#rGo'); await ph.waitForTimeout(3000);
await ph.evaluate(() => { __tt.R.cam = true; });
await tv.click('#bPhonesClose'); await tv.evaluate(() => document.getElementById('bStart').click()); await tv.waitForTimeout(4000);
const info = await tv.evaluate(() => ({ want: __tt.camWanted(), lay: window.AimCam && __tt.camLayout(), V: { ...__tt.VIEW, top: document.getElementById('cv').getBoundingClientRect().top, left: document.getElementById('cv').getBoundingClientRect().left } }));
console.log('tv draws marks:', info.want, 'outside the play area:', info.lay && info.lay.rects[0].x < 0, JSON.stringify(info.lay && info.lay.rects.map(r => [Math.round(r.x), Math.round(r.y)])));
const mk = await ph.evaluate(() => __tt.R.mk && __tt.R.mk.rects.map(r => [r.x, r.y, r.s]));
console.log('phone got layout:', JSON.stringify(mk));
const shot = (await tv.screenshot({ type: 'png' })).toString('base64');
await ph.evaluate(() => __tt.loadAimCam()); await ph.waitForTimeout(500);
const res = await ph.evaluate(async ({ shot, V }) => {
  const im = new Image(); im.src = 'data:image/png;base64,' + shot; await im.decode();
  const sc = document.createElement('canvas'); sc.width = im.width; sc.height = im.height; sc.getContext('2d').drawImage(im, 0, 0);
  const S = sc.getContext('2d').getImageData(0, 0, sc.width, sc.height), dpr = V.dpr;
  const toGame = (px, py) => [((px - V.left) * dpr - V.ox) / V.s, ((py - V.top) * dpr - V.oy) / V.s];
  const out = [], det = new AR.Detector({ dictionaryName: 'ARUCO_MIP_36h12' });
  const poses = [[0.22, 0.5, 0.5, 0], [0.38, 0.45, 0.55, 0.05], [0.3, 0.62, 0.4, -0.08], [0.5, 0.5, 0.5, 0.1]]; // screen width fraction, center x, y, roll
  for (const [frac, cx, cy, roll] of poses) {
    const CW = 800, CH = 450, sw = CW * frac, sh = sw * S.height / S.width;
    const corners = [[-sw / 2, -sh / 2], [sw / 2, -sh / 2], [sw / 2, sh / 2], [-sw / 2, sh / 2]].map(([x, y]) => [CW * cx + x * Math.cos(roll) - y * Math.sin(roll), CH * cy + x * Math.sin(roll) + y * Math.cos(roll)]);
    const H = AimCam.homography(corners, [[0, 0], [S.width, 0], [S.width, S.height], [0, S.height]]); // camera -> screenshot
    const img = new ImageData(CW, CH);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const [u, v] = AimCam.apply(H, x + .5, y + .5), i = (y * CW + x) * 4; let r = 20, g = 20, bl = 24;
      if (u >= 0 && v >= 0 && u < S.width && v < S.height) { const j = ((v | 0) * S.width + (u | 0)) * 4; r = S.data[j]; g = S.data[j + 1]; bl = S.data[j + 2]; }
      const n = (Math.random() - .5) * 14; img.data[i] = r * .85 + 15 + n; img.data[i + 1] = g * .85 + 15 + n; img.data[i + 2] = bl * .85 + 18 + n; img.data[i + 3] = 255; }
    const t = performance.now(), r = AimCam.locate(det, img, __tt.R.mk), ms = performance.now() - t;
    const [tu, tv] = AimCam.apply(H, CW / 2, CH / 2), truth = toGame(tu, tv);
    out.push({ pose: [frac, cx, cy, roll], marks: r.marks, truth: truth.map(Math.round), got: r.point && [Math.round(r.point[0] * 880), Math.round(r.point[1] * 640)], err: r.point ? +Math.hypot(r.point[0] * 880 - truth[0], r.point[1] * 640 - truth[1]).toFixed(1) : null, ms: Math.round(ms) });
  }
  return out;
}, { shot, V: info.V });
for (const r of res) console.log(JSON.stringify(r));
// fusion: orientation says center, camera says (0.7, 0.3); aim should move to the camera point and keep following orientation
const fu = await ph.evaluate(() => { const T = __tt; T.R.gyro = true; T.P.centered = false; T.R.cam = true; T.CAM.ox = T.CAM.oy = 0;
  for (let i = 0; i < 10; i++) T.pointAt(T.matFromEuler(0, 90, 0));
  for (let i = 0; i < 8; i++) T.onCamFix({ x: 0.7, y: 0.3, marks: 4, ms: 0 });
  T.pointAt(T.matFromEuler(0, 90, 0)); const a = [T.R.x, T.R.y];
  T.pointAt(T.matFromEuler(-5, 90, 0)); const b2 = [T.R.x, T.R.y];
  return { afterFix: a.map(v => +v.toFixed(3)), afterTurnRight: b2.map(v => +v.toFixed(3)), axis: T.P.axis }; });
console.log('fusion', JSON.stringify(fu));
await b.close();
