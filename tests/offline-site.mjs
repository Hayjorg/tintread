// The website with the internet gone: it must reopen from the saved copy and play, on a computer and on a phone.
// Also builds the one-file version and plays it from disk. Run: node offline-site.mjs (CHROME_PATH as in smoke.mjs)
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const root = new URL('..', import.meta.url).pathname, bad = [], check = (n, ok, x = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, x); if (!ok) bad.push(n); };
const types = { html: 'text/html', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', woff2: 'font/woff2' };
let body = null; // set to fake a newer build
const srv = http.createServer((q, s) => { let f = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html';
  const file = path.join(root, f); if (!file.startsWith(root) || !fs.existsSync(file)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': types[f.split('.').pop()] || 'text/plain' }); s.end(body && f.endsWith('index.html') ? body : fs.readFileSync(file)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, url = `http://localhost:${port}/`;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost, EXCLUDE 127.0.0.1'] });
const play = async (p, name, go) => { const errs = []; p.on('pageerror', e => errs.push(e.message)); await go(); await p.waitForFunction(() => window.__tt, null, { timeout: 15000 });
  await p.click('#bStart'); await p.waitForFunction(() => __tt.G.phase === 'play', null, { timeout: 10000 }).catch(() => {});
  check(name + ' plays', await p.evaluate(() => __tt.G.phase === 'play' && __tt.G.tanks.length > 1), errs.join('; '));
  check(name + ' has its fonts', await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').length === 2; })); };
const desk = await b.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true }), phone = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const p1 = await desk.newPage(), p2 = await phone.newPage();
for (const p of [p1, p2]) { await p.goto(url); await p.waitForFunction(() => /Saved/.test(document.getElementById('swState').textContent), null, { timeout: 15000 }); }
await p1.click('#bOffline'); if (process.env.SHOTS) await p1.screenshot({ path: process.env.SHOTS + '/offline-panel.png' });
const [dl] = await Promise.all([p1.waitForEvent('download'), p1.click('#bOneFile')]);
const one = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tt-')), dl.suggestedFilename()); await dl.saveAs(one);
// a newer page shows up at once while online, saved copy or not
body = fs.readFileSync(root + 'index.html', 'utf8').replace('<title>Tin Tread', '<title>Newer Tin Tread'); await p1.reload();
check('a new build shows at once', /^Newer/.test(await p1.title())); body = null; await p1.reload(); await p1.waitForFunction(() => /Saved/.test(document.getElementById('swState').textContent));
srv.closeAllConnections(); await new Promise(r => srv.close(r));
check('the site is really gone', await fetch(url).then(() => false, () => true));
await play(p1, 'computer, no internet,', () => p1.reload());
await play(p2, 'phone, no internet,', () => p2.goto(url + '?b=123'));
check('phone uses touch', await p2.evaluate(() => __tt.slots[0].type === 'touch'));
if (process.env.SHOTS) await p2.screenshot({ path: process.env.SHOTS + '/phone-offline.png' });
check('camera aim files are saved', await p1.evaluate(() => __tt.loadAimCam().then(() => !!window.AimCam)));
const p3 = await (await b.newContext()).newPage(); await play(p3, 'one file (' + Math.round(fs.statSync(one).size / 1024) + ' KB)', () => p3.goto('file://' + one));
await b.close(); console.log(bad.length ? 'FAIL' : 'PASS'); process.exit(bad.length ? 1 : 0);
