/* PhonePad: turn phones into point-and-press controllers for a game on a big screen.
   Plain script, no build step. Needs peerjs.min.js loaded first for the fast direct link (optional).
   Host (big screen):   const host = PhonePad.host({ onInput, onJoin });  host.code
   Controller (phone):  const pad = PhonePad.controller({ code, slot, onStatus });  pad.press('fire'), pad.stick(x, y), pad.aim(x, y)
   Inputs arrive as absolute state, so a lost or repeated message never breaks anything. */
(function (global) {
  'use strict';
  const now = () => performance.now();
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const DEFAULTS = {
    brokers: [{ url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' }, { url: 'wss://broker.hivemq.com:8884/mqtt' }],
    peer: { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] } },
    prefix: 'phonepad/v1/', directHz: 60, relayGapMs: 80
  };

  /* Tiny MQTT 3.1.1 over WebSocket, QoS 0: enough for a public relay. */
  function mqtt(url, onMsg, onState, auth) {
    let ws = null, up = false, stop = false, backoff = 1000, ping = null;
    const subs = new Set(), enc = new TextEncoder(), dec = new TextDecoder();
    const vlen = n => { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; o.push(b); } while (n > 0); return o; };
    const str = x => { const b = enc.encode(x); return [b.length >> 8, b.length & 255, ...b]; };
    const pkt = (h, body) => new Uint8Array([h, ...vlen(body.length), ...body]);
    const send = u => { try { if (ws && ws.readyState === 1) ws.send(u); } catch (e) {} };
    const subPkt = t => send(pkt(0x82, [0, 1, ...str(t), 0]));
    function parse(d) {
      let i = 0;
      while (i < d.length) {
        const h = d[i]; let mul = 1, l = 0, j = i + 1, b;
        do { b = d[j++]; l += (b & 127) * mul; mul *= 128; } while (b & 128 && j < d.length);
        const body = d.subarray(j, j + l); i = j + l;
        if (h >> 4 === 2 && body[1] === 0) { up = true; backoff = 1000; subs.forEach(subPkt); clearInterval(ping); ping = setInterval(() => send(new Uint8Array([0xC0, 0])), 25000); onState && onState(true); }
        else if (h >> 4 === 3) { const tl = (body[0] << 8) | body[1], off = 2 + tl + (((h >> 1) & 3) ? 2 : 0); try { onMsg(dec.decode(body.subarray(2, 2 + tl)), dec.decode(body.subarray(off))); } catch (e) {} }
      }
    }
    function open() {
      try { ws = new WebSocket(url, 'mqtt'); } catch (e) { retry(); return; }
      ws.binaryType = 'arraybuffer';
      const cid = str('pp' + Math.random().toString(36).slice(2, 12)), a = auth && auth.user;
      ws.onopen = () => send(pkt(0x10, [...str('MQTT'), 4, a ? 0xC2 : 2, 0, 60, ...cid, ...(a ? [...str(auth.user), ...str(auth.pass || '')] : [])]));
      ws.onmessage = e => parse(new Uint8Array(e.data));
      ws.onclose = () => { up = false; clearInterval(ping); onState && onState(false); retry(); };
      ws.onerror = () => {};
    }
    function retry() { if (stop) return; setTimeout(open, backoff); backoff = Math.min(backoff * 2, 8000); }
    open();
    return { sub(t) { subs.add(t); if (up) subPkt(t); }, pub(t, m) { if (up) send(pkt(0x30, [...str(t), ...enc.encode(m)])); }, get up() { return up; },
      close() { stop = true; clearInterval(ping); try { send(new Uint8Array([0xE0, 0])); ws && ws.close(); } catch (e) {} } };
  }
  function relay(brokers, onMsg, onState) {
    const cs = brokers.map(b => mqtt(b.url, onMsg, onState, b));
    return { sub: t => cs.forEach(c => c.sub(t)), pub: (t, m) => cs.forEach(c => c.pub(t, m)), get up() { return cs.some(c => c.up); }, close: () => cs.forEach(c => c.close()) };
  }

  /* One-euro filter: steady when still, no lag when moving fast. */
  function oneEuro(minCut = 1.2, beta = 0.02) {
    let x = null, dx = 0, t0 = 0;
    const a = (cut, dt) => { const r = 2 * Math.PI * cut * dt; return r / (r + 1); };
    return v => { const t = now() / 1000; if (x == null) { x = v; t0 = t; return v; } const dt = Math.max(1e-3, t - t0); t0 = t;
      const d = (v - x) / dt; dx += a(1, dt) * (d - dx); x += a(minCut + beta * Math.abs(dx), dt) * (v - x); return x; };
  }
  const makeCode = () => { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += L[(Math.random() * L.length) | 0]; return s; };
  const fin = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };

  /* ---------- Host: the big screen ---------- */
  function host(opts = {}) {
    const o = Object.assign({}, DEFAULTS, opts), players = new Map(), conns = new Set();
    const code = o.code || makeCode(), T = k => o.prefix + code + '/' + k;
    let peer = null;
    const send = obj => { const m = JSON.stringify(obj); rl.pub(T('host'), m); for (const c of conns) { try { if (c.open) c.send(obj); } catch (e) {} } };
    function onMsg(d) {
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return; } }
      if (!d || typeof d.id !== 'string' || d.id.length > 40) return;
      if (d.k === 'ping' && Number.isFinite(d.t)) { send({ k: 'pong', id: d.id, t: d.t }); return; }
      if (d.k !== 'pad') return;
      let p = players.get(d.id), fresh = false;
      if (!p) { p = { id: d.id, slot: d.s === 1 ? 1 : d.s | 0, presses: {}, fx: oneEuro(), fy: oneEuro() }; players.set(d.id, p); fresh = true; }
      p.slot = fin(d.s, 0, 7, p.slot) | 0;
      p.x = fin(d.x, 0, 1, p.x ?? 0.5); p.y = fin(d.y, 0, 1, p.y ?? 0.5); p.sx = fin(d.mx, -1, 1, 0); p.sy = fin(d.my, -1, 1, 0);
      p.ax = p.fx(p.x); p.ay = p.fy(p.y); p.last = now();
      if (fresh && o.onJoin) o.onJoin(p);
      const b = d.b && typeof d.b === 'object' ? d.b : {};
      for (const k of Object.keys(b).slice(0, 8)) { const n = fin(b[k], 0, 1e9, 0); const was = p.presses[k]; p.presses[k] = n; if (n !== was && !(fresh && was == null)) o.onPress && o.onPress(p, k); }
      o.onInput && o.onInput(p);
    }
    const rl = relay(o.brokers, (t, m) => { if (t === T('pad')) onMsg(m); }, () => o.onStatus && o.onStatus(status()));
    rl.sub(T('pad'));
    if (global.Peer && !o.noDirect) {
      peer = new global.Peer(o.prefix.replace(/\W/g, '') + '-' + code.toLowerCase(), o.peer);
      peer.on('connection', c => { conns.add(c); c.on('data', onMsg); c.on('close', () => conns.delete(c)); });
      peer.on('open', () => o.onStatus && o.onStatus(status()));
      peer.on('error', () => {});
    }
    const status = () => ({ relay: rl.up, direct: !!(peer && peer.open), players: players.size });
    const beat = setInterval(() => send({ k: 'host', code, ids: [...players.keys()] }), 900);
    return { code, players, send, status, close() { clearInterval(beat); rl.close(); try { peer && peer.destroy(); } catch (e) {} } };
  }

  /* ---------- Controller: the phone ---------- */
  function controller(opts = {}) {
    const o = Object.assign({}, DEFAULTS, opts), code = String(o.code || '').toUpperCase(), T = k => o.prefix + code + '/' + k;
    const st = { id: 'p' + Math.random().toString(36).slice(2, 10), s: o.slot | 0, x: 0.5, y: 0.5, mx: 0, my: 0, b: {} };
    let conn = null, peer = null, last = 0, lastKey = '', lastSent = 0, lastPing = 0, rtt = 0, hostSeen = 0, tilt = null;
    const direct = () => !!(conn && conn.open);
    const rawSend = obj => { if (direct()) conn.send(obj); else rl.pub(T('pad'), JSON.stringify(obj)); };
    function onMsg(d) {
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return; } }
      if (!d) return;
      if (d.k === 'pong' && d.id === st.id) { const ms = now() - d.t; rtt = rtt ? rtt * 0.7 + ms * 0.3 : ms; }
      if (d.k === 'host' || d.k === 'pong') hostSeen = now();
      o.onStatus && o.onStatus(status());
    }
    function flush(force) {
      const t = now(), gap = direct() ? 1000 / o.directHz - 1 : o.relayGapMs;
      if (!force && t - last < gap) return;
      last = t;
      if (t - lastPing > (direct() ? 2000 : 4000)) { lastPing = t; try { rawSend({ k: 'ping', id: st.id, t }); } catch (e) {} }
      const key = JSON.stringify([st.s, st.x.toFixed(3), st.y.toFixed(3), st.mx.toFixed(2), st.my.toFixed(2), st.b]);
      if (!force && key === lastKey && t - lastSent < (direct() ? 250 : 1000)) return;
      lastKey = key; lastSent = t;
      try { rawSend({ k: 'pad', id: st.id, s: st.s, x: +st.x.toFixed(4), y: +st.y.toFixed(4), mx: +st.mx.toFixed(3), my: +st.my.toFixed(3), b: st.b }); } catch (e) {}
    }
    const rl = relay(o.brokers, (t, m) => { if (t === T('host')) onMsg(m); }, () => o.onStatus && o.onStatus(status()));
    rl.sub(T('host'));
    if (global.Peer && !o.noDirect) {
      peer = new global.Peer(o.peer);
      const link = () => { if (!peer || peer.destroyed) return; conn = peer.connect(o.prefix.replace(/\W/g, '') + '-' + code.toLowerCase(), { reliable: false, serialization: 'json' }); conn.on('data', onMsg); conn.on('close', () => setTimeout(link, 3000)); };
      peer.on('open', link); peer.on('error', () => {});
    }
    const loop = setInterval(() => flush(false), 8);
    function status() { return { connected: now() - hostSeen < 2500, route: direct() ? 'direct' : 'relay', delayMs: rtt ? Math.round(rtt / 2) : null }; }
    // Tilt pointing from the gyro: soft dead zone, faster movement goes further, recenter any time.
    function onMotion(e) {
      const r = e.rotationRate; if (!r || r.alpha == null || !tilt) return;
      tilt.got = true;
      // rotationRate alpha/beta/gamma are rates about the phone's X/Y/Z axes (spec; Chrome and Safari agree).
      // Project them on the gravity "up" direction so any hold works. iOS reports gravity with the opposite sign.
      const g = e.accelerationIncludingGravity, w = [r.alpha || 0, r.beta || 0, r.gamma || 0], up = tilt.up || (tilt.up = [0, 0.5, 0.86]);
      if (g && g.x != null) { const sg = /iPhone|iPad|iPod/.test(navigator.userAgent) ? -1 : 1, n = Math.hypot(g.x, g.y, g.z) || 1; for (let i = 0; i < 3; i++) up[i] = up[i] * 0.8 + sg * [g.x, g.y, g.z][i] / n * 0.2; }
      const un = Math.hypot(...up) || 1, u = up.map(c => c / un), pn = Math.hypot(u[2], u[1]) || 1, p = [0, u[2] / pn, -u[1] / pn];
      const a = [p[1] * u[2] - p[2] * u[1], p[2] * u[0] - p[0] * u[2], p[0] * u[1] - p[1] * u[0]], an = Math.hypot(...a) || 1;
      let dt = e.interval || 16; dt = Math.min(dt > 1 ? dt / 1000 : dt, 0.05);
      const soft = v => { const a = Math.abs(v); return a < tilt.dead ? 0 : Math.sign(v) * (a - tilt.dead); };
      const gain = v => 1 + Math.min(1.5, Math.abs(v) / 120);
      const yaw = soft(w[0] * u[0] + w[1] * u[1] + w[2] * u[2]) * (tilt.flipX ? -1 : 1), pitch = soft((w[0] * a[0] + w[1] * a[1] + w[2] * a[2]) / an) * (tilt.flipY ? -1 : 1);
      st.x = clamp(st.x - yaw * gain(yaw) * dt / tilt.fovX * tilt.sens, 0, 1);
      st.y = clamp(st.y - pitch * gain(pitch) * dt / tilt.fovY * tilt.sens, 0, 1);
      o.onAim && o.onAim(st.x, st.y); flush(false);
    }
    return {
      get state() { return st; }, status,
      /** count a button press (fire, mine, jump…) and send it at once */
      press(name) { st.b[name] = (st.b[name] || 0) + 1; try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} flush(true); },
      /** drive stick, -1..1 each way */
      stick(x, y) { st.mx = clamp(x, -1, 1); st.my = clamp(y, -1, 1); flush(false); },
      /** absolute aim, 0..1 across and down the big screen */
      aim(x, y) { st.x = clamp(x, 0, 1); st.y = clamp(y, 0, 1); flush(false); },
      /** trackpad-style relative aim with acceleration */
      nudge(dxPx, dyPx, w, h, sens = 1) { const sp = Math.hypot(dxPx, dyPx), k = 0.9 + Math.min(1.6, sp / 14); this.aim(st.x + dxPx / w * k * sens, st.y + dyPx / h * k * sens); },
      center() { st.x = 0.5; st.y = 0.5; flush(true); },
      /** start tilt pointing; call from a tap. Resolves true if motion data arrives. */
      async tilt(settings = {}) {
        tilt = Object.assign({ sens: 1, dead: 0.4, fovX: 48, fovY: 34, flat: true, got: false }, settings);
        try { if (global.DeviceMotionEvent && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission(); } catch (e) {}
        addEventListener('devicemotion', onMotion);
        await new Promise(r => setTimeout(r, 1200));
        if (!tilt.got) { removeEventListener('devicemotion', onMotion); tilt = null; return false; }
        return true;
      },
      setSlot(s) { st.s = s | 0; flush(true); },
      close() { clearInterval(loop); removeEventListener('devicemotion', onMotion); rl.close(); try { peer && peer.destroy(); } catch (e) {} }
    };
  }

  global.PhonePad = { host, controller, oneEuro, defaults: DEFAULTS };
})(typeof window !== 'undefined' ? window : globalThis);
