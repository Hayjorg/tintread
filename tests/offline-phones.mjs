// The downloadable program with the internet blocked: two phones on the wifi address pair, drive and fire, and one
// moves to the secure page for pointing without losing its tank. Build first (offline/build.sh or go build), then:
// node offline-phones.mjs path/to/program   (CHROME_PATH as in smoke.mjs)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process'; import path from 'node:path';
const bad = [], check = (n, ok, x = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, x); if (!ok) bad.push(n); };
const prog = spawn(path.resolve(process.argv[2]), ['-no-open', '-port', '18080']); let said = ''; prog.stdout.on('data', d => { said += d; });
for (let i = 0; i < 50 && !/Close this window/.test(said); i++) await new Promise(r => setTimeout(r, 100));
const home = said.match(/This computer:\s+(\S+)/)[1], { ips } = await (await fetch(home + 'lan.json')).json();
// Chrome hides local addresses behind .local names, which need multicast; many build machines have none
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox', '--disable-features=WebRtcHideLocalIpsWithMdns', '--no-proxy-server', `--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost, EXCLUDE ${ips[0]}`] });
const errs = [], out = new Set();
const mk = async (o, q = '') => { const c = await b.newContext({ ignoreHTTPSErrors: true, ...o }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { const h = new URL(r.url()).hostname; if (/^(http|ws)/.test(r.url()) && h !== 'localhost' && h !== ips[0]) out.add(h); }); return p; };
const until = (p, f, a, ms = 12000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
for (const mode of ['', '?relayonly']) { // with the direct phone link, then with only the program passing messages
  const label = mode ? ' (through the program)' : ' (direct link)';
  const tv = await mk({ viewport: { width: 1280, height: 720 } }); await tv.goto(home + mode); await tv.click('#bPhones');
  check('code and QR ready' + label, await until(tv, () => /Ready/.test(document.getElementById('pState').textContent) && !document.getElementById('pQR').hidden));
  const code = await tv.textContent('#pCode'); check('address shown', (await tv.textContent('.addr')).startsWith(ips[0]), await tv.textContent('.addr')); if (!mode) await shot(tv, 'phone-setup');
  const phones = [];
  for (const s of [0, 1]) { const p = await mk({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }); await p.goto(`http://${ips[0]}:18080/${mode}#remote=${code}`); await p.click(`#rSlots button[data-s="${s}"]`); await p.click('#rGo'); phones.push(p);
    check(`phone ${s + 1} connects` + label, await until(p, s => new RegExp(`Player ${s + 1} · connected`).test(document.getElementById('rStat').textContent), s), await p.textContent('#rStat')); }
  await phones[0].waitForTimeout(5000); const st = await phones[0].textContent('#rStat'); check('right route' + label, mode ? /wifi/.test(st) : /direct/.test(st), st);
  await phones[0].dispatchEvent('#rFire', 'pointerdown'); check('FIRE starts the game' + label, await until(tv, () => __tt.G.phase === 'play'));
  await tv.evaluate(() => { __tt.G.tanks.filter(t => t.side).forEach(t => { t.cd = 1e9; }); });
  const x0 = await tv.evaluate(() => __tt.G.tanks.filter(t => !t.side).map(t => t.x));
  for (const p of phones) { const r = await p.locator('#rStick').boundingBox(); await p.dispatchEvent('#rStick', 'pointerdown', { clientX: r.x + r.width / 2 + 60, clientY: r.y + r.height / 2, pointerId: 5 }); }
  await tv.waitForTimeout(700); for (const p of phones) await p.dispatchEvent('#rStick', 'pointerup', { pointerId: 5 });
  const x1 = await tv.evaluate(() => __tt.G.tanks.filter(t => !t.side).map(t => t.x)); check('both phones drive' + label, x1.every((x, i) => x - x0[i] > 15), x1.map((x, i) => Math.round(x - x0[i])).join());
  const n0 = await tv.evaluate(() => [...__tt.phones.values()].map(p => p.f)); for (let i = 0; i < 10; i++) { await phones[1].dispatchEvent('#rFire', 'pointerdown'); await tv.waitForTimeout(60); }
  await tv.waitForTimeout(400); const n1 = await tv.evaluate(() => [...__tt.phones.values()].map(p => p.f)); check('10 presses all arrive' + label, n1[1] - n0[1] === 10, n1[1] - n0[1]);
  const press = await phones[1].evaluate(() => __tt.PRESS), rx = await tv.evaluate(() => __tt.RX), lat = press.slice(-10).map(([f, t]) => { const h = rx.find(r => r[1] === f && r[2] >= t); return h ? h[2] - t : 999; }).sort((a, c) => a - c); console.log('     press to screen, median and worst ms:', lat[5], lat[9]);
  // pointing needs the secure page: same player, same tank, no stray shot or mine
  const p = phones[0], cnt = () => tv.evaluate(() => __tt.slots.map(s => s.phone).join() + '|' + [...__tt.phones.values()].map(p => [p.f, p.m, p.p]).join('/')), was = await cnt();
  await p.click('#rGyro'); check('secure page offered' + label, await until(p, () => !document.getElementById('rSecure').hidden && document.getElementById('rSecureGo').href)); if (!mode) await shot(p, 'secure-step');
  if (mode) await p.evaluate(m => { const a = document.getElementById('rSecureGo'); a.href = a.href.replace('/#', '/' + m + '#'); }, mode);
  await Promise.all([p.waitForURL(/^https/), p.click('#rSecureGo')]);
  check('same player after the secure page' + label, await until(p, () => /Player 1 · connected/.test(document.getElementById('rStat').textContent)) && await cnt() === was, await cnt() + ' was ' + was);
  check('motion allowed there' + label, await p.evaluate(() => isSecureContext)); await p.click('#rGyro'); check('no second warning', await p.evaluate(() => document.getElementById('rSecure').hidden));
  await tv.close(); for (const q of phones) await q.close();
}
check('nothing tried the internet', out.size === 0, [...out].join()); check('no page errors', !errs.length, errs.join('; '));
await b.close(); prog.kill(); console.log(bad.length ? 'FAIL' : 'PASS'); process.exit(bad.length ? 1 : 0);
