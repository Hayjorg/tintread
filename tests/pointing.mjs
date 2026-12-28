import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const pg = await (await b.newContext({ hasTouch: true, isMobile: true })).newPage();
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('http://localhost:8080/index.html'); await pg.waitForTimeout(400);
const out = await pg.evaluate(() => {
  const T = __tt, D = Math.PI / 180;
  const qa = (ax, deg) => { const h = deg * D / 2, s = Math.sin(h); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(h)]; };
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const X = [1, 0, 0], Z = [0, 0, 1];
  const holds = { 'flat remote': [0, 0, 0, 1], 'remote tipped down 30': qa(X, -30), 'remote tipped up 25': qa(X, 25), 'upright camera': qa(X, 90), 'upright, leaning back 20': qa(X, 70), 'flat facing east': qa(Z, -90), 'flat, rolled 25': qm(qa([0, 1, 0], 25), [0, 0, 0, 1]) };
  const res = {};
  for (const [name, h] of Object.entries(holds)) {
    T.R.gyro = true; T.R.sens = 1; T.R.flipX = T.R.flipY = false; T.P.centered = false;
    T.pointAt(T.matFromQuat(h)); // first reading centers
    const r = {};
    // world moves: right = turn clockwise about world up; up = tip about the world horizontal axis across the pointing direction
    const [hd] = (() => { T.P.centered = true; return [T.P.h0]; })();
    const right = qm(qa(Z, -10), h);
    const across = [Math.cos(hd * D), -Math.sin(hd * D), 0]; // east when pointing north
    const up = qm(qa(across, 7), h);
    T.pointAt(T.matFromQuat(right)); r.right = [+(T.R.x - 0.5).toFixed(3), +(T.R.y - 0.5).toFixed(3)];
    T.pointAt(T.matFromQuat(up)); r.up = [+(T.R.x - 0.5).toFixed(3), +(T.R.y - 0.5).toFixed(3)];
    T.pointAt(T.matFromQuat(h)); r.back = [+(T.R.x - 0.5).toFixed(3), +(T.R.y - 0.5).toFixed(3)];
    r.axis = T.P.axis; res[name] = r;
  }
  // deviceorientation angles agree with the quaternion path: flat, alpha 0 -> turn right is alpha -10
  T.P.centered = false; T.pointAt(T.matFromEuler(0, 0, 0)); T.pointAt(T.matFromEuler(-10, 0, 0)); const e1 = T.R.x - 0.5; T.pointAt(T.matFromEuler(0, 8, 0)); const e2 = T.R.y - 0.5;
  res['euler flat'] = { right: [+e1.toFixed(3)], up: [0, +e2.toFixed(3)] };
  return res;
});
let ok = true;
for (const [k, r] of Object.entries(out)) {
  const good = r.right[0] > 0.1 && Math.abs(r.right[1] ?? 0) < 0.02 && r.up[1] < -0.1 && Math.abs(r.up[0]) < 0.02 && (!r.back || (Math.abs(r.back[0]) < 0.001 && Math.abs(r.back[1]) < 0.001));
  ok &&= good; console.log(good ? 'ok  ' : 'BAD ', k, JSON.stringify(r));
}
console.log(ok ? 'PASS absolute pointing' : 'FAIL absolute pointing');
await b.close();
