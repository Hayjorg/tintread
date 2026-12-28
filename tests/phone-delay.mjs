// Pairs a phone page with a big-screen page on this computer (no internet needed) and times the drive stick
// from the thumb moving to the big screen knowing about it. Fails when the code itself adds a noticeable wait.
import { serve, launch, open, pair } from './local.mjs';
const s = await serve(), b = await launch();
const tv = await open(b, s, { viewport: { width: 1280, height: 720 } });
const ph = await open(b, s, { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }, '#remote');
await pair(tv, ph); await ph.waitForTimeout(2500);
await tv.evaluate(() => { window.got = []; const o = __tt.phones.values().next().value; let mx = o.mx; Object.defineProperty(o, 'mx', { get: () => mx, set(v) { if (v !== mx) got.push([v, performance.timeOrigin + performance.now()]); mx = v; } }); });
const sent = await ph.evaluate(async () => {
  const out = [], e = document.getElementById('rStick'), q = e.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2;
  const at = (t, x) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: x, clientY: cy })); at('pointerdown', cx);
  for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 43 + Math.random() * 17)); at('pointermove', cx + 5 + i * 0.8); out.push([+__tt.R.mx.toFixed(3), performance.timeOrigin + performance.now()]); }
  return out;
});
await tv.waitForTimeout(200);
const got = await tv.evaluate(() => got), d = sent.map(([v, t]) => { const g = got.find(x => x[0] === v); return g ? g[1] - t : null; }).filter(x => x != null).sort((x, y) => x - y);
const mid = d[d.length >> 1], errs = [...tv.errs, ...ph.errs], ok = d.length >= 55 && mid < 8 && !errs.length;
console.log(`${ok ? 'PASS' : 'FAIL'}: stick to screen median ${mid?.toFixed(1)} ms, p90 ${d[Math.floor(d.length * 0.9)]?.toFixed(1)} ms, ${d.length} of ${sent.length} moves seen`, errs.join('; '));
await b.close(); s.close(); process.exit(ok ? 0 : 1);
