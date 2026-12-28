// The phone of the player who shoots gives one kick per shot that really leaves the barrel, and only that phone.
import { serve, launch, open, pair } from './local.mjs';
const s = await serve(), b = await launch();
const tv = await open(b, s, { viewport: { width: 1280, height: 720 } });
const phone = async slot => {
  const p = await open(b, s, { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }, '#remote');
  await p.evaluate(() => { window.buzzes = []; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: v => { buzzes.push(v); return true; } }); });
  await pair(tv, p, slot); return p;
};
const p1 = await phone(0), p2 = await phone(1);
await tv.evaluate(() => { __tt.startGame(0); __tt.G.phase = 'play'; for (const t of __tt.G.tanks) if (t.side) t.cd = 1e9; });
await tv.waitForTimeout(300);
const take = async p => { await p.waitForTimeout(400); return p.evaluate(() => buzzes.splice(0)); };
await take(p1); await take(p2);
const bad = [], want = (name, got, exp) => { const ok = JSON.stringify(got) === JSON.stringify(exp); console.log(ok ? 'PASS' : 'FAIL', name, JSON.stringify(got)); if (!ok) bad.push(name); };
await p1.tap('#rFire'); want('shooter gets the press tick, then the kick', await take(p1), [18, 60]); want('the other phone stays still', await take(p2), []);
await p2.tap('#rFire'); want('player 2 shoots: their phone kicks', await take(p2), [18, 60]); want('player 1 phone stays still', await take(p1), []);
await tv.evaluate(() => { __tt.G.tanks.find(t => t.side === 0 && t.slot === 0).shellsOut = 5; });
await p1.tap('#rFire'); want('no shells left: only the tick', await take(p1), [18]);
await p1.evaluate(() => { const m = { k: 'fx', id: __tt.R.id, e: 'shot', n: 999 }; __tt.R.onTv(m); __tt.R.onTv(m); }); want('a shot heard over both links kicks once', await take(p1), [60]);
want('no page errors', [...tv.errs, ...p1.errs, ...p2.errs], []);
await b.close(); s.close(); process.exit(bad.length ? 1 : 0);
