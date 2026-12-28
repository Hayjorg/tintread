import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const BASE = 'http://127.0.0.1:8080/index.html';
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const init = () => { window.TT_BROKERS = [{ url: 'ws://127.0.0.1:8883' }]; window.TT_PEER_OPTS = { host: '127.0.0.1', port: 9999, path: '/', secure: false }; };
const mk = async (mobile) => { const c = await b.newContext(mobile ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }); await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); return p; };
const tv = await mk(false); await tv.goto(BASE); await tv.waitForTimeout(800);
const code = await tv.textContent('#pCode'); console.log('code', code);
const join = async (slot) => { const ph = await mk(true); await ph.goto(BASE + '#remote'); await ph.waitForTimeout(300); await ph.fill('#rCode', code); await ph.click(`#rSlots button[data-s="${slot}"]`); await ph.click('#rGo'); return ph; };
const p1 = await join(0), p2 = await join(1);
await tv.waitForTimeout(2500);
console.log('stat', await p1.textContent('#rStat'), '|', await p2.textContent('#rStat'));
console.log('slots', await tv.evaluate(() => JSON.stringify(__tt.slots)));
// start from phone FIRE (st flag) like a couch would
await p1.dispatchEvent('#rFire', 'pointerdown');
await tv.waitForFunction(() => __tt.G.phase === 'play', null, { timeout: 8000 }).catch(() => {});
console.log('phase', await tv.evaluate(() => __tt.G.phase), 'tanks', await tv.evaluate(() => __tt.G.tanks.filter(t => t.side === 0).map(t => t.slot).join()));
// drive both: hold stick right
const hold = async (ph, dx) => { const bx = await ph.locator('#rStick').boundingBox(); const cx = bx.x + bx.width / 2, cy = bx.y + bx.height / 2;
  await ph.dispatchEvent('#rStick', 'pointerdown', { clientX: cx + dx, clientY: cy, pointerId: 5, isPrimary: true }); return () => ph.dispatchEvent('#rStick', 'pointerup', { pointerId: 5 }); };
const xs0 = await tv.evaluate(() => __tt.G.tanks.filter(t => t.side === 0).map(t => Math.round(t.x)));
const r1 = await hold(p1, 60), r2 = await hold(p2, 60);
await tv.waitForTimeout(1200); await r1(); await r2();
const xs1 = await tv.evaluate(() => __tt.G.tanks.filter(t => t.side === 0).map(t => Math.round(t.x)));
console.log('moved', xs0, '->', xs1);
await p1.dispatchEvent('#rFire', 'pointerdown'); await p2.dispatchEvent('#rFire', 'pointerdown'); await tv.waitForTimeout(400);
console.log('fired by slot', await tv.evaluate(() => [...new Set(__tt.G.shells.map(s => s.owner.slot))].join()), 'phones f', await tv.evaluate(() => [...__tt.phones.values()].map(p => p.f).join()));
// rules: P1 down, P2 clears -> next level with both back
const r = await tv.evaluate(async () => { const G = __tt.G, out = {}; const ps = G.tanks.filter(t => t.side === 0);
  ps[0].alive = false; G.tanks.forEach(t => { if (t.side) t.alive = false; }); __tt.update(1 / 60); out.afterClear = G.phase;
  for (let i = 0; i < 90; i++) __tt.update(1 / 30); out.level = G.level; out.playersBack = G.tanks.filter(t => t.side === 0 && t.alive).length;
  for (let i = 0; i < 70; i++) __tt.update(1 / 30); out.phase2 = G.phase;
  G.tanks.filter(t => t.side === 0).forEach(t => t.alive = false); const lives = G.lives; __tt.update(1 / 60); out.both = G.phase; for (let i = 0; i < 90; i++) __tt.update(1 / 30); out.livesLost = lives - G.lives; out.after = G.phase; return out; });
console.log('rules', JSON.stringify(r));
// reconnect: reload phone 2 and connect again
await p2.reload(); await p2.waitForTimeout(400); await p2.click('#bBeRemote').catch(() => {}); await p2.fill('#rCode', code); await p2.click('#rSlots button[data-s="1"]'); await p2.click('#rGo');
await tv.waitForTimeout(2500);
console.log('after reload', await p2.textContent('#rStat'), await tv.evaluate(() => JSON.stringify(__tt.slots.map(s => s.type))));
// late join: player 2 off, phone claims mid-level
await tv.evaluate(() => { __tt.slots[1].type = 'off'; __tt.slots[1].phone = null; __tt.loadLevel(2); __tt.G.phase = 'play'; });
const p3 = await join(1); await tv.waitForTimeout(2500);
console.log('late join tanks', await tv.evaluate(() => __tt.G.tanks.filter(t => t.side === 0).map(t => t.slot).join()));
await b.close();
