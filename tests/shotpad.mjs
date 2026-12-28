import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const init = () => { window.TT_PEER_OPTS = { host: '127.0.0.1', port: 9000, path: '/', secure: false }; window.TT_BROKERS = [{ url: 'ws://127.0.0.1:8883' }]; window.TT_ROOM = 'ws://127.0.0.1:8787'; };
const tvc = await b.newContext({ viewport: { width: 1280, height: 720 } }); await tvc.addInitScript(init); const tv = await tvc.newPage();
await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(400); await tv.click('#bPhones'); await tv.waitForTimeout(2000);
const code = await tv.textContent('#pCode');
for (const [name, vp] of [['portrait', { width: 412, height: 700 }], ['landscape', { width: 800, height: 360 }], ['small', { width: 360, height: 560 }]]) {
  const c = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); await c.addInitScript(init); const ph = await c.newPage();
  ph.on('pageerror', e => console.log('ERR', e.message));
  await ph.goto('http://localhost:8080/index.html'); await ph.waitForTimeout(300);
  await ph.click('#bBeRemote'); await ph.fill('#rCode', code); await ph.click('#rGo'); await ph.waitForTimeout(3000);
  await ph.screenshot({ path: `/tmp/pad-${name}.png` });
  if (name === 'portrait') { await ph.click('#rMenuB'); await ph.waitForTimeout(200); await ph.screenshot({ path: '/tmp/pad-menu.png' }); await ph.click('#rMenuClose'); }
  const over = await ph.evaluate(() => { const vis = id => { const q = document.getElementById(id).getBoundingClientRect(); return q.bottom <= innerHeight + 1 && q.top >= 0; }; const r = n => document.getElementById(n).getBoundingClientRect(); const els = ['aimPad', 'rStick', 'rFire', 'rMine'].map(n => [n, r(n)]); const hits = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i][1], b2 = els[j][1]; if (a.left < b2.right && b2.left < a.right && a.top < b2.bottom && b2.top < a.bottom) hits.push(els[i][0] + '/' + els[j][0]); }
    return { allVisible: ['aimPad', 'rStick', 'rFire', 'rMine', 'rMenuB'].every(vis), overlaps: hits, fire: [Math.round(r('rFire').width), Math.round(r('rFire').height)], scroll: document.getElementById('remote').scrollHeight > innerHeight + 2 }; });
  console.log(name, JSON.stringify(over));
}
await b.close();
