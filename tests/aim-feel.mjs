import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const pg = await b.newPage(); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto('http://127.0.0.1:8080/index.html?noassist'); await pg.waitForTimeout(400);
const r = await pg.evaluate(async () => {
  const T = __tt, W = 880, gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += Math.random(); return u - 3; };
  async function run(mode) {
    const ph = { gyro: mode === 'pred', lag: 30, x: 0.5, y: 0.5, last: 0 }; let fx, fy;
    if (mode === 'old') { fx = T.oneEuro(); fy = T.oneEuro(); }
    const aim = () => { if (mode === 'old') { if (ph.ax == null || ph.stamp !== ph.last) { ph.stamp = ph.last; ph.ax = fx(ph.x * W); ph.ay = fy(ph.y * 640); } return [ph.ax, ph.ay]; } return T.phoneAim(ph); };
    const rest = [], lag = []; let over = 0; const t0 = performance.now(); let lastMsg = 0;
    while (performance.now() - t0 < 2600) {
      const t = (performance.now() - t0) / 1000;
      const tr = t => t < 1.2 ? 0.5 : 0.5 + Math.min(0.35, (t - 1.2) * 0.5); const truth = tr(t);
      if (performance.now() - lastMsg >= 30) { lastMsg = performance.now(); ph.x = tr(t - 0.03) + gauss() * 0.003; ph.last = performance.now(); } // relay updates every 30 ms, hand tremor
      const [ax] = aim();
      if (t > 0.5 && t < 1.2) rest.push(ax);
      if (t > 1.4 && t < 1.85) lag.push(truth * W - ax); if (t > 1.9) over = Math.max(over, ax - 0.85 * W);
      await new Promise(r => requestAnimationFrame(r));
    }
    const m = rest.reduce((a, b) => a + b, 0) / rest.length, sd = Math.sqrt(rest.reduce((a, b) => a + (b - m) ** 2, 0) / rest.length);
    return { restJitterPx: +sd.toFixed(2), swingLagPx: +(lag.reduce((a, b) => a + b, 0) / lag.length).toFixed(1), overshootAtStopPx: +over.toFixed(1) };
  }
  return { before: await run('old'), smoothed: await run('new'), withPrediction: await run('pred') };
});
console.log(JSON.stringify(r));
await b.close();
