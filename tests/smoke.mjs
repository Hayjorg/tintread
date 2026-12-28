// Tin Tread smoke test: level checks, game rules, a gamepad check with a simulated pad,
// an AI soak on every level and a bot that must clear every level.
// Run: cd tests && npm install && npx playwright install chromium && npm test
// (or set CHROME_PATH to an installed Chrome or Chromium).
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const page = 'file://' + fileURLToPath(new URL('../index.html', import.meta.url));
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
await ctx.addInitScript(() => {
  window.__pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [{ id: 'Test pad', index: 0, connected: true, axes: window.__pad.axes, buttons: window.__pad.buttons }];
});
const p = await ctx.newPage(); const errs = [], R = {};
p.on('pageerror', e => errs.push(e.message));
await p.goto(page); await p.waitForTimeout(400);
await p.evaluate(() => __tt.setTheme('classic')); // the food theme is the default
R.levels = await p.evaluate(() => {
  const { LEVELS, bfs } = __tt, out = [];
  LEVELS.forEach((L, i) => {
    const bad = [];
    if (L.map.length !== 16) bad.push('rows ' + L.map.length);
    L.map.forEach((r, j) => { if (r.length !== 22) bad.push(`row ${j} len ${r.length}`); });
    const all = L.map.join(''); if (!all.includes('P')) bad.push('no P'); if (!all.includes('Q')) bad.push('no Q');
    if (!/[a-hkmtu]/.test(all)) bad.push('no enemy');
    // shell reachability (crates count as passable since mines clear them)
    const g = L.map.map(r => r.split('')); let sr, sc; g.forEach((r, y) => r.forEach((ch, x) => { if (ch === 'P') { sr = y; sc = x; } }));
    const seen = new Set([sr * 22 + sc]), q = [[sc, sr]];
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx > 21 || ny > 15) continue; if ('#=VJ'.includes(g[ny][nx])) continue; const k = ny * 22 + nx; if (!seen.has(k)) { seen.add(k); q.push([nx, ny]); } } }
    g.forEach((r, y) => r.forEach((ch, x) => { if (/[a-hkmtu]/.test(ch) && !seen.has(y * 22 + x)) bad.push(`enemy ${ch} at ${x},${y} unreachable`); }));
    out.push(bad.length ? `L${i + 1}: ${bad.join('; ')}` : `L${i + 1} ok`);
  });
  return out;
});
// mouse play: start level 1 with two players (P2 keyboard)
R.logic = await p.evaluate(() => {
  const T = __tt, G = T.G, out = {}; T.slots[0].type = 'mouse'; T.slots[1].type = 'keys';
  G.paused = true;
  T.loadLevel(0); G.phase = 'play';
  const pl = G.tanks.find(t => t.side === 0); const en = G.tanks.find(t => t.side === 1);
  // bounce: shoot left into the wall from player, shell should bounce once then die
  pl.x = 100; pl.y = 300; pl.ta = Math.PI; pl.cd = 0; en.alive = false; G.tanks.filter(t=>t.side===0&&t!==pl).forEach(t=>t.alive=false);
  T.fire(pl); const sh = G.shells[0]; out.firstB = sh.b;
  let bounced = false; for (let i = 0; i < 60; i++) { T.update(1 / 60 + 0 * (G.paused = false)); G.paused = false; if (G.shells[0] && G.shells[0].b === 0) bounced = true; }
  out.bounced = bounced;
  for (let i = 0; i < 400 && G.shells.length; i++) T.update(1 / 60);
  out.shellGoneAfter2ndWall = G.shells.length === 0;
  // shell vs shell
  T.loadLevel(0); G.phase = 'play'; G.tanks.forEach(t => { if (t.side) t.alive = false; });
  const a = G.tanks[0]; G.shells.push({ x: 300, y: 300, vx: 200, vy: 0, b: 1, owner: a, age: 1, trail: [] }, { x: 340, y: 300, vx: -200, vy: 0, b: 1, owner: a, age: 1, trail: [] }); a.shellsOut += 2;
  for (let i = 0; i < 10; i++) T.update(1 / 60);
  out.shellsCancel = G.shells.length === 0 && a.shellsOut === 0;
  // mine blast clears crates and enemy
  T.loadLevel(1); G.phase = 'play';
  const p1 = G.tanks.find(t => t.side === 0); const crateR = 3, crateC = 9;
  p1.x = crateC * 40 + 20; p1.y = (crateR - 1) * 40 + 20; T.layMine(p1); p1.x = 60; p1.y = 300;
  const e2 = G.tanks.find(t => t.side === 1); e2.x = crateC * 40 + 60; e2.y = (crateR - 1) * 40 + 20;
  G.mines[0].fuse = 0.01; T.update(1 / 60); T.update(1/60);
  out.crateGone = G.grid[crateR][crateC] === 0; out.enemyBlown = !e2.alive;
  // level clear
  G.tanks.forEach(t => { if (t.side) t.alive = false; }); for (let q = 0; q < 12; q++) T.update(1 / 60); out.clearPhase = G.phase;
  // co-op: one down keeps playing, both down -> 'down'
  T.loadLevel(0); G.phase = 'play'; const ps = G.tanks.filter(t => t.side === 0); out.players = ps.length;
  ps[0].alive = false; for (let q = 0; q < 12; q++) T.update(1 / 60); out.oneDown = G.phase;
  ps[1].alive = false; for (let q = 0; q < 12; q++) T.update(1 / 60); out.bothDown = G.phase;
  // phone claim
  G.phase = 'title';
  T.onPadMsg({ k: 'pad', id: 'ptest', s: 1, c: 1, x: 0.25, y: 0.75, mx: 1, my: 0, f: 3, m: 0, p: 0 });
  out.phoneSlot = T.slots[1].type + ':' + T.slots[1].phone;
  out.phoneBad = (() => { try { T.onPadMsg({ k: 'pad', id: 5 }); T.onPadMsg(null); T.onPadMsg({ k: 'pad', id: 'x', s: 0, x: 'abc', f: 'NaN' }); return 'ignored ok'; } catch (e) { return 'threw ' + e.message; } })();
  return out;
});
// later-world rules: ice, belts, doors, Bulwark, Lobber, boss, reinforcements, slow frames
R.rules = await p.evaluate(() => {
  const T = __tt, G = T.G, out = {}, run = (s, dt = 1 / 60) => { for (let t = 0; t < s - 1e-9; t += dt) T.update(dt); };
  const at = n => T.LEVELS.findIndex(L => L.name === n), start = n => { T.slots[1].type = 'off'; T.loadLevel(at(n)); G.phase = 'play'; G.paused = false; G.freeze = 0; T.keys.clear(); return G.tanks.find(t => t.side === 0); };
  const calm = () => G.tanks.forEach(t => { if (t.side) { t.cd = 1e9; t.t = { ...t.t, speed: 0, blind: 0, mines: 0 }; } });
  let P = start('Thin ice'); calm(); P.x = 300; P.y = 360; T.keys.add('KeyD'); run(0.8); T.keys.clear(); const x0 = P.x; run(0.5); out.iceSlides = P.x - x0 > 15; const x1 = P.x; run(3); const x2 = P.x; run(0.5); out.iceStops = Math.abs(P.x - x2) < 1;
  P = start('Conveyor belt'); calm(); P.x = 300; P.y = 100; run(1); out.beltCarries = Math.abs(P.x - 346) < 4;
  P = start('Swing shift'); calm(); const d = G.doors.find(q => !q.late); out.doorStartsOpen = G.grid[d.r][d.c] === 0; P.x = d.c * 40 + 20; P.y = d.r * 40 + 20; run(4.5); out.doorWaitsForTank = G.grid[d.r][d.c] === 0; P.x = 60; P.y = 300; run(0.1); out.doorShuts = G.grid[d.r][d.c] === 4; run(4); out.doorReopens = G.grid[d.r][d.c] === 0;
  P = start('Bulwark bay'); calm(); G.tanks.forEach(t => { if (t.side && t.kind !== 'bulwark') t.alive = false; }); const B = G.tanks.find(t => t.kind === 'bulwark'); const shoot = dx => { B.ta = Math.PI; G.shells.push({ x: B.x + dx, y: B.y, vx: -Math.sign(dx) * 300, vy: 0, b: 0, owner: P, age: 1, trail: [] }); P.shellsOut++; run(0.15); };
  P.x = 60; P.y = B.y; B.x = 500; B.y = P.y = 340; shoot(-40); out.plateBlocks = B.alive; shoot(40); out.backHitWorks = !B.alive;
  P = start('Snowball fight'); G.tanks.forEach(t => { if (t.side) t.cd = t.kind === 'lobber' ? 0 : 1e9; }); run(0.1); out.lobThrown = G.lobs.length > 0; P.x = 60; P.y = 600; run(1.2); out.lobDodged = P.alive;
  P = start('The Overseer'); calm(); const O = G.tanks.find(t => t.kind === 'overseer'), hit = () => { G.shells.push({ x: O.x - 40, y: O.y, vx: 300, vy: 0, b: 0, owner: P, age: 1, trail: [] }); P.shellsOut++; run(0.4); };
  O.x = 600; O.y = 420; hit(); hit(); out.bossTakesHits = O.alive && O.hp === 4; hit(); run(2.5); out.bossCallsHelp = G.tanks.filter(t => t.side === 1 && t.alive).length === 3; out.stillPlaying = G.phase === 'play';
  P = start('Penguin parade'); out.wavesCounted = T.enemiesLeft() === 8; G.tanks.filter(t => t.side === 1)[0].alive = false; run(0.1); out.waveMarked = G.coming.length === 2; run(2.2); out.waveArrives = G.tanks.filter(t => t.side === 1 && t.alive).length === 3;
  // themes: classic keeps crates and 30 levels, kitchen turns crates into cake and adds six levels
  T.loadLevel(1); out.classicCrates = G.grid.flat().includes(2) && !G.grid.flat().includes(5) && T.levelCount() === 30 && G.peels.length === 0;
  T.setTheme('kitchen'); T.loadLevel(1); out.kitchenCake = !G.grid.flat().includes(2) && G.grid.flat().includes(5) && T.levelCount() === 60 && G.peels.length === 2;
  // kitchen: cake, jelly, frosting, peels, hobs, toaster, chef
  const foe = () => { const t = G.tanks.find(k => k.side); return t; }, shell = (x, y, vx, vy, b) => { const s = { x, y, vx, vy, b, owner: P, age: 1, trail: [] }; G.shells.push(s); P.shellsOut++; return s; };
  P = start('Cake walk'); calm(); P.x = P.y = 60; shell(380, 300, 300, 0, 1); run(0.2); out.cakeEatsShell = G.shells.length === 0 && G.grid[7][10] === 5; shell(380, 300, 300, 0, 1); run(0.2); out.cakeGoneAfterTwo = G.grid[7][10] === 0; T.explode(440, 420, 72, P); out.mineClearsCake = G.grid[10][10] === 0;
  P = start('Jelly mould'); calm(); P.x = 60; P.y = 620; const js = shell(200, 100, 0, -300, 0); run(0.15); out.jellyBouncesFree = js.vy > 0 && G.shells.includes(js) && js.b === 0;
  const drift = (x, y) => { P = start('Dinner rush'); calm(); P.x = x; P.y = y; P.a = 0; T.keys.add('KeyD'); run(0.5); T.keys.clear(); return P.x - x; }; const dry = drift(60, 60), wet = drift(9 * 40 + 20, 4 * 40 + 20); out.frostingSlows = wet > 5 && wet < dry * 0.6;
  P = start('Dinner rush'); calm(); P.x = 100; P.y = 220; P.a = 0; T.keys.add('KeyD'); run(0.5); T.keys.clear(); out.peelSlips = P.slip > 0 && G.peels.length === 2; const px = P.x; run(0.4); out.peelSkids = P.x - px > 25;
  P = start('Hot hobs'); calm(); const hb = G.hobs.find(h => !h.late); P.x = hb.x; P.y = hb.y; run(3); out.hobSafeWhenOff = P.alive; run(1.2); out.hobWarns = P.alive && hb.st === 1; run(1); out.hobBurns = !P.alive;
  P = start('Dinner rush'); calm(); const TO = G.tanks.find(t => t.kind === 'toaster'); TO.x = 400; TO.y = 620; TO.ta = 0; TO.cd = 0; T.fire(TO); run(0.3); out.toastPair = G.shells.length === 2;
  P = start('The Head Chef'); calm(); const CH = G.tanks.find(t => t.kind === 'chef'); out.chefHp = CH.hp === 7; CH.x = 500; CH.y = 620; CH.ta = 0; CH.cd = 0; T.fire(CH); run(0.3); out.chefTriple = G.shells.length === 3; const hc = G.hobs[0]; CH.x = hc.x; CH.y = hc.y; P.x = 60; P.y = 60; run(6.5); out.hobHurtsChefOnce = CH.alive && CH.hp === 6;
  P = start('The Sugar Baron'); calm(); const SB = G.tanks.find(t => t.kind === 'baron'); out.baronHp = SB.hp === 9; SB.x = 440; SB.y = 60; SB.ta = Math.PI / 2; SB.cd = 0; T.fire(SB); run(0.2); out.baronFive = G.shells.length === 5;
  out.mealNames = [0, 14, 15, 29, 30, 44, 45, 59].map(i => T.worldOf(i).name[0] + T.worldOf(i).name[1]).join() === 'Br,Br,Lu,Lu,Di,Di,De,De';
  T.setTheme('classic');
  // a slow screen (20 frames a second) covers the same ground as a fast one
  const drive = fps => { P = start('Warm-up'); calm(); P.x = 100; P.y = 60; P.a = 0; T.keys.add('KeyD'); for (let i = 0; i < fps * 2; i++) T.advance(1 / fps); T.keys.clear(); return P.x; };
  const a = drive(20), b2 = drive(60), c2 = drive(144); out.sameSpeedAnyRefresh = Math.abs(a - b2) < 6 && Math.abs(c2 - b2) < 6;
  T.keys.clear(); return out;
});
R.soak = await p.evaluate(() => {
  const T = __tt, G = T.G, res = [];
  T.slots[0].type = 'mouse'; T.slots[1].type = 'keys'; T.G.phase = 'play';
  for (const [theme, i] of [...Array(30).keys()].map(i => ['classic', i]).concat([...Array(60).keys()].map(i => ['kitchen', i]))) {
    G.theme = theme; T.loadLevel(i); G.phase = 'play'; G.paused = false; let shots = 0, enemyShots = 0, deaths = 0, t0 = performance.now();
    const origFire = T.fire;
    for (let f = 0; f < 60 * 25; f++) {
      const before = G.shells.length; T.update(1 / 60);
      for (const s of G.shells.slice(before)) if (s.owner.side) enemyShots++;
      G.tanks.forEach(t => { if (t.side === 0 && !t.alive) { t.alive = true; deaths++; } });
      if (G.phase !== 'play') { G.phase = 'play'; }
    }
    const moved = G.tanks.filter(t => t.side && t.t.speed > 0).map(t => Math.round(t.trav));
    res.push(`${theme} L${i + 1} enemyShots=${enemyShots} playerHits=${deaths} enemiesLeft=${G.tanks.filter(t => t.side && t.alive).length} moved=[${moved}] ms=${Math.round(performance.now() - t0)}`);
  }
  return res;
});
await p.evaluate(() => { __tt.setTheme('classic'); __tt.G.paused = false; __tt.slots[0].type = 'mouse'; __tt.loadLevel(0); __tt.G.phase = 'title'; document.getElementById('menu').hidden = false; });
await p.click('#slots button[data-s="0"][data-k="pad"]');
const note = await p.textContent('#slots .slot .note');
await p.click('#bStart'); await p.waitForFunction(() => __tt.G.phase === 'play');
const x0 = await p.evaluate(() => __tt.G.tanks[0].x);
await p.evaluate(() => { __pad.axes[0] = 1; __pad.axes[2] = 1; }); await p.waitForTimeout(600);
await p.evaluate(() => { __pad.axes[0] = 0; __pad.axes[2] = 0; __pad.buttons[7].pressed = true; }); await p.waitForTimeout(120);
await p.evaluate(() => { __pad.buttons[7].pressed = false; }); await p.waitForTimeout(80);
const pad = await p.evaluate(x0 => ({ moved: Math.round(__tt.G.tanks[0].x - x0), shells: __tt.G.shells.filter(s => s.owner.side === 0).length }), x0);
await p.evaluate(() => { __pad.buttons[1].pressed = true; }); await p.waitForTimeout(100); await p.evaluate(() => { __pad.buttons[1].pressed = false; });
pad.mines = await p.evaluate(() => __tt.G.mines.length);
console.log('gamepad:', note, JSON.stringify(pad));
// bot: invulnerable players aim with a bounce-aware search and fire; hop to a new open cell when stuck
const playAll = list => {
  const T = __tt, G = T.G, C = T.C, out = [];
  T.slots[0].type = 'mouse'; T.slots[1].type = 'off';
  const solid = (x, y) => { const c = Math.floor(x / C), r = Math.floor(y / C); if (c < 0 || r < 0 || c >= 22 || r >= 16) return true; const v = G.grid[r][c]; return v === 1 || v === 2 || v >= 4; };
  const hitsEnemy = (pl, a) => { let x = pl.x + Math.cos(a) * 24, y = pl.y + Math.sin(a) * 24, vx = Math.cos(a), vy = Math.sin(a), bn = 1, d = 0; if (solid(x, y)) return false;
    while (d < 1400) { const nx = x + vx * 6, ny = y + vy * 6; if (solid(nx, ny)) { if (bn-- <= 0 || (G.grid[Math.floor(ny / C)] || [])[Math.floor(nx / C)] === 5) return false; /* cake eats shells */ const hx = solid(nx, y), hy = solid(x, ny); if (!hx && !hy) { vx = -vx; vy = -vy; } else { if (hx) vx = -vx; if (hy) vy = -vy; } continue; }
      x = nx; y = ny; d += 6; for (const t of G.tanks) { if (!t.alive) continue; if ((t.x - x) ** 2 + (t.y - y) ** 2 < 18 * 18) { if (t === pl) { if (d > 40) return false; continue; } return t.side === 1; } } } return false; };
  for (const [theme, i] of list) {
    G.theme = theme; T.loadLevel(i); G.phase = 'play'; G.paused = false; let t = 0, hops = 0, plan = 0;
    const pl = () => G.tanks.find(k => k.side === 0);
    while (t < 480 && T.enemiesLeft() > 0) {
      const P = pl(); if (!P.alive) P.alive = true;
      plan -= 1 / 30;
      if (plan <= 0) { plan = 0.25; let found = null; for (let k = 0; k < 180; k++) { const a = k / 180 * Math.PI * 2; if (hitsEnemy(P, a)) { found = a; break; } }
        if (found != null) { T.mouse.x = P.x + Math.cos(found) * 200; T.mouse.y = P.y + Math.sin(found) * 200; T.mouse.f++; }
        else if (Math.random() < 0.15) { const open = []; G.grid.forEach((row, r) => row.forEach((v, c) => { if (!v) open.push([c, r]); })); const [c, r] = open[(Math.random() * open.length) | 0]; P.x = c * C + 20; P.y = r * C + 20; hops++; }
        if (Math.random() < 0.05) T.mouse.m++; }
      T.update(1 / 30); if (G.phase !== 'play') G.phase = 'play'; t += 1 / 30;
    }
    out.push(`${theme} L${i + 1} ${T.enemiesLeft() > 0 ? 'NOT CLEARED' : 'cleared'} in ${Math.round(t)}s (hops ${hops})`);
  }
  return out;
};
const jobs = [...Array(30).keys()].map(i => ['classic', i]).concat([...Array(60).keys()].map(i => ['kitchen', i])), N = 4;
const res = (await Promise.all([...Array(N).keys()].map(async n => {
  const b2 = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {}), q = await b2.newPage();
  q.on('pageerror', e => errs.push(e.message)); await q.goto(page); await q.waitForTimeout(400);
  const out = await q.evaluate(playAll, jobs.filter((_, i) => i % N === n)); await b2.close(); return out;
}))).flat();
R.bot = res;
const bad = [];
R.levels.forEach(l => { if (!/ok$/.test(l)) bad.push(l); });
for (const [k, v] of Object.entries(R.logic)) if (v === false || (k === 'clearPhase' && v !== 'clear') || (k === 'oneDown' && v !== 'play') || (k === 'bothDown' && v !== 'down')) bad.push('logic ' + k);
for (const [k, v] of Object.entries(R.rules)) if (!v) bad.push('rule ' + k);
if (pad.moved < 20 || pad.shells < 1 || pad.mines < 1) bad.push('gamepad ' + JSON.stringify(pad));
res.forEach(l => { if (/NOT/.test(l)) bad.push(l); });
if (errs.length) bad.push('page errors: ' + errs.join('; '));
console.log(JSON.stringify(R, null, 1));
console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS');
await b.close();
process.exit(bad.length ? 1 : 0);
