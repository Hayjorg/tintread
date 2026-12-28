// Press-to-shell latency: time from a FIRE press on the phone to a new shell existing on the big screen (game started).
import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const route = process.argv[2] || 'relay', BASE = 'http://127.0.0.1:8080/index.html';
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const init = route === 'relay'
  ? () => { window.TT_BROKERS = [{ url: 'ws://127.0.0.1:8883' }]; window.TT_PEER_OPTS = { host: '127.0.0.1', port: 9999, path: '/', secure: false }; }
  : () => { window.TT_BROKERS = [{ url: 'ws://127.0.0.1:1' }]; window.TT_PEER_OPTS = { host: '127.0.0.1', port: 9000, path: '/', secure: false }; };
const mk = async m => { const c = await b.newContext(m ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }); await c.addInitScript(init); return c.newPage(); };
const tv = await mk(false); await tv.goto(BASE); await tv.waitForTimeout(1200);
const code = await tv.textContent('#pCode');
const ph = await mk(true); await ph.goto(BASE + '#remote'); await ph.waitForTimeout(300);
await ph.fill('#rCode', code); await ph.click('#rSlots button[data-s="0"]'); await ph.click('#rGo');
await ph.waitForFunction(() => /connected/.test(document.getElementById('rStat').textContent), null, { timeout: 20000 });
await tv.evaluate(() => { __tt.startGame(0); __tt.G.tanks.forEach(t => { if (t.side) t.alive = false; t.t = t.t; }); });
await tv.evaluate(() => { __tt.G.tanks.find(t => t.side === 1).alive = true; __tt.G.tanks.find(t => t.side === 1).x = 9999; });
await tv.waitForFunction(() => __tt.G.phase === 'play', null, { timeout: 5000 });
await tv.evaluate(() => { window.__shots = []; const of = __tt.G.shells; setInterval(() => {}, 1000); const push = Array.prototype.push; __tt.G.shells.push = function (...a) { window.__shots.push(Date.now()); return push.apply(this, a); }; });
const lat = [];
for (let i = 0; i < 25; i++) {
  const n0 = await tv.evaluate(() => window.__shots.length);
  await tv.evaluate(() => { __tt.G.tanks[0].cd = 0; __tt.G.shells.length = 0; __tt.G.tanks[0].shellsOut = 0; });
  const t0 = await ph.evaluate(() => { const t = Date.now(); document.getElementById('rFire').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return t; });
  await tv.waitForFunction(n => window.__shots.length > n, n0, { timeout: 3000 }).catch(() => {});
  const t1 = await tv.evaluate(n => window.__shots[n], n0); if (t1) lat.push(t1 - t0);
  await ph.waitForTimeout(120);
}
lat.sort((a, b) => a - b);
console.log(route, 'press-to-shell ms: median', lat[lat.length >> 1], 'p90', lat[Math.floor(lat.length * 0.9)], 'n', lat.length);
await b.close();
