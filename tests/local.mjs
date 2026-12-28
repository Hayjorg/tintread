// Local test bench: serves the game and a stand-in for our relay on one port, so the phone and big-screen
// tests need no internet. Set CHROME_PATH to use an installed Chrome.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { chromium } from 'playwright';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MIME = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css' };
export async function serve() {
  const srv = http.createServer(async (q, r) => {
    const f = new URL(q.url, 'http://x').pathname.replace(/^\/$/, '/index.html');
    if (f.includes('..')) { r.writeHead(404).end(); return; }
    try { const d = await readFile(ROOT + f); r.writeHead(200, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(d); } catch (e) { r.writeHead(404).end(); }
  });
  const wss = new WebSocketServer({ server: srv });
  wss.on('connection', (ws, q) => {
    ws.room = q.url;
    ws.on('message', m => { m = String(m); if (m === 'ping') { ws.send('pong'); return; } if (m.length > 2048) return; for (const o of wss.clients) if (o !== ws && o.room === ws.room && o.readyState === 1) o.send(m); });
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const port = srv.address().port;
  return { url: `http://127.0.0.1:${port}/index.html`, port, close() { for (const c of wss.clients) c.terminate(); srv.close(); } };
}
export const launch = (args = []) => chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', ...args] } : { args });
// opens a page that talks only to the local bench
export async function open(b, bench, opts = {}, hash = '') {
  const c = await b.newContext(opts);
  await c.addInitScript(p => { window.TT_ROOM = 'ws://127.0.0.1:' + p; window.TT_BROKERS = []; window.TT_PEER_OPTS = { host: '127.0.0.1', port: 1, path: '/', secure: false, config: { iceServers: [] } }; }, bench.port);
  await c.route(u => u.hostname !== '127.0.0.1', r => r.abort());
  const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(bench.url + hash); await p.waitForFunction(() => window.__tt);
  return p;
}
export async function pair(tv, ph, slot = 0) {
  await tv.waitForFunction(() => __tt.net().mq);
  const code = await tv.textContent('#pCode');
  await ph.fill('#rCode', code); await ph.click(`#rSlots button[data-s="${slot}"]`); await ph.click('#rGo');
  await ph.waitForFunction(() => /Player \d/.test(document.getElementById('rStat').textContent), null, { timeout: 15000 });
}
