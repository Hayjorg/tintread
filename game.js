/* Tin Tread: an original couch tank game. Game code (plain script). */
{
'use strict';
const COLS = 22, ROWS = 16, C = 40, W = COLS * C, H = ROWS * C, TAU = Math.PI * 2, RIM = 16;
// Set after the first publish so the phone panel can show a QR code of this page.
const INSIDE_CLAUDE = !!(window.claude && window.claude.use);
// The downloadable version: the program in offline/ serves this page and passes phone messages over local wifi.
const LOCAL = !!window.TT_LOCAL;
let PAGE_URL = (!INSIDE_CLAUDE && location.protocol === 'https:') ? location.origin + location.pathname : 'https://hayjorg.github.io/tintread/';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('tintread.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tintread.' + k, JSON.stringify(v)); } catch (e) {} }
};
const now = () => performance.now();

/* ---------- Levels: 22x16. # wall, x crate, o pit, P/Q players, a-f enemies ---------- */
const LEVELS = [
 { name: 'Warm-up', map: [
'......................',
'......................',
'......................',
'......##......##......',
'......#........#......',
'......#........#......',
'......................',
'.P..............a.....',
'.Q....................',
'......................',
'......#........#......',
'......#........#......',
'......##......##......',
'......................',
'......................',
'......................'] },
 { name: 'Two towers', map: [
'......................',
'..............a.......',
'......................',
'........xxxxx.........',
'........#...#.........',
'........#...#.........',
'......................',
'.P....................',
'.Q....................',
'......................',
'........#...#.........',
'........#...#.........',
'........xxxxx.........',
'......................',
'..............a.......',
'......................'] },
 { name: 'On patrol', map: [
'......................',
'..........#...........',
'..........#.......b...',
'..........#...........',
'....###...#...###.....',
'......................',
'......................',
'.P..........a.........',
'.Q....................',
'......................',
'....###...#...###.....',
'..........#...........',
'..........#.......b...',
'..........#...........',
'......................',
'......................'] },
 { name: 'Bank shot', map: [
'......................',
'......................',
'...######....######...',
'......................',
'...............#..c...',
'...............#......',
'....#..........#......',
'.P..#..........#..a...',
'.Q..#..........#......',
'...............#......',
'...............#..c...',
'......................',
'...######....######...',
'......................',
'......................',
'......................'] },
 { name: 'Crate yard', map: [
'......................',
'.....x.x.x..x.x.x.....',
'......................',
'.....x...xxxx...x.....',
'.....x..........x..b..',
'.....x...#..#...x.....',
'.........#..#.........',
'.P.......#e.#......b..',
'.Q.......#..#.........',
'.....x...#..#...x.....',
'.....x..........x.....',
'.....x...xxxx...x.....',
'......................',
'.....x.x.x..x.x.x.....',
'......................',
'......................'] },
 { name: 'Express mail', map: [
'......................',
'...........#..........',
'...........#.....d....',
'...........#..........',
'.....xxx...#...xxx....',
'......................',
'......................',
'.P............b.......',
'.Q....................',
'......................',
'.....xxx...#...xxx....',
'...........#..........',
'...........#.....d....',
'...........#..........',
'......................',
'......................'] },
 { name: 'Sinkholes', map: [
'......................',
'......................',
'...ooo.........ooo....',
'...o.............o.c..',
'...o....#####....o....',
'.............d........',
'......................',
'.P......ooooo.........',
'.Q....................',
'.............b........',
'...o....#####....o....',
'...o.............o.b..',
'...ooo.........ooo....',
'......................',
'......................',
'......................'] },
 { name: 'Minefield', map: [
'......................',
'..........x...........',
'..........x......e....',
'....####..x..####.....',
'......................',
'.......x......x.......',
'..............x....c..',
'.P.....x..............',
'.Q.....x......x.......',
'......................',
'....####..x..####.....',
'..........x......e....',
'..........x...........',
'......................',
'.................e....',
'......................'] },
 { name: 'Hall of mirrors', map: [
'......................',
'..#..#..#..#..#..#....',
'......................',
'......c.........c.....',
'..#...............#...',
'......####..####......',
'......#........#......',
'.P....#...a....#...d..',
'.Q....#........#......',
'......####..####......',
'..#...............#...',
'......c...............',
'......................',
'..#..#..#..#..#..#....',
'......................',
'......................'] },
 { name: 'Crossfire', map: [
'......................',
'.......#......#.......',
'.......#..c...#...b...',
'.......#......#.......',
'...xx..###..###..xx...',
'......................',
'.................d....',
'.P....................',
'.Q...............d....',
'......................',
'...xx..###..###..xx...',
'.......#......#.......',
'.......#......#...b...',
'.......#......#.......',
'......................',
'......................'] },
 { name: "Sapper's den", map: [
'......................',
'...xxxxxx....xxxxxx...',
'...x.............ex...',
'...x..####..####..x...',
'...x..............x...',
'.......oo....oo.......',
'...................d..',
'.P.........b..........',
'.Q....................',
'.......oo....oo....d..',
'...x..............x...',
'...x..####..####..x...',
'...x.............ex...',
'...xxxxxx....xxxxxx...',
'......................',
'......................'] },
 { name: 'The Warden', map: [
'......................',
'......................',
'....#.....##.....#....',
'....#.....##.....#..c.',
'....#............#....',
'....######..######....',
'......................',
'.P........oo......f...',
'.Q........oo..........',
'......................',
'....######..######....',
'....#............#....',
'....#.....##.....#..e.',
'....#.....##.....#....',
'......................',
'......................'] }
];

/* ---------- Tank types (all original) ---------- */
const TYPES = {
  player:   { speed: 125, shellSpeed: 245, bounces: 1, maxShells: 5, mines: 2, cd: 0.16 },
  pillbox:  { name: 'Pillbox',  body: '#8b8a3c', dark: '#5a5920', speed: 0,   turret: 1.3, cd: 2.6, maxShells: 1, shellSpeed: 190, bounces: 1, aimBounces: 0, mines: 0, jitter: 0.07, blind: 0.15 },
  prowler:  { name: 'Prowler',  body: '#5a7da3', dark: '#34506e', speed: 55,  turret: 2.0, cd: 2.1, maxShells: 1, shellSpeed: 190, bounces: 1, aimBounces: 0, mines: 0, jitter: 0.06, blind: 0.2 },
  ricochet: { name: 'Ricochet', body: '#8f62c4', dark: '#5c3a86', speed: 45,  turret: 2.3, cd: 1.9, maxShells: 2, shellSpeed: 205, bounces: 2, aimBounces: 2, mines: 0, jitter: 0.02, blind: 0.1 },
  comet:    { name: 'Comet',    body: '#d6336c', dark: '#8c1d44', speed: 65,  turret: 2.6, cd: 1.7, maxShells: 1, shellSpeed: 400, bounces: 0, aimBounces: 0, mines: 0, jitter: 0.03, blind: 0.1, fast: true },
  sapper:   { name: 'Sapper',   body: '#ece1bd', dark: '#a89c76', speed: 100, turret: 2.0, cd: 2.8, maxShells: 1, shellSpeed: 190, bounces: 1, aimBounces: 0, mines: 2, mineCd: 5, jitter: 0.07, blind: 0.2 },
  warden:   { name: 'Warden',   body: '#2d2c36', dark: '#121118', trim: '#e9b949', speed: 90, turret: 3.2, cd: 0.8, maxShells: 3, shellSpeed: 275, bounces: 1, aimBounces: 1, mines: 1, mineCd: 7, jitter: 0.02, blind: 0.25 }
};
const LETTER = { a: 'pillbox', b: 'prowler', c: 'ricochet', d: 'comet', e: 'sapper', f: 'warden' };
const PCOL = [{ body: '#1fa89e', dark: '#0e615c', ring: '#36e0d2' }, { body: '#f08a24', dark: '#9e5310', ring: '#ffb35c' }];

/* ---------- State ---------- */
const coarse = matchMedia('(pointer: coarse)').matches;
const G = { phase: 'title', phaseT: 0, t: 0, level: 0, lives: 4, grid: [], tanks: [], shells: [], mines: [], parts: [], marks: [], decals: [], chain: [],
  shake: 0, dirty: true, paused: false, ff: store.get('ff', false), best: store.get('best', 0), kills: 0, startTime: 0, muted: store.get('muted', false) };
const slots = [
  { type: store.get('in0', coarse ? 'touch' : 'mouse'), phone: null },
  { type: store.get('in1', 'off'), phone: null }
];
if (slots[0].type === 'phone') slots[0].type = coarse ? 'touch' : 'mouse';
if (slots[1].type === 'phone') slots[1].type = 'off';
const seen = [{ f: 0, m: 0 }, { f: 0, m: 0 }];
const mouse = { x: W * 0.7, y: H / 2, f: 0, m: 0, moved: false };
const keys = new Set();
const padState = [null, null, null, null];
const phones = new Map();
const kb2 = { a: 0, f: 0, m: 0 };
const touch = { stick: null, sx: 0, sy: 0, kx: 0, ky: 0, mx: 0, my: 0, ax: W * 0.7, ay: H / 2, f: 0, m: 0 };
const VIEW = { s: 1, ox: 0, oy: 0, dpr: 1 };

/* ---------- Grid helpers ---------- */
const cellAt = (x, y) => { const c = Math.floor(x / C), r = Math.floor(y / C); if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return 1; return G.grid[r][c]; };
const shellSolid = (x, y) => { const v = cellAt(x, y); return v === 1 || v === 2; };
const tankSolidCell = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS) ? true : G.grid[r][c] !== 0;

function makeTank(kind, x, y, slot) {
  const t = TYPES[kind], pc = kind === 'player' ? PCOL[slot] : null, face = x < W / 2 ? 0 : Math.PI;
  return { kind, t, slot, side: kind === 'player' ? 0 : 1, x, y, a: face, ta: face, r: 15, alive: true,
    cd: kind === 'player' ? 0 : rnd(0.8, 1.8), mineCd: rnd(2, 5), shellsOut: 0, minesOut: 0,
    body: pc ? pc.body : t.body, dark: pc ? pc.dark : t.dark, trim: t.trim, trav: 0, lastX: x, lastY: y, markD: 0,
    vx: 0, vy: 0, path: null, pathT: 0, aiT: rnd(0, 0.3), aimA: null, idleA: face, stuckT: 0, stuckX: x, stuckY: y,
    dodgeT: 0, dodgeA: 0, turn: kind === 'player' ? 14 : 4, deadT: 0 };
}
const slotActive = s => slots[s].type !== 'off';

function loadLevel(i) {
  const L = LEVELS[i];
  G.level = i; G.freeze = 0; G.grid = []; G.tanks = []; G.shells = []; G.mines = []; G.parts = []; G.marks = []; G.decals = []; G.chain = [];
  for (let r = 0; r < ROWS; r++) {
    const row = (L.map[r] || '').padEnd(COLS, '.').slice(0, COLS); G.grid.push([]);
    for (let c = 0; c < COLS; c++) {
      const ch = row[c], x = c * C + C / 2, y = r * C + C / 2;
      G.grid[r].push(ch === '#' ? 1 : ch === 'x' ? 2 : ch === 'o' ? 3 : 0);
      if (ch === 'P' || ch === 'Q') { const s = ch === 'P' ? 0 : 1; if (slotActive(s)) G.tanks.push(makeTank('player', x, y, s)); }
      else if (LETTER[ch]) G.tanks.push(makeTank(LETTER[ch], x, y));
    }
  }
  G.dirty = true; syncSeen();
  for (const tk of G.tanks) if (tk.side === 0) { const p = padState[padIndexFor(tk.slot)]; if (p) { p.cx = tk.x + 160; p.cy = tk.y; } }
}
// A player who joins in the middle of a level gets a tank right away at their start spot.
function ensurePlayerTank(s) {
  if (G.phase === 'title' || G.tanks.some(t => t.side === 0 && t.slot === s)) return;
  const L = LEVELS[G.level], ch = s ? 'Q' : 'P';
  let x = 60, y = 300;
  L.map.forEach((row, r) => { const c = row.indexOf(ch); if (c >= 0) { x = c * C + C / 2; y = r * C + C / 2; } });
  const tk = makeTank('player', x, y, s); G.tanks.push(tk); collideWalls(tk); separate();
}
function syncSeen() { for (let s = 0; s < 2; s++) { const src = srcCounters(s); seen[s].f = src.f; seen[s].m = src.m; } }
function srcCounters(s) {
  const S = slots[s];
  if (S.type === 'mouse') return mouse;
  if (S.type === 'touch') return touch;
  if (S.type === 'keys') return kb2;
  if (S.type === 'pad') return padState[padIndexFor(s)] || { f: 0, m: 0 };
  if (S.type === 'phone') return phones.get(S.phone) || { f: 0, m: 0 };
  return { f: 0, m: 0 };
}
const padIndexFor = s => slots.slice(0, s).filter(x => x.type === 'pad').length;

/* ---------- Input reading ---------- */
function oneEuro(minCut = 1.2, beta = 0.02) {
  let x = null, dx = 0, t0 = 0;
  const a = (cut, dt) => { const r = 2 * Math.PI * cut * dt; return r / (r + 1); };
  return v => { const t = now() / 1000; if (x == null) { x = v; t0 = t; return v; } const dt = Math.max(1e-3, t - t0); t0 = t;
    const d = (v - x) / dt; dx += a(1, dt) * (d - dx); x += a(minCut + beta * Math.abs(dx), dt) * (v - x); return x; };
}
// Phone aim on the big screen: smoothed every frame (not only when a message lands, so it glides between
// relay updates), steady when the hand rests and quick when it swings. Pointing players get a light pull
// toward an enemy right next to the crosshair.
function phoneAim(ph) {
  if (!ph.fx) { ph.fx = oneEuro(0.9, 0.035); ph.fy = oneEuro(0.9, 0.035); }
  const t = now();
  if (ph.ax == null || t - (ph.tf || 0) > 4) { ph.tf = t; ph.ax = ph.fx(ph.x * W); ph.ay = ph.fy(ph.y * H); }
  let ax = ph.ax, ay = ph.ay;
  // look a little ahead along the aim's motion to make up for network delay (pointing phones only, capped)
  if (ph.gyro && ph.px != null) { const dt = Math.max(1, t - ph.pt); const vx = (ax - ph.px) / dt, vy = (ay - ph.py) / dt; ph.vx = (ph.vx || 0) * 0.7 + vx * 0.3; ph.vy = (ph.vy || 0) * 0.7 + vy * 0.3; }
  if (t - (ph.pt || 0) > 4) { ph.px = ax; ph.py = ay; ph.pt = t; }
  if (ph.gyro && ph.vx != null) { const ahead = Math.min(40, (ph.lag || 30) * 0.75); ax += clamp(ph.vx * ahead, -16, 16); ay += clamp(ph.vy * ahead, -16, 16); }
  if (ph.gyro && AIM_ASSIST) {
    let best = null, bd = 44;
    for (const e of G.tanks) if (e.side === 1 && e.alive) { const d = Math.hypot(e.x - ax, e.y - ay); if (d < bd) { bd = d; best = e; } }
    if (best) { const k = 0.35 * (1 - bd / 44); ax += (best.x - ax) * k; ay += (best.y - ay) * k; }
  }
  return [ax, ay];
}
const AIM_ASSIST = !/noassist/.test(location.search);
function readInput(s, tk) {
  const S = slots[s], o = { mx: 0, my: 0, ax: tk.x + Math.cos(tk.ta) * 120, ay: tk.y + Math.sin(tk.ta) * 120, fire: false, mine: false, live: true };
  const take = (k, v) => { if (v !== seen[s][k]) { seen[s][k] = v; return true; } return false; };
  if (S.type === 'mouse') {
    const k = c => keys.has(c);
    const ar = !slots.some(x => x.type === 'keys');
    o.mx = (k('KeyD') || (ar && k('ArrowRight')) ? 1 : 0) - (k('KeyA') || (ar && k('ArrowLeft')) ? 1 : 0);
    o.my = (k('KeyS') || (ar && k('ArrowDown')) ? 1 : 0) - (k('KeyW') || (ar && k('ArrowUp')) ? 1 : 0);
    o.ax = mouse.x; o.ay = mouse.y; o.fire = take('f', mouse.f); o.mine = take('m', mouse.m);
  } else if (S.type === 'pad') {
    const p = padState[padIndexFor(s)];
    if (p) { o.mx = p.lx; o.my = p.ly; o.ax = p.cx; o.ay = p.cy; o.fire = take('f', p.f); o.mine = take('m', p.m); } else o.live = false;
  } else if (S.type === 'phone') {
    const ph = phones.get(S.phone);
    if (ph && now() - ph.last < 1500) { o.mx = ph.mx; o.my = ph.my; [o.ax, o.ay] = phoneAim(ph); o.fire = take('f', ph.f); o.mine = take('m', ph.m); } else o.live = false;
  } else if (S.type === 'keys') {
    const k = c => keys.has(c);
    o.mx = (k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0); o.my = (k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0);
    o.ax = tk.x + Math.cos(kb2.a) * 150; o.ay = tk.y + Math.sin(kb2.a) * 150; o.fire = take('f', kb2.f); o.mine = take('m', kb2.m);
  } else if (S.type === 'touch') {
    o.mx = touch.mx; o.my = touch.my; o.ax = touch.ax; o.ay = touch.ay; o.fire = take('f', touch.f); o.mine = take('m', touch.m);
  }
  if (!o.live && s === 0) { const m = readMouseKeys(s); m.live = true; m.fallback = true; return m; }
  return o;
}
function readMouseKeys(s) {
  const k = c => keys.has(c), ar = !slots.some(x => x.type === 'keys');
  const o = { mx: (k('KeyD') || (ar && k('ArrowRight')) ? 1 : 0) - (k('KeyA') || (ar && k('ArrowLeft')) ? 1 : 0),
    my: (k('KeyS') || (ar && k('ArrowDown')) ? 1 : 0) - (k('KeyW') || (ar && k('ArrowUp')) ? 1 : 0), ax: mouse.x, ay: mouse.y, fire: false, mine: false };
  if (mouse.f !== (seen[s].mf ?? mouse.f)) o.fire = true; seen[s].mf = mouse.f;
  if (mouse.m !== (seen[s].mm ?? mouse.m)) o.mine = true; seen[s].mm = mouse.m;
  return o;
}
function aimPoint(s) {
  const S = slots[s];
  if (S.type === 'mouse') return [mouse.x, mouse.y];
  if (S.type === 'touch') return [touch.ax, touch.ay];
  if (S.type === 'keys') { const tk = G.tanks.find(t => t.side === 0 && t.slot === s); return tk ? [tk.x + Math.cos(kb2.a) * 150, tk.y + Math.sin(kb2.a) * 150] : null; }
  if (S.type === 'pad') { const p = padState[padIndexFor(s)]; return p ? [p.cx, p.cy] : null; }
  if (S.type === 'phone') { const ph = phones.get(S.phone); if (ph && now() - ph.last < 1500) return phoneAim(ph); }
  if (S.type === 'pad' && !padState[padIndexFor(s)] && s !== 0) return null;
  return s === 0 ? [mouse.x, mouse.y] : null;
}
const dz = v => Math.abs(v) < 0.22 ? 0 : (v - Math.sign(v) * 0.22) / 0.78;
let padsSeen = 0;
function pollPads(dt) {
  let list = [];
  try { list = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; } catch (e) { list = []; }
  if (list.length !== padsSeen) { padsSeen = list.length; renderLobby(); }
  for (let i = 0; i < 4; i++) {
    const g = list[i];
    if (!g) { padState[i] = null; continue; }
    const p = padState[i] || { cx: W * 0.6, cy: H / 2, f: 0, m: 0, prev: {} };
    const ax = g.axes || [], b = k => !!(g.buttons[k] && g.buttons[k].pressed);
    let lx = dz(ax[0] || 0), ly = dz(ax[1] || 0);
    if (b(14)) lx = -1; if (b(15)) lx = 1; if (b(12)) ly = -1; if (b(13)) ly = 1;
    const rx = dz(ax[2] || 0), ry = dz(ax[3] || 0);
    p.cx = clamp(p.cx + rx * 780 * dt, 0, W); p.cy = clamp(p.cy + ry * 780 * dt, 0, H);
    const fire = b(7) || b(0) || b(5), mine = b(6) || b(1) || b(4), st = b(9);
    if (fire && !p.prev.f) { p.f++; if (G.phase === 'title' || G.phase === 'over' || G.phase === 'win') startGame(); }
    if (mine && !p.prev.m) p.m++;
    if (st && !p.prev.s) togglePause();
    p.prev = { f: fire, m: mine, s: st }; p.lx = lx; p.ly = ly; padState[i] = p;
  }
}

/* ---------- Movement and collision ---------- */
function collideWalls(tk) {
  const r = tk.r;
  tk.x = clamp(tk.x, r, W - r); tk.y = clamp(tk.y, r, H - r);
  const c0 = Math.floor((tk.x - r) / C), c1 = Math.floor((tk.x + r) / C), r0 = Math.floor((tk.y - r) / C), r1 = Math.floor((tk.y + r) / C);
  for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
    if (!tankSolidCell(cc, rr)) continue;
    const px = clamp(tk.x, cc * C, cc * C + C), py = clamp(tk.y, rr * C, rr * C + C), dx = tk.x - px, dy = tk.y - py, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 < 1e-6) { tk.x += (tk.x < cc * C + C / 2 ? -1 : 1) * r * 0.5; continue; }
    const d = Math.sqrt(d2); tk.x += dx / d * (r - d); tk.y += dy / d * (r - d);
  }
}
function move(tk, dx, dy) { tk.x += dx; collideWalls(tk); tk.y += dy; collideWalls(tk); }
function steer(tk, ang, spd, dt) {
  let d = angDiff(ang, tk.a), rev = 1;
  if (Math.abs(d) > Math.PI / 2) { d = angDiff(ang + Math.PI, tk.a); rev = -1; }
  const turn = tk.turn * dt; tk.a += clamp(d, -turn, turn);
  const win = tk.side === 0 ? 1.2 : 0.7;
  if (Math.abs(d) < win) { const s = spd * (1 - Math.abs(d) / win * 0.6) * dt * rev; move(tk, Math.cos(tk.a) * s, Math.sin(tk.a) * s); }
}
function separate() {
  const T = G.tanks;
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j]; if (!a.alive || !b.alive) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
    if (d >= m || d < 1e-6) continue;
    const push = m - d, nx = dx / d, ny = dy / d, aFix = a.t.speed === 0, bFix = b.t.speed === 0;
    const ka = aFix ? 0 : bFix ? 1 : 0.5, kb = bFix ? 0 : aFix ? 1 : 0.5;
    a.x -= nx * push * ka; a.y -= ny * push * ka; b.x += nx * push * kb; b.y += ny * push * kb;
    collideWalls(a); collideWalls(b);
  }
}

/* ---------- Firing, shells, mines ---------- */
function fire(tk) {
  const t = tk.t;
  if (tk.cd > 0 || tk.shellsOut >= t.maxShells) return false;
  const ca = Math.cos(tk.ta), sa = Math.sin(tk.ta), bx = tk.x + ca * 24, by = tk.y + sa * 24;
  tk.cd = t.cd;
  if (shellSolid(bx, by)) { puff(bx, by, 4); sfx('fizz'); return false; }
  G.shells.push({ x: bx, y: by, vx: ca * t.shellSpeed, vy: sa * t.shellSpeed, b: t.bounces, owner: tk, age: 0, fast: !!t.fast, trail: [] });
  tk.shellsOut++;
  tk.recoil = 1;
  if (tk.side === 0) { move(tk, -ca * 2.5, -sa * 2.5); G.shake = Math.min(16, G.shake + 1.6); tk.fireT = G.t; }
  G.parts.push({ k: 'flash', x: bx + ca * 4, y: by + sa * 4, a: tk.ta, life: 0, max: 0.07, size: 13 });
  for (let i = 0; i < 5; i++) G.parts.push({ k: 'smoke', x: bx, y: by, vx: ca * rnd(20, 60) + rnd(-20, 20), vy: sa * rnd(20, 60) + rnd(-20, 20), life: 0, max: rnd(0.3, 0.6), size: rnd(4, 7) });
  sfx(t.fast ? 'rocket' : 'shoot', tk.side);
  return true;
}
function killShell(i, fx) { const s = G.shells[i]; s.owner.shellsOut = Math.max(0, s.owner.shellsOut - 1); G.shells.splice(i, 1); if (fx) puff(s.x, s.y, 6); }
let lastBounceSfx = 0;
function updateShells(dt) {
  const S = G.shells;
  for (let i = S.length - 1; i >= 0; i--) {
    const s = S[i]; s.age += dt;
    const sp = Math.hypot(s.vx, s.vy), steps = Math.max(1, Math.ceil(sp * dt / 4));
    let dead = false;
    for (let k = 0; k < steps && !dead; k++) {
      const nx = s.x + s.vx * dt / steps, ny = s.y + s.vy * dt / steps;
      if (shellSolid(nx, ny)) {
        if (s.b <= 0) { dead = true; break; }
        const hx = shellSolid(nx, s.y), hy = shellSolid(s.x, ny);
        if (!hx && !hy) { s.vx = -s.vx; s.vy = -s.vy; } else { if (hx) s.vx = -s.vx; if (hy) s.vy = -s.vy; }
        s.b--; sparks(s.x, s.y, 4);
        if (G.t - lastBounceSfx > 0.05) { sfx('bounce'); lastBounceSfx = G.t; }
        continue;
      }
      s.x = nx; s.y = ny;
      for (const tk of G.tanks) {
        if (!tk.alive) continue;
        if (tk === s.owner && s.age < 0.15) continue;
        if (!G.ff && tk.side === 0 && s.owner.side === 0 && tk !== s.owner) continue;
        const rr = tk.r + 3;
        if ((tk.x - s.x) ** 2 + (tk.y - s.y) ** 2 < rr * rr) { killTank(tk, s.owner); dead = true; break; }
      }
      if (dead) break;
      for (const m of G.mines) if ((m.x - s.x) ** 2 + (m.y - s.y) ** 2 < 144) { m.fuse = 0; dead = true; break; }
    }
    if (dead) { killShell(i, true); continue; }
    s.trail.push(s.x, s.y); if (s.trail.length > 16) s.trail.splice(0, 2);
  }
  // shell vs shell
  for (let i = S.length - 1; i >= 0; i--) for (let j = i - 1; j >= 0; j--) {
    const a = S[i], b = S[j]; if (!a || !b) continue;
    if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 81) { puff((a.x + b.x) / 2, (a.y + b.y) / 2, 8); sfx('clink'); killShell(i, false); killShell(j, false); i--; break; }
  }
}
function layMine(tk) {
  if (tk.minesOut >= tk.t.mines) return false;
  for (const m of G.mines) if ((m.x - tk.x) ** 2 + (m.y - tk.y) ** 2 < 30 * 30) return false;
  G.mines.push({ x: tk.x, y: tk.y, owner: tk, t: 0, fuse: 10 });
  tk.minesOut++; sfx('mine'); return true;
}
function updateMines(dt) {
  for (const m of G.mines) {
    m.t += dt;
    if (m.t > 1.1) for (const tk of G.tanks) {
      if (!tk.alive || tk.side === m.owner.side) continue;
      if ((tk.x - m.x) ** 2 + (tk.y - m.y) ** 2 < 36 * 36) m.fuse = Math.min(m.fuse, m.t);
    }
  }
  for (let i = G.mines.length - 1; i >= 0; i--) { const m = G.mines[i]; if (m.t >= m.fuse) { G.mines.splice(i, 1); m.owner.minesOut = Math.max(0, m.owner.minesOut - 1); explode(m.x, m.y, 72, m.owner); } }
  for (let i = G.chain.length - 1; i >= 0; i--) { const c = G.chain[i]; c.t -= dt; if (c.t <= 0) { G.chain.splice(i, 1); c.m.fuse = 0; } }
}
function explode(x, y, R, by) {
  G.shake = Math.min(16, G.shake + 10); sfx('boom');
  for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), v = rnd(30, 190); G.parts.push({ k: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.35, 0.8), size: rnd(8, 18) }); }
  for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), v = rnd(10, 70); G.parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.8, 1.6), size: rnd(10, 20) }); }
  G.parts.push({ k: 'ring', x, y, life: 0, max: 0.35, size: R });
  G.decals.push({ k: 'scorch', x, y, r: R * 0.7 });
  for (const tk of G.tanks) if (tk.alive && Math.hypot(tk.x - x, tk.y - y) < R + tk.r * 0.4) killTank(tk, by);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (G.grid[r][c] !== 2) continue;
    if (Math.hypot(c * C + C / 2 - x, r * C + C / 2 - y) < R + 6) { G.grid[r][c] = 0; G.dirty = true; debris(c * C + C / 2, r * C + C / 2); }
  }
  for (let i = G.shells.length - 1; i >= 0; i--) { const s = G.shells[i]; if (Math.hypot(s.x - x, s.y - y) < R) killShell(i, true); }
  for (const m of G.mines) if (Math.hypot(m.x - x, m.y - y) < R + 10 && !G.chain.some(c => c.m === m)) G.chain.push({ m, t: 0.1 });
}
function killTank(tk, by) {
  if (!tk.alive) return;
  tk.alive = false; tk.deadT = G.t;
  if (tk.side === 1) G.kills++;
  G.freeze = Math.max(G.freeze || 0, tk.side === 0 ? 0.16 : 0.06);
  G.flashT = G.t; G.flashCol = tk.side === 0 ? 'rgba(255,90,60,' : 'rgba(255,245,210,';
  const pidOf = t => t && t.side === 0 && slots[t.slot].type === 'phone' ? slots[t.slot].phone : null;
  if (tk.side === 1 && pidOf(by)) tvSend({ k: 'fx', id: pidOf(by), e: 'kill' });
  if (tk.side === 0 && pidOf(tk)) tvSend({ k: 'fx', id: pidOf(tk), e: 'down' });
  G.shake = Math.min(16, G.shake + 7);
  for (let i = 0; i < 20; i++) { const a = rnd(0, TAU), v = rnd(40, 170); G.parts.push({ k: 'fire', x: tk.x, y: tk.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.3, 0.7), size: rnd(6, 14) }); }
  for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), v = rnd(60, 200); G.parts.push({ k: 'chip', x: tk.x, y: tk.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.5, 0.9), size: rnd(3, 6), col: tk.body, rot: rnd(0, TAU) }); }
  G.decals.push({ k: 'wreck', x: tk.x, y: tk.y, a: tk.a, col: tk.dark });
  sfx(tk.side === 0 ? 'down' : 'pop');
}
function puff(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(10, 60); G.parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.25, 0.5), size: rnd(3, 7) }); } }
function sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(60, 160); G.parts.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.12, 0.25), size: 2 }); } }
function debris(x, y) { for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), v = rnd(40, 160); G.parts.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.5, 1), size: rnd(3, 7), col: '#c8964f', rot: rnd(0, TAU) }); } }

/* ---------- Enemy brains ---------- */
function trace(sh, a, bounces) {
  let x = sh.x + Math.cos(a) * 24, y = sh.y + Math.sin(a) * 24, vx = Math.cos(a), vy = Math.sin(a), b = bounces, dist = 0;
  if (shellSolid(x, y)) return 0;
  const step = 7;
  while (dist < 1500) {
    const nx = x + vx * step, ny = y + vy * step;
    if (shellSolid(nx, ny)) {
      if (b <= 0) return 0;
      const hx = shellSolid(nx, y), hy = shellSolid(x, ny);
      if (!hx && !hy) { vx = -vx; vy = -vy; } else { if (hx) vx = -vx; if (hy) vy = -vy; }
      b--; continue;
    }
    x = nx; y = ny; dist += step;
    for (const tk of G.tanks) {
      if (!tk.alive) continue;
      const rr = tk.r + 5;
      if ((tk.x - x) ** 2 + (tk.y - y) ** 2 < rr * rr) { if (tk === sh && dist < 36) continue; return tk.side === 0 ? 1 : -1; }
    }
  }
  return 0;
}
function nearestPlayer(tk) {
  let best = null, bd = 1e9;
  for (const p of G.tanks) if (p.alive && p.side === 0) { const d = Math.hypot(p.x - tk.x, p.y - tk.y); if (d < bd) { bd = d; best = p; } }
  return best;
}
function aimPlan(tk) {
  const t = tk.t, tg = nearestPlayer(tk);
  if (!tg) { tk.aimA = null; return; }
  const a = Math.atan2(tg.y - tk.y, tg.x - tk.x); tk.idleA = a;
  const d = Math.hypot(tg.x - tk.x, tg.y - tk.y), lt = d / t.shellSpeed * 0.7;
  const al = Math.atan2(tg.y + tg.vy * lt - tk.y, tg.x + tg.vx * lt - tk.x) + rnd(-t.jitter, t.jitter);
  if (trace(tk, al, 0) === 1) { tk.aimA = al; return; }
  if (trace(tk, a, 0) === 1) { tk.aimA = a; return; }
  if (t.aimBounces > 0) {
    let best = null, bd = 9; const N = 96, off = rnd(0, TAU / N);
    for (let i = 0; i < N; i++) {
      const ang = off + i / N * TAU;
      if (trace(tk, ang, t.aimBounces) === 1) { const dd = Math.abs(angDiff(ang, tk.ta)); if (dd < bd) { bd = dd; best = ang; } }
    }
    if (best != null) { tk.aimA = best; return; }
  }
  tk.aimA = null;
}
function bfs(sc, sr, tc, tr) {
  if (tankSolidCell(tc, tr)) return null;
  const prev = new Int16Array(COLS * ROWS).fill(-1), q = [sr * COLS + sc]; prev[q[0]] = q[0];
  const goal = tr * COLS + tc;
  for (let qi = 0; qi < q.length; qi++) {
    const cur = q[qi]; if (cur === goal) break;
    const c = cur % COLS, r = (cur / COLS) | 0;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr; if (tankSolidCell(nc, nr)) continue;
      const n = nr * COLS + nc; if (prev[n] !== -1) continue; prev[n] = cur; q.push(n);
    }
  }
  if (prev[goal] === -1) return null;
  const path = []; let cur = goal;
  while (cur !== prev[cur]) { path.push([(cur % COLS) * C + C / 2, ((cur / COLS) | 0) * C + C / 2]); cur = prev[cur]; }
  return path.reverse();
}
function newPath(tk) {
  const tg = nearestPlayer(tk), sc = Math.floor(tk.x / C), sr = Math.floor(tk.y / C), near = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (G.grid[r][c] !== 0) continue;
    const x = c * C + C / 2, y = r * C + C / 2, dt2 = Math.hypot(x - tk.x, y - tk.y);
    if (dt2 > 340 || dt2 < 50) continue;
    if (G.mines.some(m => Math.hypot(m.x - x, m.y - y) < 70)) continue;
    near.push([c, r, tg ? Math.hypot(tg.x - x, tg.y - y) : 300]);
  }
  let cells = near.filter(n => n[2] > 140 && n[2] < 400);
  if (!cells.length) cells = near.filter(n => n[2] > 140).sort((a, b) => a[2] - b[2]).slice(0, 12);
  if (!cells.length) cells = near;
  for (let tries = 0; tries < 6 && cells.length; tries++) {
    const [c, r] = cells[(Math.random() * cells.length) | 0], p = bfs(sc, sr, c, r);
    if (p && p.length) { tk.path = p; tk.pathT = rnd(2, 4); return; }
  }
  tk.path = null; tk.pathT = rnd(0.5, 1);
}
function ai(tk, dt) {
  const t = tk.t;
  tk.aiT -= dt;
  if (tk.aiT <= 0) { tk.aiT = rnd(0.2, 0.35); aimPlan(tk); }
  const goal = tk.aimA != null ? tk.aimA : tk.idleA + Math.sin(G.t * 0.7 + tk.x) * 0.5;
  tk.ta += clamp(angDiff(goal, tk.ta), -t.turret * dt, t.turret * dt);
  if (tk.cd <= 0 && tk.shellsOut < t.maxShells) {
    const ease = G.level < 3 ? 1.35 : 1;
    if (tk.aimA != null && Math.abs(angDiff(tk.aimA, tk.ta)) < 0.06 && trace(tk, tk.ta, t.aimBounces) === 1) { fire(tk); tk.cd = t.cd * rnd(0.8, 1.3) * ease; }
    else if (Math.random() < dt * t.blind / ease && trace(tk, tk.ta, t.bounces) !== -1) { fire(tk); tk.cd = t.cd * rnd(1, 1.5) * ease; }
  }
  if (t.speed <= 0) return;
  // dodge shells heading this way
  if (tk.dodgeT > 0) { tk.dodgeT -= dt; steer(tk, tk.dodgeA, t.speed * 1.35, dt); return; }
  for (const s of G.shells) {
    const dx = tk.x - s.x, dy = tk.y - s.y, d = Math.hypot(dx, dy); if (d > 120 || d < 1) continue;
    const sp = Math.hypot(s.vx, s.vy), ux = s.vx / sp, uy = s.vy / sp, along = dx * ux + dy * uy; if (along < 0) continue;
    const perp = dx * uy - dy * ux; if (Math.abs(perp) > 30) continue;
    tk.dodgeA = Math.atan2(uy, ux) + (perp >= 0 ? -Math.PI / 2 : Math.PI / 2); tk.dodgeT = 0.35; tk.path = null; return;
  }
  for (const m of G.mines) { const d = Math.hypot(tk.x - m.x, tk.y - m.y); if (d < 85 && m.owner !== tk) { steer(tk, Math.atan2(tk.y - m.y, tk.x - m.x), t.speed * 1.2, dt); tk.path = null; return; } }
  if (t.mines && tk.mineCd <= 0 && tk.minesOut < t.mines) {
    const tg = nearestPlayer(tk), friends = G.tanks.some(o => o !== tk && o.alive && o.side === 1 && Math.hypot(o.x - tk.x, o.y - tk.y) < 100);
    if (tg && !friends && Math.hypot(tg.x - tk.x, tg.y - tk.y) < 330 && layMine(tk)) { tk.mineCd = t.mineCd * rnd(0.8, 1.4); tk.path = null; }
  }
  tk.pathT -= dt;
  if (!tk.path || !tk.path.length || tk.pathT <= 0) newPath(tk);
  if (tk.path && tk.path.length) {
    const [wx, wy] = tk.path[0];
    if (Math.hypot(wx - tk.x, wy - tk.y) < 8) tk.path.shift();
    else steer(tk, Math.atan2(wy - tk.y, wx - tk.x), t.speed, dt);
  }
  tk.stuckT += dt;
  if (tk.stuckT > 1) { if (Math.hypot(tk.x - tk.stuckX, tk.y - tk.stuckY) < 6) tk.path = null; tk.stuckT = 0; tk.stuckX = tk.x; tk.stuckY = tk.y; }
}

/* ---------- Players ---------- */
function drivePlayer(tk, inp, dt) {
  tk.ta = Math.atan2(inp.ay - tk.y, inp.ax - tk.x);
  let mx = inp.mx, my = inp.my; const m = Math.hypot(mx, my);
  if (m > 1) { mx /= m; my /= m; }
  if (m > 0.12) steer(tk, Math.atan2(my, mx), tk.t.speed * Math.min(1, m), dt);
  if (inp.fire) fire(tk);
  if (inp.mine) layMine(tk);
}

/* ---------- Phases ---------- */
function setPhase(p) { G.phase = p; G.phaseT = 0; renderOverlays(); }
function startGame(level) {
  ensureAudio();
  G.lives = 4; G.kills = 0; G.startTime = now();
  loadLevel(level || 0); setPhase('intro'); sfx('start');
}
function nextLevel() {
  if (G.level + 1 >= LEVELS.length) { setPhase('win'); sfx('win'); return; }
  if ((G.level + 1) % 4 === 0) { G.lives++; G.bonus = true; } else G.bonus = false;
  G.best = Math.max(G.best, G.level + 1); store.set('best', G.best);
  loadLevel(G.level + 1); setPhase('intro');
}
function afterDown() {
  G.lives--;
  if (G.lives <= 0) { setPhase('over'); sfx('over'); return; }
  loadLevel(G.level); setPhase('intro');
}
function togglePause(force) {
  if (G.phase !== 'play' && G.phase !== 'intro') return;
  G.paused = force != null ? force : !G.paused; renderOverlays();
}
const enemiesLeft = () => G.tanks.filter(t => t.alive && t.side === 1).length;
const playersLeft = () => G.tanks.filter(t => t.alive && t.side === 0).length;

function sim(dt) {
  for (const tk of G.tanks) {
    if (!tk.alive) continue;
    tk.cd -= dt; tk.mineCd -= dt;
    const ox = tk.x, oy = tk.y;
    if (tk.side === 0) drivePlayer(tk, readInput(tk.slot, tk), dt);
    else if (G.phase === 'play') ai(tk, dt);
    const d = Math.hypot(tk.x - ox, tk.y - oy);
    tk.vx = tk.vx * 0.8 + (tk.x - ox) / dt * 0.2; tk.vy = tk.vy * 0.8 + (tk.y - oy) / dt * 0.2;
    tk.trav += d; tk.markD += d;
    if (tk.markD > 10) { tk.markD = 0; G.marks.push({ x: tk.x, y: tk.y, a: tk.a, t: G.t }); if (G.marks.length > 900) G.marks.splice(0, 100); }
  }
  separate(); updateShells(dt); updateMines(dt);
  if (G.phase === 'play') {
    if (!enemiesLeft()) { setPhase('clear'); sfx('clear'); }
    else if (!playersLeft()) setPhase('down');
  }
}
function update(dt) {
  G.t += dt; G.phaseT += dt;
  pollPads(dt);
  if (keys.has('Comma') || keys.has('KeyK')) kb2.a -= 3.2 * dt;
  if (keys.has('Period') || keys.has('KeyL')) kb2.a += 3.2 * dt;
  if (G.paused) return;
  if (G.phase === 'intro' && G.phaseT > 1.9) setPhase('play');
  if (G.freeze > 0) { G.freeze -= dt; }
  else if (G.phase === 'play' || G.phase === 'clear' || G.phase === 'down' || G.phase === 'intro') { if (G.phase !== 'intro') sim(dt); else for (const tk of G.tanks) if (tk.side === 0 && tk.alive) { const ap = aimPoint(tk.slot); if (ap) tk.ta = Math.atan2(ap[1] - tk.y, ap[0] - tk.x); } }
  if (G.phase === 'clear' && G.phaseT > 2.4) nextLevel();
  if (G.phase === 'down' && G.phaseT > 2.4) afterDown();
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const p = G.parts[i]; p.life += dt;
    if (p.life >= p.max) { G.parts.splice(i, 1); continue; }
    if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; const f = p.k === 'chip' ? 0.9 : 0.93; p.vx *= Math.pow(f, dt * 60); p.vy *= Math.pow(f, dt * 60); }
  }
  G.shake *= Math.pow(0.86, dt * 60);
  for (const tk of G.tanks) if (tk.recoil) tk.recoil = Math.max(0, tk.recoil - dt * 9);
  hudTick();
}

/* ---------- Drawing ---------- */
const cv = $('cv'), ctx = cv.getContext('2d');
const bake = document.createElement('canvas'), bctx = bake.getContext('2d');
function seeded(n) { let s = n * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function bakeArena() {
  const k = 2; bake.width = (W + RIM * 2) * k; bake.height = (H + RIM * 2) * k;
  const b = bctx; b.setTransform(k, 0, 0, k, RIM * k, RIM * k);
  // rim
  b.fillStyle = '#7a3a22'; rr(b, -RIM, -RIM, W + RIM * 2, H + RIM * 2, 14); b.fill();
  b.fillStyle = '#9b4b2d'; rr(b, -RIM + 3, -RIM + 3, W + RIM * 2 - 6, H + RIM * 2 - 6, 12); b.fill();
  // floor
  b.fillStyle = '#e8cb93'; b.fillRect(0, 0, W, H);
  const rand = seeded(G.level + 3);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if ((r + c) % 2) { b.fillStyle = '#e2c287'; b.fillRect(c * C, r * C, C, C); }
    for (let i = 0; i < 3; i++) { b.fillStyle = rand() < 0.5 ? 'rgba(150,105,50,.12)' : 'rgba(255,245,215,.25)'; b.fillRect(c * C + rand() * C, r * C + rand() * C, 2, 2); }
  }
  b.fillStyle = 'rgba(90,55,20,.18)'; b.fillRect(0, 0, W, 6); b.fillRect(0, 0, 6, H);
  // pits
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (G.grid[r][c] === 3) {
    const x = c * C, y = r * C;
    b.fillStyle = '#b38c58'; rr(b, x + 2, y + 2, C - 4, C - 4, 10); b.fill();
    const g = b.createRadialGradient(x + C / 2, y + C / 2 + 4, 2, x + C / 2, y + C / 2, C / 2);
    g.addColorStop(0, '#1b120b'); g.addColorStop(1, '#4a3320'); b.fillStyle = g; rr(b, x + 5, y + 5, C - 10, C - 10, 8); b.fill();
  }
  // shadows
  b.fillStyle = 'rgba(80,45,15,.28)';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const v = G.grid[r][c]; if (v === 1 || v === 2) b.fillRect(c * C + 7, r * C + 7, C, C); }
  // blocks
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = G.grid[r][c], x = c * C, y = r * C; if (v !== 1 && v !== 2) continue;
    const below = r + 1 < ROWS && G.grid[r + 1][c] === v, face = below ? 0 : 9;
    if (v === 1) {
      b.fillStyle = '#8b3d24'; b.fillRect(x, y + C - face - 1, C, face + 1);
      b.fillStyle = '#c8633f'; b.fillRect(x, y - 1, C, C - face + 1);
      b.strokeStyle = '#a84f30'; b.lineWidth = 1.5; b.beginPath();
      const h = (C - face) / 2;
      b.moveTo(x, y + h); b.lineTo(x + C, y + h);
      const off = (r % 2) * C / 2; b.moveTo(x + C / 2 - off / 2, y); b.lineTo(x + C / 2 - off / 2, y + h);
      b.moveTo(x + (off ? C - 4 : C / 4), y + h); b.lineTo(x + (off ? C - 4 : C / 4), y + C - face);
      b.stroke();
      b.fillStyle = 'rgba(255,220,190,.18)'; b.fillRect(x, y - 1, C, 3);
    } else {
      b.fillStyle = '#8f6430'; b.fillRect(x + 1, y + C - face - 1, C - 2, face + 1);
      b.fillStyle = '#d4a35c'; b.fillRect(x + 1, y, C - 2, C - face);
      b.strokeStyle = '#9b6e35'; b.lineWidth = 3; b.strokeRect(x + 3, y + 2, C - 6, C - face - 4);
      b.lineWidth = 2.5; b.beginPath(); b.moveTo(x + 5, y + 4); b.lineTo(x + C - 5, y + C - face - 4); b.stroke();
    }
  }
  G.dirty = false;
}
function resize() {
  const box = $('stage').getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(box.width * dpr)); cv.height = Math.max(1, Math.round(box.height * dpr));
  cv.style.width = box.width + 'px'; cv.style.height = box.height + 'px';
  const s = Math.min(cv.width / (W + RIM * 2 + 8), cv.height / (H + RIM * 2 + 8));
  VIEW.s = s; VIEW.dpr = dpr; VIEW.ox = (cv.width - W * s) / 2; VIEW.oy = (cv.height - H * s) / 2;
}
// Camera aim: load the marker code only when a phone asks for it
const TT_V = ((document.currentScript && document.currentScript.src) || '').split('v=')[1] || '1';
let camLoad = null, camLay = null, camLayKey = '', camFade = 0;
function loadAimCam() {
  if (camLoad) return camLoad;
  const add = src => new Promise((ok, bad) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = bad; document.head.appendChild(sc); });
  camLoad = add('vendor/aruco.js?v=1').then(() => add('aimcam.js?v=' + TT_V)).catch(() => { camLoad = null; });
  return camLoad;
}
function camWanted() { for (const S of slots) { const ph = S.type === 'phone' && S.phone && phones.get(S.phone); if (ph && ph.cam && now() - ph.last < 4000) return true; } return false; }
function camLayout() { const key = [VIEW.s, VIEW.ox, VIEW.oy].join(); if (key !== camLayKey) { camLayKey = key; camLay = AimCam.layout(W, H, VIEW.ox / VIEW.s, VIEW.oy / VIEW.s); } return camLay; }
const toWorld = (cx, cy) => { const box = cv.getBoundingClientRect(); return [((cx - box.left) * VIEW.dpr - VIEW.ox) / VIEW.s, ((cy - box.top) * VIEW.dpr - VIEW.oy) / VIEW.s]; };

function drawTank(tk) {
  const c = ctx;
  c.save(); c.translate(tk.x, tk.y);
  c.fillStyle = 'rgba(70,40,12,.3)'; c.beginPath(); c.ellipse(4, 5, 19, 17, 0, 0, TAU); c.fill();
  c.rotate(tk.a);
  // treads
  for (const sy of [-15, 8]) {
    c.fillStyle = '#2f2923'; rr(c, -18, sy, 36, 7, 3); c.fill();
    c.fillStyle = '#4b4239'; const o = tk.trav % 6;
    for (let x = -18 + o; x < 17; x += 6) c.fillRect(x, sy + 1, 2, 5);
  }
  c.fillStyle = tk.dark; rr(c, -15, -10, 30, 20, 5); c.fill();
  c.fillStyle = tk.body; rr(c, -14, -10, 28, 17, 5); c.fill();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-12, -9, 24, 3);
  c.fillStyle = tk.dark; for (const [x, y] of [[-11, -6], [11, -6], [-11, 4], [11, 4]]) { c.beginPath(); c.arc(x, y, 1.4, 0, TAU); c.fill(); }
  if (tk.trim) { c.fillStyle = tk.trim; c.fillRect(-14, 4, 28, 3); }
  c.rotate(tk.ta - tk.a);
  const kick = (tk.recoil || 0) * 5; c.translate(-kick, 0);
  c.fillStyle = tk.dark; rr(c, 2, -3.5, 24, 7, 2); c.fill();
  c.fillStyle = tk.body; rr(c, 2, -2.5, 22, 4, 2); c.fill();
  c.fillStyle = tk.dark; c.fillRect(22, -4.5, 5, 9);
  c.translate(kick, 0);
  c.fillStyle = tk.dark; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill();
  c.fillStyle = tk.body; c.beginPath(); c.arc(-0.5, -1, 8.5, 0, TAU); c.fill();
  c.fillStyle = tk.trim || 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-2, -2.5, 3, 0, TAU); c.fill();
  c.restore();
  if (tk.side === 0) {
    c.font = '700 13px Rubik, system-ui, sans-serif'; c.textAlign = 'center';
    c.fillStyle = PCOL[tk.slot].dark; c.fillText(tk.slot ? '2' : '1', tk.x, tk.y - 23);
  }
}
function drawCross(s) {
  const p = aimPoint(s), tk = G.tanks.find(t => t.side === 0 && t.slot === s && t.alive);
  if (!p || !tk) return;
  const c = ctx, col = PCOL[s].ring, [x, y] = p;
  c.save();
  c.strokeStyle = col; c.globalAlpha = 0.35; c.setLineDash([4, 8]); c.lineWidth = 2;
  c.beginPath(); c.moveTo(tk.x + Math.cos(tk.ta) * 26, tk.y + Math.sin(tk.ta) * 26); c.lineTo(x, y); c.stroke();
  c.setLineDash([]); c.globalAlpha = 1;
  c.lineWidth = 3; c.strokeStyle = 'rgba(40,20,5,.55)'; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.stroke();
  const pulse = tk.fireT != null ? Math.max(0, 1 - (G.t - tk.fireT) / 0.18) : 0;
  c.lineWidth = 2.5 + pulse * 2; c.strokeStyle = col; c.beginPath(); c.arc(x, y, 13 + pulse * 7, 0, TAU); c.stroke();
  c.beginPath(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + dx * 8, y + dy * 8); c.lineTo(x + dx * 19, y + dy * 19); } c.stroke();
  c.fillStyle = col; c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill();
  c.restore();
  const ph = slots[s].type === 'phone' && phones.get(slots[s].phone);
  if (ph && ph.cl) { const k = 15 + Math.sin(now() / 160) * 1.5; c.save(); c.strokeStyle = col; c.globalAlpha = 0.9; c.lineWidth = 2.5; c.setLineDash([]);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(x + sx * k, y + sy * (k - 6)); c.lineTo(x + sx * k, y + sy * k); c.lineTo(x + sx * (k - 6), y + sy * k); c.stroke(); } c.restore(); }
}
function draw() {
  if (G.dirty) bakeArena();
  const c = ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#21160e'; c.fillRect(0, 0, cv.width, cv.height);
  const s = VIEW.s, sx = rnd(-1, 1) * G.shake * s * 0.5, sy = rnd(-1, 1) * G.shake * s * 0.5;
  c.setTransform(s, 0, 0, s, VIEW.ox + sx, VIEW.oy + sy);
  c.drawImage(bake, -RIM, -RIM, W + RIM * 2, H + RIM * 2);
  // decals
  for (const d of G.decals) {
    if (d.k === 'scorch') { const g = c.createRadialGradient(d.x, d.y, 2, d.x, d.y, d.r); g.addColorStop(0, 'rgba(50,30,15,.45)'); g.addColorStop(1, 'rgba(50,30,15,0)'); c.fillStyle = g; c.beginPath(); c.arc(d.x, d.y, d.r, 0, TAU); c.fill(); }
    else { c.save(); c.translate(d.x, d.y); c.rotate(d.a); c.strokeStyle = d.col; c.globalAlpha = 0.55; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-11, -11); c.lineTo(11, 11); c.moveTo(11, -11); c.lineTo(-11, 11); c.stroke(); c.restore(); }
  }
  // tread marks
  for (const m of G.marks) {
    const age = G.t - m.t; if (age > 9) continue;
    c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.fillStyle = `rgba(110,75,35,${0.22 * (1 - age / 9)})`;
    c.fillRect(-2, -15, 4, 6); c.fillRect(-2, 9, 4, 6); c.restore();
  }
  // mines
  for (const m of G.mines) {
    c.fillStyle = 'rgba(60,35,10,.3)'; c.beginPath(); c.arc(m.x + 2, m.y + 3, 10, 0, TAU); c.fill();
    c.fillStyle = '#3d3a35'; c.beginPath(); c.arc(m.x, m.y, 9, 0, TAU); c.fill();
    c.strokeStyle = m.owner.side === 0 ? PCOL[m.owner.slot].ring : '#ece1bd'; c.lineWidth = 2; c.stroke();
    const left = m.fuse - m.t, blink = left < 2.5 ? Math.sin(G.t * 28) > 0 : Math.sin(G.t * 6) > 0.6;
    c.fillStyle = blink ? '#ff4a2e' : '#7a2a1d'; c.beginPath(); c.arc(m.x, m.y, 3.5, 0, TAU); c.fill();
  }
  // tanks
  for (const tk of G.tanks) if (tk.alive) drawTank(tk);
  // shells
  for (const sh of G.shells) {
    const tr = sh.trail;
    if (tr.length > 3) { c.strokeStyle = sh.fast ? 'rgba(255,120,80,.55)' : 'rgba(255,255,255,.55)'; c.lineWidth = sh.fast ? 4 : 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(tr[0], tr[1]); for (let i = 2; i < tr.length; i += 2) c.lineTo(tr[i], tr[i + 1]); c.stroke(); }
    const a = Math.atan2(sh.vy, sh.vx);
    c.save(); c.translate(sh.x, sh.y); c.rotate(a);
    c.fillStyle = 'rgba(60,35,10,.3)'; c.fillRect(-4, 2, 10, 5);
    c.fillStyle = '#3b3a3f'; rr(c, -6, -3, 12, 6, 3); c.fill();
    c.fillStyle = sh.fast ? '#ff6a3d' : '#d9d6cf'; rr(c, -5, -2, 9, 3, 1.5); c.fill();
    if (sh.fast) { c.fillStyle = '#ffd25a'; c.beginPath(); c.moveTo(-6, -2); c.lineTo(-13 - Math.random() * 5, 0); c.lineTo(-6, 2); c.fill(); }
    c.restore();
  }
  // particles
  for (const p of G.parts) {
    const k = p.life / p.max;
    if (p.k === 'fire') { c.fillStyle = k < 0.3 ? '#fff1b0' : k < 0.6 ? '#ffb238' : '#e2532c'; c.globalAlpha = 1 - k; c.beginPath(); c.arc(p.x, p.y, p.size * (0.6 + k), 0, TAU); c.fill(); }
    else if (p.k === 'smoke') { c.fillStyle = '#6d6259'; c.globalAlpha = 0.45 * (1 - k); c.beginPath(); c.arc(p.x, p.y, p.size * (0.7 + k), 0, TAU); c.fill(); }
    else if (p.k === 'spark') { c.strokeStyle = '#fff4c2'; c.globalAlpha = 1 - k; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke(); }
    else if (p.k === 'chip') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + k * 8); c.globalAlpha = 1 - k * k; c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); c.restore(); }
    else if (p.k === 'flash') { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.globalAlpha = 1 - k; c.fillStyle = '#fff6c8'; c.beginPath(); c.moveTo(-2, -5); c.lineTo(p.size, 0); c.lineTo(-2, 5); c.closePath(); c.fill(); c.fillStyle = '#ffd15a'; c.beginPath(); c.arc(0, 0, 5 * (1 - k) + 2, 0, TAU); c.fill(); c.restore(); }
    else if (p.k === 'ring') { c.strokeStyle = '#fff1b0'; c.globalAlpha = 1 - k; c.lineWidth = 6 * (1 - k); c.beginPath(); c.arc(p.x, p.y, p.size * (0.3 + 0.7 * k), 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  }
  if (G.flashT != null && G.t - G.flashT < 0.12) { c.fillStyle = G.flashCol + (0.22 * (1 - (G.t - G.flashT) / 0.12)) + ')'; c.fillRect(0, 0, W, H); }
  for (let s2 = 0; s2 < 2; s2++) if (slotActive(s2)) drawCross(s2);
  // banner
  const B = banner();
  if (B) {
    c.save(); const bw = 520, bh = B[1] ? 120 : 84, bx = W / 2 - bw / 2, by = H / 2 - bh / 2;
    c.fillStyle = 'rgba(33,22,14,.88)'; rr(c, bx, by, bw, bh, 18); c.fill();
    c.strokeStyle = '#e8cb93'; c.lineWidth = 3; c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#fbf0d8'; c.font = '400 38px Bungee, Impact, sans-serif'; c.fillText(B[0], W / 2, by + 54);
    if (B[1]) { c.font = '500 19px Rubik, system-ui, sans-serif'; c.fillStyle = '#e8cb93'; c.fillText(B[1], W / 2, by + 90); }
    c.restore();
  }
  // camera aim marks, for phones that aim with their camera (drawn beside the play area when there's room)
  camFade += ((camWanted() ? 1 : 0) - camFade) * 0.08;
  if (camFade > 0.01 && window.AimCam) { c.setTransform(VIEW.s, 0, 0, VIEW.s, VIEW.ox, VIEW.oy); AimCam.drawMarks(c, camLayout(), Math.min(1, camFade * 1.15)); }
  // touch stick (screen space)
  if (touch.stick != null) {
    c.setTransform(1, 0, 0, 1, 0, 0); const d = VIEW.dpr;
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(touch.sx * d, touch.sy * d, 62 * d, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(touch.kx * d, touch.ky * d, 28 * d, 0, TAU); c.fill();
  }
}
function banner() {
  const L = LEVELS[G.level];
  if (G.phase === 'intro') { const n = enemiesLeft(); return [`Level ${G.level + 1}`, `${L.name} · ${n} enemy tank${n === 1 ? '' : 's'}${G.bonus && G.level % 4 === 0 && G.level ? ' · +1 life' : ''}`]; }
  if (G.phase === 'clear') return ['Cleared!', G.level + 1 < LEVELS.length ? 'Next level coming up' : 'That was the last one'];
  if (G.phase === 'down') return [G.lives > 1 ? 'Tanks down' : 'Out of tanks', G.lives > 1 ? `${G.lives - 1} ${G.lives - 1 === 1 ? 'life' : 'lives'} left, try again` : ''];
  return null;
}

/* ---------- Sound: synthesized in the page ---------- */
let AC = null, master = null, noiseBuf = null;
function ensureAudio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = G.muted ? 0 : 0.7; master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state === 'suspended') AC.resume();
  } catch (e) { AC = null; }
  if (AC && MUS.on) musicStart();
}
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function tone(type, f0, f1, dur, vol, delay) {
  if (!AC) return; const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, 0.005, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, f0, f1, q, delay) {
  if (!AC) return; const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; fl.type = 'lowpass'; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, 0.004, vol, dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
}
const notes = (list, type, vol, step) => list.forEach((f, i) => tone(type, f, f * 0.998, step * 1.6, vol, i * step));
const SFX = {
  shoot(side) { tone('square', side ? 330 : 440, side ? 130 : 160, 0.09, 0.07); noise(0.07, 0.12, 4000, 600); tone('sine', 120, 60, 0.08, 0.12); },
  rocket() { noise(0.22, 0.12, 6000, 900, 3); tone('sawtooth', 700, 220, 0.18, 0.05); },
  bounce() { tone('triangle', 1250, 1700, 0.05, 0.06); tone('sine', 2400, 2000, 0.03, 0.03); },
  clink() { tone('square', 1800, 900, 0.06, 0.05); noise(0.05, 0.08, 6000, 2000); },
  fizz() { noise(0.08, 0.06, 2500, 400); },
  mine() { tone('square', 260, 260, 0.04, 0.05); tone('square', 390, 390, 0.05, 0.05, 0.07); },
  boom() { noise(0.7, 0.4, 1600, 90, 0.7); tone('sine', 140, 38, 0.45, 0.3); tone('triangle', 70, 30, 0.6, 0.15); },
  pop() { noise(0.4, 0.3, 2400, 120); tone('sine', 220, 50, 0.3, 0.22); tone('square', 660, 220, 0.12, 0.04, 0.02); },
  down() { noise(0.5, 0.35, 1800, 100); notes([392, 330, 262, 196], 'triangle', 0.08, 0.11); },
  start() { notes([262, 330, 392, 523], 'square', 0.05, 0.08); },
  clear() { notes([392, 494, 587, 784, 988], 'triangle', 0.09, 0.07); notes([196, 247, 294], 'square', 0.03, 0.12); },
  win() { notes([523, 659, 784, 1047, 784, 1047, 1319], 'triangle', 0.1, 0.11); },
  over() { notes([330, 311, 294, 262, 196], 'sawtooth', 0.05, 0.16); },
  click() { tone('square', 900, 700, 0.03, 0.04); }
};
function sfx(n, a) { if (G.muted || !AC || !SFX[n]) return; try { SFX[n](a); } catch (e) {} }


/* ---------- Background music: a short original loop, built from oscillators ---------- */
const MUS = { on: store.get('music', true), timer: null, step: 0, next: 0, gain: null };
// semitones from A3 (220 Hz); null = rest. 32 steps of 8th notes, two phrases.
const LEAD = [7, null, 7, 10, 12, null, 10, 7, 5, null, 3, 5, 7, null, null, null, 7, null, 7, 10, 12, 14, 15, 14, 12, null, 10, 12, 7, null, null, null];
const BASS = [-17, -5, -17, -5, -20, -8, -20, -8, -22, -10, -22, -10, -17, -5, -15, -13, -17, -5, -17, -5, -20, -8, -20, -8, -22, -10, -24, -12, -17, -5, -17, -5];
const hz = n => 220 * Math.pow(2, n / 12);
function musNote(type, f, t, dur, vol) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + dur + 0.02);
}
function musHat(t, vol) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 7000;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); s.connect(f); f.connect(g); g.connect(MUS.gain); s.start(t); s.stop(t + 0.06);
}
function musTick() {
  if (!AC || !MUS.on) return;
  const spb = 60 / 138 / 2; // eighth notes at 138 bpm
  while (MUS.next < AC.currentTime + 0.25) {
    const i = MUS.step % 32, t = MUS.next, calm = G.phase === 'title' || G.paused;
    if (LEAD[i] != null && !calm) musNote('square', hz(LEAD[i]), t, spb * 0.9, 0.035);
    musNote('triangle', hz(BASS[i]), t, spb * 0.8, calm ? 0.07 : 0.1);
    if (!calm) musHat(t, i % 2 ? 0.025 : 0.05);
    if (i % 8 === 4 && !calm) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1800; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); s.connect(f); f.connect(g); g.connect(MUS.gain); s.start(t); s.stop(t + 0.15); }
    MUS.step++; MUS.next += spb;
  }
}
function musicStart() {
  if (!AC || MUS.timer) return;
  if (!MUS.gain) { MUS.gain = AC.createGain(); MUS.gain.gain.value = 0.55; MUS.gain.connect(master); }
  MUS.next = AC.currentTime + 0.1; MUS.timer = setInterval(musTick, 80);
}
function musicStop() { clearInterval(MUS.timer); MUS.timer = null; }
function setMusic(on) { MUS.on = on; store.set('music', on); if (on) { ensureAudio(); musicStart(); } else musicStop(); if ($('mus')) $('mus').checked = on; }

/* ---------- Overlays, lobby and HUD ---------- */
const INPUTS = [['mouse', 'Mouse or trackpad'], ['keys', 'Keyboard only'], ['pad', 'Gamepad'], ['phone', 'Phone'], ['touch', 'Touch screen'], ['off', 'Off']];
function renderLobby() {
  const box = $('slots'); if (!box) return;
  box.innerHTML = [0, 1].map(s => {
    const S = slots[s], opts = INPUTS.filter(([k]) => s === 1 || k !== 'off');
    let note = '';
    if (S.type === 'pad') { const p = padState[padIndexFor(s)]; note = p ? 'Gamepad ready' : 'Plug in a gamepad and press any button'; }
    if (S.type === 'phone') note = S.phone && phones.has(S.phone) ? 'Phone paired' : 'Waiting for a phone: open Phone setup';
    if (S.type === 'mouse') note = slots.some(x => x.type === 'keys') ? 'Point to aim, click to fire, WASD to drive, Space or two-finger click for a mine' : 'Point to aim, click to fire, WASD or arrows to drive, Space or two-finger click for a mine';
    if (S.type === 'touch') note = 'Left thumb drives, tap the arena to aim and fire';
    if (S.type === 'keys') note = 'Arrows drive, K and L (or comma and period) turn the turret, Enter or / fires, right Shift drops a mine';
    if (S.type === 'off') note = 'Solo game';
    return `<div class="slot" style="--pc:${PCOL[s].body}"><div class="slothead"><span class="dot"></span>Player ${s + 1}</div>
      <div class="seg" role="group" aria-label="Player ${s + 1} controls">${opts.map(([k, l]) => `<button data-s="${s}" data-k="${k}" class="${S.type === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="note">${note}</p></div>`;
  }).join('');
  const lv = $('levelSel');
  if (lv) lv.innerHTML = LEVELS.map((L, i) => `<option value="${i}" ${i > G.best ? 'disabled' : ''}>${i + 1}. ${L.name}${i > G.best ? ' (locked)' : ''}</option>`).join('');
  $('ff').checked = G.ff; $('snd').checked = !G.muted; $('mus').checked = MUS.on;
  $('tMine').hidden = !slots.some(x => x.type === 'touch') || G.phase === 'title';
}
function setSlot(s, k) {
  slots[s].type = k; if (k !== 'phone') slots[s].phone = null;
  store.set('in' + s, k === 'phone' ? (s ? 'off' : 'mouse') : k);
  if (k === 'phone') openPhonePanel();
  syncSeen(); renderLobby();
}
function renderOverlays() {
  const p = G.phase;
  $('menu').hidden = p !== 'title';
  $('end').hidden = !(p === 'over' || p === 'win');
  $('pause').hidden = !G.paused;
  $('hud').hidden = p === 'title';
  if (p === 'over' || p === 'win') {
    const secs = Math.round((now() - G.startTime) / 1000);
    $('endTitle').textContent = p === 'win' ? 'All 12 levels cleared' : 'Game over';
    $('endText').textContent = p === 'win' ? `${G.kills} enemy tanks in ${Math.floor(secs / 60)} min ${secs % 60} s.` : `You reached level ${G.level + 1}, ${LEVELS[G.level].name}, with ${G.kills} enemy tanks taken out.`;
  }
  $('tMine').hidden = !slots.some(x => x.type === 'touch') || p === 'title';
  cv.style.cursor = p === 'title' ? 'default' : 'none';
}
let hudLast = '';
function hudTick() {
  if (G.phase === 'title') return;
  const fb = (slots[0].type === 'phone' && !(phones.get(slots[0].phone) && now() - phones.get(slots[0].phone).last < 1500)) || (slots[0].type === 'pad' && !padState[padIndexFor(0)]);
  const txt = `${G.level + 1}|${G.lives}|${enemiesLeft()}|${fb}|${slots.map(s => s.type + (s.phone || '')).join()}`;
  if (txt === hudLast) return; hudLast = txt;
  $('hLevel').textContent = `Level ${G.level + 1} · ${LEVELS[G.level].name}`;
  $('hLives').textContent = `${G.lives} ${G.lives === 1 ? 'life' : 'lives'}`;
  $('hNote').hidden = !fb; $('hNote').textContent = slots[0].type === 'phone' ? 'No phone connected, so Player 1 uses the mouse and keys' : 'No gamepad found, so Player 1 uses the mouse and keys';
  $('hEnemies').textContent = `${enemiesLeft()} enemy left`.replace('enemy left', enemiesLeft() === 1 ? 'enemy left' : 'enemies left');
}

/* ---------- Pointer, keyboard, touch ---------- */
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointermove', e => {
  const [x, y] = toWorld(e.clientX, e.clientY);
  if (e.pointerType === 'mouse') { mouse.x = clamp(x, 0, W); mouse.y = clamp(y, 0, H); mouse.moved = true; return; }
  if (e.pointerId === touch.stick) {
    let dx = e.clientX - touch.sx, dy = e.clientY - touch.sy; const d = Math.hypot(dx, dy), m = 62;
    if (d > m) { dx = dx / d * m; dy = dy / d * m; }
    touch.kx = touch.sx + dx; touch.ky = touch.sy + dy; touch.mx = dx / m; touch.my = dy / m;
  } else if (e.pointerType !== 'mouse') { touch.ax = clamp(x, 0, W); touch.ay = clamp(y, 0, H); }
});
cv.addEventListener('pointerdown', e => {
  ensureAudio();
  const [x, y] = toWorld(e.clientX, e.clientY);
  if (e.pointerType === 'mouse') {
    mouse.x = clamp(x, 0, W); mouse.y = clamp(y, 0, H);
    if (e.button === 0) mouse.f++; else if (e.button === 2) mouse.m++;
    return;
  }
  const box = cv.getBoundingClientRect();
  if (e.clientX - box.left < box.width * 0.33 && touch.stick == null) {
    touch.stick = e.pointerId; touch.sx = touch.kx = e.clientX; touch.sy = touch.ky = e.clientY; touch.mx = touch.my = 0;
  } else { touch.ax = clamp(x, 0, W); touch.ay = clamp(y, 0, H); touch.f++; }
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
});
const endTouch = e => { if (e.pointerId === touch.stick) { touch.stick = null; touch.mx = touch.my = 0; } };
cv.addEventListener('pointerup', endTouch); cv.addEventListener('pointercancel', endTouch);
$('tMine').addEventListener('pointerdown', e => { e.preventDefault(); touch.m++; });
addEventListener('keydown', e => {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.code !== 'Escape') return;
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'KeyE') { mouse.m++; e.preventDefault(); }
  if (e.code === 'Enter' || e.code === 'Slash') { kb2.f++; }
  if (e.code === 'ShiftRight' || e.code === 'Quote') { kb2.m++; }
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (e.code === 'KeyM') setMuted(!G.muted);
  if (e.code === 'KeyN') setMusic(!MUS.on);
  if (e.code === 'Enter' && G.phase === 'title' && !(e.target && e.target.tagName === 'BUTTON')) startGame(+$('levelSel').value || 0);
  if (/^Arrow/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
function setMuted(m) { G.muted = m; store.set('muted', m); if (master) master.gain.value = m ? 0 : 0.7; if ($('snd')) $('snd').checked = !m; }

/* ---------- Buttons ---------- */
$('slots').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) { sfxClick(); setSlot(+b.dataset.s, b.dataset.k); } });
const sfxClick = () => { ensureAudio(); sfx('click'); };
$('bStart').addEventListener('click', () => startGame(+$('levelSel').value || 0));
$('bAgain').addEventListener('click', () => startGame(G.phase === 'over' ? 0 : 0));
$('bRetry').addEventListener('click', () => { G.lives = Math.max(G.lives, 1); startGameAt(G.level); });
function startGameAt(i) { ensureAudio(); G.lives = 4; G.kills = 0; G.startTime = now(); loadLevel(i); setPhase('intro'); }
$('bEndTitle').addEventListener('click', toTitle);
$('bResume').addEventListener('click', () => togglePause(false));
$('bRestart').addEventListener('click', () => { G.paused = false; loadLevel(G.level); setPhase('intro'); });
$('bQuit').addEventListener('click', () => { G.paused = false; toTitle(); });
$('bPause').addEventListener('click', () => togglePause());
$('ff').addEventListener('change', e => { G.ff = e.target.checked; store.set('ff', G.ff); });
$('snd').addEventListener('change', e => { ensureAudio(); setMuted(!e.target.checked); });
$('mus').addEventListener('change', e => setMusic(e.target.checked));
$('bFull').addEventListener('click', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
  catch (e) { flash('Full screen is blocked here. Open the page in its own browser tab and use F11.'); }
});
$('bPhones').addEventListener('click', openPhonePanel);
$('bPhonesClose').addEventListener('click', () => { $('phones').hidden = true; });
$('bBeRemote').addEventListener('click', () => startRemoteUI());
(async () => {
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) {}
  const b = $('bOffline'); if (!dl || !b) return; b.hidden = false;
  let file = null; fetch('tin-tread-offline.html').then(r => r.ok ? r.text() : null).then(t => { file = t; }).catch(() => {});
  b.addEventListener('click', async () => {
    if (!file) { flash('The offline copy is still loading. Try again in a moment.'); return; }
    try { await dl.save({ filename: 'tin-tread.html', data: file }); flash('Saved. Open tin-tread.html in Chrome or Safari to play with no internet.'); }
    catch (e) { if (e && e.code !== 'declined') flash('This view cannot save files. Open the page in a browser on your computer to download it.'); }
  });
})();
/* ---------- Play offline: saved by the browser, as one file, or the program in offline/ ---------- */
if (!INSIDE_CLAUDE && !LOCAL && /^http/.test(location.protocol)) {
  $('bOffline').hidden = false;
  $('bOffline').addEventListener('click', () => { $('offline').hidden = false; });
  $('bOfflineClose').addEventListener('click', () => { $('offline').hidden = true; });
  $('bOneFile').addEventListener('click', async () => {
    try {
      const url = URL.createObjectURL(new Blob([await oneFile()], { type: 'text/html' })), a = document.createElement('a');
      a.href = url; a.download = 'tin-tread.html'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      flash('Saved. Open tin-tread.html from your downloads any time, no internet needed.');
    } catch (e) { flash('Could not put the file together. Check the internet connection and try again.'); }
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'saved') $('swState').textContent = 'Saved: this page now also opens without internet.'; });
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(reg => reg.active.postMessage('save')).catch(() => {});
  }
}
// The whole game as one page: scripts and fonts are placed inside it.
async function oneFile() {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; };
  let page = await (await get('./')).text();
  page = page.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '');
  for (const [tag, src] of [...page.matchAll(/<script src="([^"]+)"><\/script>/g)]) {
    const js = (await (await get(src)).text()).replace(/<\/script/gi, '<\\/script');
    page = page.replace(tag, () => '<script>' + js + '</' + 'script>');
  }
  for (const [tag, src] of [...page.matchAll(/url\((fonts\/[^)]+)\)/g)]) {
    let bin = ''; for (const b of new Uint8Array(await (await get(src)).arrayBuffer())) bin += String.fromCharCode(b);
    page = page.replace(tag, () => `url(data:font/woff2;base64,${btoa(bin)})`);
  }
  return page;
}
function toTitle() { G.paused = false; loadLevel(0); setPhase('title'); renderLobby(); }
let flashT = null;
function flash(msg) { const f = $('flash'); f.textContent = msg; f.hidden = false; clearTimeout(flashT); flashT = setTimeout(() => { f.hidden = true; }, 4200); }

/* ---------- Phone controllers over the page's live room ---------- */
let room = null, sub = null, roomCode = '', tvTimer = null;
const unwrap = a => (a && typeof a === 'object' && a.data && typeof a.data === 'object' && !a.k) ? a.data : a;
const fin = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
function makeCode() { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += L[(Math.random() * L.length) | 0]; return s; }
async function getRoom() {
  if (room) return room;
  try { room = window.claude && window.claude.use ? await window.claude.use('room') : null; } catch (e) { room = null; }
  return room;
}

/* A tiny MQTT-over-WebSocket client (publish and subscribe, QoS 0). Phones and the big screen
   meet on a free public broker, which works through any network, even when a direct link can't. */
// Two free public brokers: one on the normal web port (works on most guest wifi), one as a spare.
const BROKERS = window.TT_BROKERS || (window.TT_BROKER ? [{ url: window.TT_BROKER }] : [{ url: 'wss://public.cloud.shiftr.io', user: 'public', pass: 'public' }, { url: 'wss://broker.hivemq.com:8884/mqtt' }]);
// Our own relay: a WebSocket room per code on Cloudflare's edge (Workers + Durable Objects, free plan). Much quicker than the public brokers.
const ROOM_RELAY = window.TT_ROOM !== undefined ? window.TT_ROOM : 'wss://tintread-relay.crux-hayjorg.workers.dev';
function relay(onMsg, onState) {
  if (LOCAL) return httpRoom(onMsg, onState);
  const cs = BROKERS.map(b => miniMqtt(b.url, onMsg, onState, b));
  if (ROOM_RELAY) cs.unshift(wsRoom(ROOM_RELAY, onMsg, onState));
  return { sub(t) { cs.forEach(c => c.sub(t)); }, pub(t, m) { if (ROOM_RELAY && cs[0].up) { cs[0].pub(t, m); return; } cs.forEach(c => c.pub(t, m)); }, get up() { return cs.some(c => c.up); }, get fast() { return !!(ROOM_RELAY && cs[0].up); }, close() { cs.forEach(c => c.close()); } };
}
function miniMqtt(url, onMsg, onState, auth) {
  let ws = null, up = false, stop = false, backoff = 1000, ping = null;
  const subs = new Set(), enc = new TextEncoder(), dec = new TextDecoder();
  const vlen = n => { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; o.push(b); } while (n > 0); return o; };
  const str = x => { const b = enc.encode(x); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (h, body) => new Uint8Array([h, ...vlen(body.length), ...body]);
  const send = u => { try { if (ws && ws.readyState === 1) ws.send(u); } catch (e) {} };
  const subPkt = t => send(pkt(0x82, [0, 1, ...str(t), 0]));
  function parse(d) {
    let i = 0;
    while (i < d.length) {
      const h = d[i]; let mul = 1, l = 0, j = i + 1, b;
      do { b = d[j++]; l += (b & 127) * mul; mul *= 128; } while (b & 128 && j < d.length);
      const body = d.subarray(j, j + l); i = j + l;
      const type = h >> 4;
      if (type === 2 && body[1] === 0) { up = true; backoff = 1000; subs.forEach(subPkt); clearInterval(ping); ping = setInterval(() => send(new Uint8Array([0xC0, 0])), 25000); onState && onState(true); }
      else if (type === 3) { const tl = (body[0] << 8) | body[1], q = (h >> 1) & 3, off = 2 + tl + (q ? 2 : 0); try { onMsg(dec.decode(body.subarray(2, 2 + tl)), dec.decode(body.subarray(off))); } catch (e) {} }
    }
  }
  function open() {
    try { ws = new WebSocket(url, 'mqtt'); } catch (e) { retry(); return; }
    ws.binaryType = 'arraybuffer';
    const cid = str('tt' + Math.random().toString(36).slice(2, 12)), a = auth && auth.user;
    ws.onopen = () => send(pkt(0x10, [...str('MQTT'), 4, a ? 0xC2 : 2, 0, 60, ...cid, ...(a ? [...str(auth.user), ...str(auth.pass || '')] : [])]));
    ws.onmessage = e => parse(new Uint8Array(e.data));
    ws.onclose = () => { up = false; clearInterval(ping); onState && onState(false); retry(); };
    ws.onerror = () => {};
  }
  function retry() { if (stop) return; setTimeout(open, backoff); backoff = Math.min(backoff * 2, 8000); }
  open();
  return {
    sub(t) { subs.add(t); if (up) subPkt(t); },
    pub(t, m) { if (up) send(pkt(0x30, [...str(t), ...enc.encode(m)])); },
    get up() { return up; },
    close() { stop = true; clearInterval(ping); try { send(new Uint8Array([0xE0, 0])); ws && ws.close(); } catch (e) {} }
  };
}
function wsRoom(base, onMsg, onState) {
  let ws = null, up = false, stop = false, backoff = 500, code = '', ping = null;
  const subs = new Set();
  function open() {
    if (!code || stop) return;
    try { ws = new WebSocket(base + '/room/' + code); } catch (e) { retry(); return; }
    ws.onopen = () => { up = true; backoff = 500; clearInterval(ping); ping = setInterval(() => { try { ws.send('ping'); } catch (e) {} }, 20000); onState && onState(true); };
    ws.onmessage = e => { if (e.data === 'pong') return; try { const o = JSON.parse(e.data); if (subs.has(o.t)) onMsg(o.t, o.m); } catch (er) {} };
    ws.onclose = () => { up = false; clearInterval(ping); onState && onState(false); retry(); };
    ws.onerror = () => {};
  }
  function retry() { if (stop) return; setTimeout(open, backoff); backoff = Math.min(backoff * 2, 8000); }
  return {
    sub(t) { subs.add(t); const c = (t.split('/')[2] || '').toUpperCase(); if (c && c !== code) { code = c; if (ws) { ws.onclose = null; try { ws.close(); } catch (e) {} up = false; } open(); } },
    pub(t, m) { if (up) { try { ws.send(JSON.stringify({ t, m })); } catch (e) {} } },
    get up() { return up; },
    close() { stop = true; clearInterval(ping); try { ws && ws.close(); } catch (e) {} }
  };
}
// The offline program's room: messages arrive as server-sent events and leave as small POSTs, one at a time so
// they stay in order. While one is on its way, a newer controller update replaces the one still waiting.
function httpRoom(onMsg, onState) {
  const id = Math.random().toString(36).slice(2, 12).padEnd(6, '0'), subs = new Set(), queue = [];
  let es = null, up = false, stop = false, code = '', busy = false;
  const url = () => `room/${code}/${id}`, isPad = m => m.startsWith('{"k":"pad"') && !m.includes('"st":1');
  function open() {
    if (!code || stop) return;
    es = new EventSource(url());
    es.onopen = () => { up = true; onState && onState(true); };
    es.onmessage = e => { try { const o = JSON.parse(e.data); if (subs.has(o.t)) onMsg(o.t, o.m); } catch (er) {} };
    es.onerror = () => { up = false; onState && onState(false); if (es.readyState === 2) { es.close(); setTimeout(open, 1000); } };
  }
  async function pump() {
    if (busy) return; busy = true;
    while (queue.length && !stop) {
      const [t, m] = queue.shift(), ac = new AbortController(), tm = setTimeout(() => ac.abort(), 2000);
      try { await fetch(url(), { method: 'POST', body: JSON.stringify({ t, m }), signal: ac.signal }); } catch (e) {}
      clearTimeout(tm);
    }
    busy = false;
  }
  return {
    sub(t) { subs.add(t); const c = (t.split('/')[2] || '').toUpperCase(); if (c && c !== code) { code = c; if (es) es.close(); up = false; open(); } },
    pub(t, m) {
      if (!up) return;
      const last = queue[queue.length - 1];
      if (last && isPad(m) && isPad(last[1])) last[1] = m; else if (queue.length < 40) queue.push([t, m]);
      pump();
    },
    get up() { return up; }, get fast() { return up; },
    close() { stop = true; if (es) es.close(); }
  };
}
// Keep PeerJS's free TURN servers: they carry the direct link when a home router blocks phone-to-laptop traffic.
const PEER_OPTS = { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:us-0.turn.peerjs.com:3478', 'turn:eu-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], sdpSemantics: 'unified-plan' } };
// Our own direct link: WebRTC set up through our relay, so it works even when PeerJS's signal server can't be reached.
const RTC_CFG = LOCAL ? { iceServers: [] } : (window.TT_PEER_OPTS && window.TT_PEER_OPTS.config) || PEER_OPTS.config;
const gatherDone = (pc, ms) => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
const SIG_PART = 900; // our relay takes small messages, so SDP goes in parts
function sigParts(base, sdp) { const n = Math.ceil(sdp.length / SIG_PART); return Array.from({ length: n }, (_, i) => Object.assign({ n: i, of: n, sdp: sdp.slice(i * SIG_PART, (i + 1) * SIG_PART) }, base)); }
const sigBuf = new Map();
function sigJoin(d) { if (!Number.isInteger(d.n) || !Number.isInteger(d.of) || d.of > 20 || typeof d.sdp !== 'string') return null; const key = (d.id || d.to) + d.r; let b = sigBuf.get(key); if (!b) { b = []; sigBuf.set(key, b); } b[d.n] = d.sdp; if (b.filter(x => x != null).length < d.of) return null; sigBuf.delete(key); return b.join(''); }
const rtcs = new Map();
async function tvRtc(d) {
  const sdp = sigJoin(d); if (!sdp) return;
  const old = rtcs.get(d.id); if (old && old.r === d.r) return; // the same offer arrived twice
  try { if (old) old.close(); } catch (e) {}
  const pc = new RTCPeerConnection(RTC_CFG); pc.r = d.r; rtcs.set(d.id, pc);
  pc.ondatachannel = ev => { const dc = ev.channel, w = { get open() { return dc.readyState === 'open'; }, send(o) { try { dc.send(JSON.stringify(o)); } catch (e) {} } };
    dc.onopen = () => conns.add(w); dc.onclose = () => conns.delete(w); dc.onmessage = m => { try { onPadMsg(JSON.parse(m.data)); } catch (e) {} }; };
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp });
    await pc.setLocalDescription(await pc.createAnswer()); await gatherDone(pc, 2000);
    for (const part of sigParts({ k: 'sig', to: d.id, r: d.r }, pc.localDescription.sdp)) tvSend(part);
  } catch (e) {}
}
const directOpen = () => (R.conn && R.conn.open) || (R.rtc && R.rtc.open);
async function phoneRtc(code) {
  try { R.rtc && R.rtc.close(); } catch (e) {}
  const pc = new RTCPeerConnection(RTC_CFG), dc = pc.createDataChannel('pad', { ordered: false, maxRetransmits: 0 }), r = Math.random().toString(36).slice(2, 7);
  R.rtc = { r, pc, get open() { return dc.readyState === 'open'; }, send(o) { try { dc.send(JSON.stringify(o)); } catch (e) {} }, close() { try { pc.close(); } catch (e) {} } };
  R.rtcT = now();
  dc.onmessage = m => { try { R.onTv && R.onTv(JSON.parse(m.data)); } catch (e) {} };
  try {
    await pc.setLocalDescription(await pc.createOffer()); await gatherDone(pc, 2000);
    for (const part of sigParts({ k: 'sig', id: R.id, r }, pc.localDescription.sdp)) R.mq && R.mq.pub(topic(code, 'pad'), JSON.stringify(part));
  } catch (e) {}
}
const RELAY_GAP = +(location.search.match(/gap=(\d+)/) || [])[1] || 80;
const NO_DIRECT = /relayonly/.test(location.search); // test switch: skip the direct link
const USE_PEER = !!window.Peer && !NO_DIRECT && !LOCAL; // PeerJS meets on an internet server
const topic = (code, k) => `tintread/v1/${code}/${k}`;

// Ways to pair: the Claude page's live room, or (when hosted on its own site) a PeerJS link.
const RX = []; // when each fire press reached this screen, for the delay test
let peer = null, mq = null; const conns = new Set();
function netState() { const ok = (mq && mq.up) || (peer && peer.open); $('pState').textContent = ok ? 'Ready for phones.' : LOCAL ? 'Connecting to the Tin Tread program. Is its window still open?' : 'Connecting to the pairing server…'; }
function tvSend(obj) {
  if (sub) { try { sub.emit('tv', obj); } catch (e) {} }
  if (mq) mq.pub(topic(roomCode, 'tv'), JSON.stringify(obj));
  for (const c of conns) { try { if (c.open) c.send(obj); } catch (e) {} }
}
async function initTV(code) {
  const kept = store.get('tvcode', null);
  roomCode = code || roomCode || (kept && Date.now() - kept.t < 6 * 3600e3 ? kept.code : '') || makeCode();
  store.set('tvcode', { code: roomCode, t: Date.now() });
  $('pCode').textContent = roomCode;
  clearInterval(tvTimer);
  tvTimer = setInterval(() => { const o = { k: 'tv', code: roomCode, s: slots.map(x => x.type === 'phone' && x.phone ? x.phone : ''), ph: G.phase }; if (camWanted()) { loadAimCam(); if (window.AimCam) { const L = camLayout(); o.mk = { c: L.cell, b: L.border, s: L.rects[0].s, r: L.rects.map(q => [Math.round(q.x), Math.round(q.y)]) }; } } tvSend(o); }, 900);
  const r = INSIDE_CLAUDE ? await getRoom() : null;
  if (r) {
    try { sub = await r.join('tintread-' + roomCode); sub.on('pad', onPadMsg); $('pState').textContent = 'Ready for phones.'; return; }
    catch (e) { sub = null; }
  }
  if (mq) mq.close();
  mq = relay((t, m) => { if (t === topic(roomCode, 'pad')) { try { onPadMsg(JSON.parse(m)); } catch (e) {} } },
    () => netState());
  mq.sub(topic(roomCode, 'pad'));
  netState();
  if (!USE_PEER) return;
  try { if (peer) peer.destroy(); } catch (e) {}
  peer = new window.Peer('tintread-tv-' + roomCode.toLowerCase(), window.TT_PEER_OPTS || PEER_OPTS);

  peer.on('open', netState); peer.on('disconnected', netState);
  peer.on('connection', c => {
    conns.add(c);
    c.on('data', d => { if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return; } } onPadMsg(d); });
    c.on('close', () => conns.delete(c)); c.on('error', () => conns.delete(c));
  });
  peer.on('error', e => {
    if (e && e.type === 'unavailable-id') { roomCode = makeCode(); initTV(roomCode); return; }

  });
  peer.on('disconnected', () => { setTimeout(() => { try { if (peer && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 3000); });
}
function onPadMsg(raw) {
  const d = unwrap(raw);
  if (d && d.k === 'sig') { if (typeof d.id === 'string' && d.id.length <= 40 && typeof d.r === 'string' && d.id !== R.id && !document.body.classList.contains('remote')) tvRtc(d); return; }
  if (d && d.k === 'ping' && typeof d.id === 'string' && d.id.length <= 40 && Number.isFinite(d.t)) { tvSend({ k: 'pong', id: d.id, t: d.t }); return; }
  if (!d || typeof d !== 'object' || d.k !== 'pad' || typeof d.id !== 'string' || d.id.length > 40) return;
  let s = d.s === 1 ? 1 : 0;
  // a phone that is still live keeps its slot: a newcomer asking for it goes to the other slot, or waits
  const liveOther = i => { const id = slots[i].type === 'phone' && slots[i].phone; return id && id !== d.id && phones.get(id) && now() - phones.get(id).last < 4000; };
  const mine = slots.findIndex(S => S.type === 'phone' && S.phone === d.id);
  if (mine >= 0 && !d.c) s = mine;
  else if (liveOther(s)) { if (mine >= 0) s = mine; else if (!liveOther(1 - s)) s = 1 - s; else return; }
  let ph = phones.get(d.id);
  if (!ph) { ph = { f: fin(d.f, 0, 1e9, 0), m: fin(d.m, 0, 1e9, 0), p: fin(d.p, 0, 1e9, 0) }; phones.set(d.id, ph); }
  if (d.c && slots[s].phone !== d.id) {
    for (const S of slots) if (S.phone === d.id) { S.phone = null; S.type = S === slots[0] ? (coarse ? 'touch' : 'mouse') : 'off'; }
    slots[s].type = 'phone'; slots[s].phone = d.id;
    ph.f = fin(d.f, 0, 1e9, 0); ph.m = fin(d.m, 0, 1e9, 0); seen[s].f = ph.f; seen[s].m = ph.m;
    ensurePlayerTank(s);
    flash(`A phone is now Player ${s + 1}'s controller.`); sfx('start'); renderLobby(); renderPhoneList();
  }
  ph.x = fin(d.x, 0, 1, ph.x ?? 0.6); ph.y = fin(d.y, 0, 1, ph.y ?? 0.5);
  ph.mx = fin(d.mx, -1, 1, 0); ph.my = fin(d.my, -1, 1, 0);
  const fPrev = ph.f;
  ph.f = fin(d.f, 0, 1e9, ph.f); ph.m = fin(d.m, 0, 1e9, ph.m);
  ph.last = now();
  if (ph.f !== fPrev) { RX.push([d.id, ph.f, Date.now()]); if (RX.length > 200) RX.shift(); }
  // act on a press the moment it arrives, not on the next drawn frame
  if (slots[s].phone === d.id && (G.phase === 'play' || G.phase === 'clear') && !G.paused) {
    const tk = G.tanks.find(t => t.side === 0 && t.slot === s && t.alive);
    if (tk) {
      if (ph.f !== seen[s].f) { seen[s].f = ph.f; const [ax, ay] = phoneAim(ph); tk.ta = Math.atan2(ay - tk.y, ax - tk.x); fire(tk); }
      if (ph.m !== seen[s].m) { seen[s].m = ph.m; layMine(tk); }
    }
  }
  const p = fin(d.p, 0, 1e9, ph.p); if (p !== ph.p) { ph.p = p; togglePause(); }
  ph.gyro = !!d.g; ph.cam = !!d.cm; ph.cl = !!d.cl; ph.lag = fin(d.l, 0, 300, 30) || 30; ph.last = now(); if (ph.cam) loadAimCam();
  if (d.st === 1 && (G.phase === 'title' || G.phase === 'over' || G.phase === 'win')) startGame(+$('levelSel').value || 0);
}
function renderPhoneList() {
  const el = $('pList'); if (!el) return;
  el.innerHTML = slots.map((S, i) => `<li>Player ${i + 1}: ${S.type === 'phone' && S.phone ? (phones.get(S.phone) && now() - phones.get(S.phone).last < 2000 ? 'phone connected' : 'phone paired, not heard from lately') : 'no phone yet'}</li>`).join('');
}
setInterval(() => { if (!$('phones').hidden) renderPhoneList(); }, 1000);
const SITE = 'https://hayjorg.github.io/tintread/';
function openPhonePanel() {
  $('phones').hidden = false;
  if (INSIDE_CLAUDE) { document.body.classList.add('inclaude'); }
  else if (!sub && !peer && !mq) initTV();
  if (LOCAL) lanAddress(); else showAddress();
  renderPhoneList();
}
function showAddress() {
  const q = $('pQR');
  if (PAGE_URL && window.qrcode && q && q.dataset.done !== PAGE_URL) {
    try {
      const qr = window.qrcode(0, 'M'); qr.addData(PAGE_URL); qr.make();
      const n = qr.getModuleCount(), cs = 5, pad = 4 * cs; q.width = q.height = n * cs + pad * 2;
      const c = q.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, q.width, q.height); c.fillStyle = '#111';
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) c.fillRect(pad + k * cs, pad + r * cs, cs, cs);
      q.dataset.done = PAGE_URL; q.hidden = false;
    } catch (e) { q.hidden = true; }
  }
  if (PAGE_URL) { $('pUrl').textContent = PAGE_URL; const a = document.querySelector('.addr'); if (a) a.textContent = PAGE_URL.replace(/^https?:\/\//, '').replace(/#.*/, ''); }
}
// Offline: phones open this computer's own address, which changes with the wifi, so ask while the panel is open.
const lan = () => fetch('lan.json', { cache: 'no-store' }).then(r => r.json());
async function lanAddress() {
  let ip = null, port = 0; try { const l = await lan(); ip = l.ips[0]; port = l.http; } catch (e) {}
  PAGE_URL = ip ? `http://${ip}:${port}/#remote=${roomCode}` : '';
  $('pStep1').textContent = ip ? 'Put each phone on the same wifi or hotspot as this computer. The internet can be off. Then scan the QR code, or type the address below.' : 'Join a wifi network or a phone hotspot on this computer first. It does not need internet.';
  if (ip) showAddress(); else { $('pQR').hidden = true; document.querySelector('.addr').textContent = 'No wifi yet'; }
}
if (LOCAL) setInterval(() => { if (!$('phones').hidden) lanAddress(); }, 3000);

/* ---------- The phone controller screen ---------- */
const R = { id: '', code: '', slot: 0, x: 0.6, y: 0.5, mx: 0, my: 0, f: 0, m: 0, p: 0, st: 0, gyro: false, gotMotion: false, sens: 1, claimed: false, lastTv: 0, timer: null, sub: null, flat: true };
function startRemoteUI(resume) {
  document.body.classList.add('remote');
  // this page is a controller now: stop acting as a big screen (saves battery and keeps messages apart)
  try { if (mq) { mq.close(); mq = null; } clearInterval(tvTimer); if (peer) { peer.destroy(); peer = null; } } catch (e) {}
  $('remote').hidden = false;
  if (!R.id) R.id = 'p' + Math.random().toString(36).slice(2, 10);
  const saved = store.get('remote', null);
  if (saved && Date.now() - saved.t < 30 * 60 * 1000) { $('rCode').value = saved.code || ''; R.slot = saved.slot === 1 ? 1 : 0; R.sens = saved.sens || 1; $('rSens').value = R.sens; }
  // a link from the offline version carries the code; one from this phone's own plain page also carries who it is, so it keeps its tank
  const h = location.hash.match(/^#remote=([A-Z]{4})(?:-([01])-([a-z0-9]{2,20})-(\d+)-(\d+)-(\d+))?$/);
  if (h) { $('rCode').value = h[1]; if (h[3]) { R.slot = +h[2]; R.id = h[3]; R.f = +h[4]; R.m = +h[5]; R.p = +h[6]; history.replaceState(null, '', '#remote=' + h[1]); } }
  markSlot();
  if (h && h[3]) { connectRemote(); return; }
  if (resume === 'reload' && saved && saved.code) connectRemote();
}
function markSlot() { for (const b of document.querySelectorAll('#rSlots button')) b.classList.toggle('on', +b.dataset.s === R.slot); document.documentElement.style.setProperty('--rc', PCOL[R.slot].body); }
document.querySelectorAll('#rSlots button').forEach(b => b.addEventListener('click', () => { R.slot = +b.dataset.s; R.claimed = false; markSlot(); }));
$('rVer').textContent = window.TT_BUILD && window.TT_BUILD !== 'BUILD' ? 'build ' + window.TT_BUILD.slice(-4) : '';
$('rBack').addEventListener('click', () => { document.body.classList.remove('remote'); $('remote').hidden = true; clearInterval(R.timer); });
$('rGo').addEventListener('click', () => { keepAwake(); connectRemote(); });
let wake = null;
async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.body.classList.contains('remote') && R.send) keepAwake(); });
async function connectRemote() {
  if (INSIDE_CLAUDE) { $('rStat').textContent = 'Phone controllers work on the game site. Open hayjorg.github.io/tintread in Chrome on this phone and on the big screen.'; return; }
  const code = ($('rCode').value || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  $('rCode').value = code;
  if (code.length !== 4) { $('rStat').textContent = 'Type the 4-letter code from the TV.'; return; }
  R.code = code; R.claimed = false; R.rtcT = null; try { R.rtc && R.rtc.close(); } catch (e) {} R.rtc = null;
  store.set('remote', { code, slot: R.slot, sens: R.sens, t: Date.now() });
  $('rStat').textContent = 'Connecting…';
  const onTv = raw => {
    let d = unwrap(raw); if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return; } }
    if (d && d.k === 'fx' && d.id === R.id) { buzz(d.e === 'down' ? [120, 60, 220] : [25, 40, 25]); const el = $('rStat'); el.classList.remove('fx'); void el.offsetWidth; el.classList.add('fx'); return; }
    if (d && d.k === 'pong' && d.id === R.id && Number.isFinite(d.t)) { const ms = now() - d.t; R.rtt = R.rtt ? R.rtt * 0.7 + ms * 0.3 : ms; R.lastTv = now(); return; }
    if (d && d.k === 'sig' && d.to === R.id && R.rtc && d.r === R.rtc.r) { const sdp = sigJoin(d); if (sdp && !R.rtc.answered) { R.rtc.answered = true; R.rtc.pc.setRemoteDescription({ type: 'answer', sdp }).catch(() => {}); } return; }
    if (!d || d.k !== 'tv' || d.code !== R.code || !Array.isArray(d.s)) return;
    R.lastTv = now(); R.claimed = d.s[R.slot] === R.id;
    if (d.mk && Array.isArray(d.mk.r) && d.mk.r.length === 4) R.mk = { W, H, cell: +d.mk.c || 15, border: +d.mk.b || 2, rects: d.mk.r.map((q, i) => ({ id: i, x: +q[0], y: +q[1], s: +d.mk.s })) };
    const other = d.s.indexOf(R.id); // the screen moved us to the free slot: follow it
    if (!R.claimed && other >= 0) { R.slot = other; R.claimed = true; markSlot(); store.set('remote', { code: R.code, slot: R.slot, sens: R.sens, t: Date.now() }); }
  };
  R.onTv = onTv;
  const r = INSIDE_CLAUDE ? await getRoom() : null;
  try {
    if (r) {
      if (R.sub && R.sub.leave) try { R.sub.leave(); } catch (e) {}
      R.sub = await r.join('tintread-' + code); R.sub.on('tv', onTv);
      R.send = o => R.sub.emit('pad', o);
    } else {
      if (R.mq) R.mq.close();
      R.mq = relay((t, m) => { if (t === topic(code, 'tv')) { try { onTv(JSON.parse(m)); } catch (e) {} } });
      R.mq.sub(topic(code, 'tv'));
      if (USE_PEER) {
        try { if (R.peer) R.peer.destroy(); } catch (e) {}
        R.peer = new window.Peer(window.TT_PEER_OPTS || PEER_OPTS);
        const link = () => {
          if (!R.peer || R.peer.destroyed) return;
          R.conn = R.peer.connect('tintread-tv-' + code.toLowerCase(), { reliable: false, serialization: 'json' }); R.connT = now();
          R.conn.on('data', onTv);
          R.conn.on('close', () => setTimeout(link, 3000));
        };
        R.link = link; R.peer.on('open', link);
        R.peer.on('error', () => {});
      }
      R.send = o => { if (R.conn && R.conn.open) R.conn.send(o); else if (R.rtc && R.rtc.open) R.rtc.send(o); else if (R.mq) R.mq.pub(topic(code, 'pad'), JSON.stringify(o)); };
    }
    $('rJoin').hidden = true; $('rPad').hidden = false;
    clearInterval(R.timer); R.timer = setInterval(() => sendPad(false), 16);
    listenMotion();
  } catch (e) { $('rStat').textContent = 'Could not connect. Check the internet connection and the code, then try again.'; }
}
function sendPad(force) {
  if (!R.send) return;
  // 60 updates a second on the direct link, 30 through the relay; presses go out at once
  // public relays slow down when flooded, so the relay gets fewer, change-only updates
  const direct = directOpen(), gap = direct ? 15 : (R.mq && R.mq.fast && !/gap=/.test(location.search) ? 30 : RELAY_GAP);
  if (!force && now() - (R.lastAny || 0) < gap) return;
  R.lastAny = now();
  if (now() - (R.lastPing || 0) > (direct ? 2000 : 4000)) { R.lastPing = now(); try { R.send({ k: 'ping', id: R.id, t: R.lastPing }); } catch (e) {} }
  const pk = [R.slot, R.claimed, R.x.toFixed(3), R.y.toFixed(3), R.mx.toFixed(2), R.my.toFixed(2), R.f, R.m, R.p, R.st].join();
  const quiet = !force && pk === R.lastPk && now() - R.lastSend < (direct ? 250 : 1000);
  if (!quiet) { R.lastPk = pk; R.lastSend = now(); }
  if (!quiet) try { R.send({ k: 'pad', id: R.id, s: R.slot, c: R.claimed ? 0 : 1, x: +R.x.toFixed(4), y: +R.y.toFixed(4), mx: +R.mx.toFixed(3), my: +R.my.toFixed(3), f: R.f, m: R.m, p: R.p, st: R.st, g: R.gyro ? 1 : 0, l: R.rtt ? Math.round(R.rtt / 2) : 0, cm: R.cam ? 1 : 0, cl: R.cam && now() - CAM.last < 600 ? 1 : 0 }); } catch (e) {}
  const ok = now() - R.lastTv < 2500;
  if (!R.since) R.since = now();
  const waitLong = !ok && now() - R.since > 6000;
  if (!NO_DIRECT && !directOpen() && R.mq && now() - R.lastTv < 2500 && (R.rtcT == null || now() - R.rtcT > 12000) && window.RTCPeerConnection) phoneRtc(R.code);
  if (R.rtc && R.rtc.pc) R.lastIce2 = R.rtc.pc.iceConnectionState;
  // why are we on the relay? keep the direct link's last state, show it on the top line, and retry the link when it stalls
  const pc = R.conn && R.conn.peerConnection;
  if (pc) R.lastIce = pc.iceConnectionState; else if (!(R.peer && R.peer.open)) R.lastIce = R.peer && R.peer.destroyed ? 'closed' : 'no signal server';
  const ice = (R.lastIce2 && R.lastIce2 !== 'new' ? R.lastIce2 : R.lastIce) || 'starting', direct2 = directOpen();
  const lag = R.rtt ? ` · ${Math.round(R.rtt / 2)} ms ${direct2 ? 'direct' : LOCAL ? 'wifi' : (R.mq && R.mq.fast ? 'fast relay' : 'relay') + ' (direct link: ' + ice + ')'}` : '';
  if (R.conn && !R.conn.open && now() - (R.connT || 0) > 9000 && R.peer && !R.peer.destroyed) { try { R.conn.close(); } catch (e) {} R.conn = null; if (R.peer.open && R.link) R.link(); R.connT = now(); }
  $('rHint').hidden = false;
  if (R.rtt && !directOpen() && !R.gyro && !LOCAL) $('rHint').textContent = R.mq && R.mq.fast ? 'On the fast relay. Same wifi as the big screen, with any VPN off, can be quicker still.' : `On the backup relay (direct link: ${ice}). If a VPN is on, on this phone or the big screen, turn it off and reload; it blocks the quick direct link.`;
  $('rStat').textContent = ok ? (R.claimed ? `Player ${R.slot + 1} · connected to code ${R.code}${lag}` : 'Connected, joining…') : waitLong && LOCAL ? `Can't find code ${R.code}. Check that Tin Tread is still open on the computer and this phone is on the same wifi.` : waitLong ? `Can't find code ${R.code}. Open ${INSIDE_CLAUDE ? 'hayjorg.github.io/tintread' : 'this same site'} on the big screen and check the code there.` : `Looking for the big screen with code ${R.code}…`;
  if (ok) R.since = now();
  $('rStat').classList.toggle('good', ok && R.claimed);
  const dot = $('rDot'); dot.style.left = (R.x * 100) + '%'; dot.style.top = (R.y * 100) + '%';
  R.st = 0;
}
// aim pad works like a laptop trackpad
let padPt = null;
$('aimPad').addEventListener('pointerdown', e => { padPt = [e.clientX, e.clientY, e.pointerId]; try { $('aimPad').setPointerCapture(e.pointerId); } catch (er) {} });
$('aimPad').addEventListener('pointermove', e => {
  if (!padPt || padPt[2] !== e.pointerId) return;
  const box = $('aimPad').getBoundingClientRect();
  const dx = e.clientX - padPt[0], dy = e.clientY - padPt[1], sp = Math.hypot(dx, dy), k = 0.9 + Math.min(1.6, sp / 14);
  R.x = clamp(R.x + dx / box.width * k * R.sens, 0, 1); R.y = clamp(R.y + dy / box.height * k * R.sens, 0, 1);
  padPt[0] = e.clientX; padPt[1] = e.clientY;
});
const padUp = () => { padPt = null; };
$('aimPad').addEventListener('pointerup', padUp); $('aimPad').addEventListener('pointercancel', padUp);
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const PRESS = [];
$('rFire').addEventListener('pointerdown', e => { e.preventDefault(); R.f++; PRESS.push([R.f, Date.now()]); if (PRESS.length > 200) PRESS.shift(); R.st = 1; buzz(18); flashBtn('rFire'); sendPad(true); });
$('rMine').addEventListener('pointerdown', e => { e.preventDefault(); R.m++; buzz(30); flashBtn('rMine'); sendPad(true); });
function flashBtn(id) { const el = $(id); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
$('rPauseB').addEventListener('click', () => { R.p++; sendPad(true); });
$('rCenter').addEventListener('click', () => { pointCenter(); R.x = 0.5; R.y = 0.5; buzz(10); });
$('rSens').addEventListener('input', e => { R.sens = +e.target.value; const s = store.get('remote', {}); s.sens = R.sens; store.set('remote', s); });
// drive stick
let stickPt = null;
const stick = $('rStick'), knob = $('rKnob');
stick.addEventListener('pointerdown', e => { e.preventDefault(); const b = stick.getBoundingClientRect(); stickPt = [b.left + b.width / 2, b.top + b.height / 2, e.pointerId, b.width / 2 - 20]; try { stick.setPointerCapture(e.pointerId); } catch (er) {} moveStick(e); });
stick.addEventListener('pointermove', e => { if (stickPt && stickPt[2] === e.pointerId) moveStick(e); });
function moveStick(e) {
  let dx = e.clientX - stickPt[0], dy = e.clientY - stickPt[1]; const d = Math.hypot(dx, dy), m = stickPt[3];
  if (d > m) { dx = dx / d * m; dy = dy / d * m; }
  R.mx = dx / m; R.my = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`;
}
const stickUp = () => { stickPt = null; R.mx = R.my = 0; knob.style.transform = ''; };
stick.addEventListener('pointerup', stickUp); stick.addEventListener('pointercancel', stickUp);
// gyro pointing
// Point like a TV remote: the crosshair goes where the phone points. We read the phone's orientation
// (a quaternion from the orientation sensor, or deviceorientation angles), take the direction its top edge
// points (or its back, when held upright like a camera), and turn that direction into left-right and up-down
// angles. Center saves the direction of the middle of the screen. Nothing is added up over time, so no drift or roll.
// A phone senses which way it points, not where it sits in the air, so pointing direction is what we use.
const DEG = Math.PI / 180;
function matFromQuat(q) { const [x, y, z, w] = q; return [
  1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
  2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
  2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; }
function matFromEuler(a, b, g) { // W3C deviceorientation: R = Rz(alpha) * Rx(beta) * Ry(gamma), device to earth
  const ca = Math.cos(a * DEG), sa = Math.sin(a * DEG), cb = Math.cos(b * DEG), sb = Math.sin(b * DEG), cg = Math.cos(g * DEG), sg = Math.sin(g * DEG);
  return [ca * cg - sa * sb * sg, -sa * cb, ca * sg + sa * sb * cg,
          sa * cg + ca * sb * sg, ca * cb, sa * sg - ca * sb * cg,
          -cb * sg, sb, cb * cg]; }
const AXES = { top: [0, 1, 0], back: [0, 0, -1] };
const mul = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
function aimAngles(M, axis) { const v = mul(M, AXES[axis]); return [Math.atan2(v[0], v[1]) / DEG, Math.asin(clamp(v[2], -1, 1)) / DEG]; } // heading (right +), pitch (up +)
const wrap180 = d => ((d + 540) % 360) - 180;
const P = { M: null, axis: 'top', h0: 0, p0: 0, centered: false, fovX: 22, fovY: 14 };
function pickAxis(M) { if (R.cam) return 'back'; const t = Math.abs(mul(M, AXES.top)[2]), b = Math.abs(mul(M, AXES.back)[2]); return t <= b ? 'top' : 'back'; } // the flatter one points at the screen
function pointCenter() { if (!P.M) return; P.axis = pickAxis(P.M); [P.h0, P.p0] = aimAngles(P.M, P.axis); P.centered = true; }
function pointAt(M) {
  P.M = M; R.gotMotion = true;
  if (!R.gyro) return;
  if (!P.centered) pointCenter();
  const [h, pt] = aimAngles(M, P.axis), k = R.sens || 1;
  const dx = wrap180(h - P.h0) * (R.flipX ? -1 : 1), dy = (pt - P.p0) * (R.flipY ? -1 : 1);
  const rx = 0.5 + dx / (2 * P.fovX / k), ry = 0.5 - dy / (2 * P.fovY / k);
  CAM.hist.push([now(), rx, ry]); if (CAM.hist.length > 40) CAM.hist.shift();
  if (R.cam) { CAM.ox += (CAM.tx - CAM.ox) * 0.25; CAM.oy += (CAM.ty - CAM.oy) * 0.25; }
  R.x = clamp(rx + (R.cam ? CAM.ox : 0), 0, 1);
  R.y = clamp(ry + (R.cam ? CAM.oy : 0), 0, 1);
  if (now() - (R.lastAny || 0) > 15) sendPad(false);
}
// Camera aim (beta): the phone camera finds four marks around the big screen and gets an exact fix 10-30 times
// a second. Orientation fills the gaps at 60 a second, so the aim stays instant; each fix just corrects the offset.
const CAM = { on: null, ox: 0, oy: 0, tx: 0, ty: 0, hist: [], fixes: 0, last: 0, ms: 0, marks: 0 };
function rawAt(t) { let best = null; for (const e of CAM.hist) if (!best || Math.abs(e[0] - t) < Math.abs(best[0] - t)) best = e; return best; }
function onCamFix(f) {
  CAM.ms = CAM.ms ? CAM.ms * 0.8 + f.ms * 0.2 : f.ms; CAM.marks = f.marks;
  if (f.x == null) return;
  const fresh = now() - CAM.last > 600; CAM.fixes++; CAM.last = now();
  if (fresh) buzz([12, 30, 12]); // locked on
  const raw = rawAt(now() - (f.age || f.ms) - 33); // the picture was taken a little before we finished reading it
  if (!raw || now() - raw[0] > 300) { R.x = clamp(f.x, 0, 1); R.y = clamp(f.y, 0, 1); sendPad(false); return; } // no orientation data: use the fix as is
  const tx = f.x - raw[1], ty = f.y - raw[2];
  if (fresh) { CAM.ox = CAM.tx = tx; CAM.oy = CAM.ty = ty; } else { CAM.tx += (tx - CAM.tx) * 0.6; CAM.ty += (ty - CAM.ty) * 0.6; }
}
async function setCam(on) {
  if (on && needsSecure()) return;
  if (!on) { R.cam = false; try { CAM.on && CAM.on.stop(); } catch (e) {} CAM.on = null; markCam(); return; }
  $('rCam').textContent = 'Camera aim: starting…';
  try {
    await loadAimCam();
    if (!R.gyro) $('rGyro').click();
    P.axis = 'back'; P.centered = true; if (P.M) [P.h0, P.p0] = aimAngles(P.M, 'back');
    CAM.ox = CAM.oy = CAM.tx = CAM.ty = 0;
    CAM.on = await AimCam.start(onCamFix, { layout: () => R.mk, v: TT_V });
    R.cam = true;
  } catch (e) { R.cam = false; $('rHint').textContent = 'The camera did not start. Allow camera access for this page, or keep using pointing.'; }
  markCam();
}
function markCam() { const b = $('rCam'); if (!b) return; b.textContent = R.cam ? 'Camera aim: on' : 'Camera aim (beta)'; b.classList.toggle('on', !!R.cam); }
setInterval(() => { if (R.cam) $('rHint').textContent = !R.mk ? 'Camera aim: waiting for the big screen to show its four marks…' : now() - CAM.last < 600 ? `Camera aim: locked on (${CAM.marks} of 4 marks, ${Math.round(CAM.ms)} ms per picture)` : 'Camera aim: hold the phone upright, back toward the screen, so the camera sees the corner marks. Aim keeps working meanwhile.'; }, 500);
function onOrient(e) { if ((R.sensorT && now() - R.sensorT < 300) || e.alpha == null) return; pointAt(matFromEuler(e.alpha, e.beta, e.gamma)); }
function onMotion() {} // kept for older tests; pointing now uses orientation
function startSensor() {
  if (R.sensor || !('RelativeOrientationSensor' in window)) return;
  try {
    const sn = new RelativeOrientationSensor({ frequency: 60, referenceFrame: 'device' });
    sn.addEventListener('reading', () => { if (sn.quaternion) { R.sensorT = now(); pointAt(matFromQuat(sn.quaternion)); } });
    sn.addEventListener('error', () => { R.sensor = null; });
    sn.start(); R.sensor = sn;
  } catch (e) { R.sensor = null; }
}
{ const fl = store.get('aimflip', {}); R.flipX = !!fl.x; R.flipY = !!fl.y; }
function markFlip() { $('rFlipX').classList.toggle('on', R.flipX); $('rFlipY').classList.toggle('on', R.flipY); store.set('aimflip', { x: R.flipX, y: R.flipY }); }
$('rCam').addEventListener('click', () => setCam(!R.cam));
// settings sheet
const openMenu = on => { $('rMenu').hidden = !on; $('rMenuB').setAttribute('aria-expanded', on ? 'true' : 'false'); };
$('rMenuB').addEventListener('click', () => openMenu($('rMenu').hidden));
$('rMenuClose').addEventListener('click', () => openMenu(false));
$('rCenter').addEventListener('pointerdown', e => e.stopPropagation());
$('rPauseB').addEventListener('click', () => openMenu(false));
$('rFlipX').addEventListener('click', () => { R.flipX = !R.flipX; markFlip(); });
$('rFlipY').addEventListener('click', () => { R.flipY = !R.flipY; markFlip(); });
markFlip();
// Offline, the phone first opens a plain http page, where browsers hold back motion and camera. Offer the https one.
function needsSecure() {
  if (!LOCAL || window.isSecureContext) return false;
  openMenu(false); $('rSecure').hidden = false;
  lan().then(l => { $('rSecureGo').href = `https://${location.hostname}:${l.https}/#remote=${R.code}`; }).catch(() => {});
  return true;
}
$('rSecureGo').addEventListener('click', e => { const a = e.currentTarget; if (!a.href) { e.preventDefault(); return; } a.href = a.href.replace(/#.*/, '') + `#remote=${R.code}-${R.slot}-${R.id}-${R.f}-${R.m}-${R.p}`; });
$('rSecureNo').addEventListener('click', () => { $('rSecure').hidden = true; });
let motionOn = false;
function listenMotion() { if (motionOn) return; motionOn = true; addEventListener('deviceorientation', onOrient); startSensor(); }
$('rGyro').addEventListener('click', async () => {
  if (R.gyro) { R.gyro = false; $('rGyro').textContent = 'Point with phone: off'; $('rGyro').classList.remove('on'); return; }
  if (needsSecure()) return;
  listenMotion();
  try {
    const perm = INSIDE_CLAUDE ? await window.claude.use('permissions') : null;
    if (perm && perm.state) {
      const st = await perm.state('motion');
      if (st === 'unavailable') { $('rHint').textContent = 'Pointing with the phone is not available in this app. Open the page in Chrome or Safari, or drag on the aim pad.'; return; }
      if (st !== 'granted' && perm.request) { const s = store.get('remote', {}); s.t = Date.now(); s.gyro = true; store.set('remote', s); await perm.request(['motion']); }
    }
  } catch (e) {}
  try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch (e) {}
  R.gyro = true; R.x = 0.5; R.y = 0.5; P.centered = false;
  $('rGyro').textContent = 'Point with phone: on'; $('rGyro').classList.add('on');
  $('rHint').textContent = 'Point the top of the phone at the middle of the screen and tap Center. Then the crosshair goes wherever you point. Speed sets how far you have to turn.';
  setTimeout(() => { if (!R.gotMotion) { R.gyro = false; $('rGyro').textContent = 'Point with phone: off'; $('rGyro').classList.remove('on'); $('rHint').textContent = 'This browser is not sending motion data, so pointing is off. Drag on the aim pad instead.'; } }, 1500);
});

/* ---------- Loop and boot ---------- */
let lastT = now();
function frame() {
  const t = now(), dt = Math.min(0.033, (t - lastT) / 1000); lastT = t;
  if (!document.body.classList.contains('remote')) { update(dt); draw(); }
  requestAnimationFrame(frame);
}
const ro = new ResizeObserver(resize); ro.observe($('stage'));
function boot(data) {
  data = data || {};
  loadLevel(0); resize(); renderLobby(); renderOverlays();
  if (data.code) roomCode = data.code;
  if (data.phase === 'play' && Number.isInteger(data.level) && LEVELS[data.level]) { G.lives = data.lives || 4; G.startTime = now(); loadLevel(data.level); setPhase('intro'); }
  const saved = store.get('remote', null);
  const reload = saved && saved.gyro && Date.now() - saved.t < 3 * 60 * 1000;
  if (/^#remote\b/.test(location.hash) || reload) { if (saved) { saved.gyro = false; store.set('remote', saved); } startRemoteUI(reload ? 'reload' : false); }
  if (!INSIDE_CLAUDE && (window.Peer || LOCAL) && !document.body.classList.contains('remote')) initTV(roomCode);
  requestAnimationFrame(frame);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ code: roomCode, level: G.level, lives: G.lives, phase: G.phase === 'title' || G.phase === 'over' || G.phase === 'win' ? 'title' : 'play' }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);

// test hooks
window.__tt = { rtcs, phoneAim, oneEuro, VIEW, R, P, CAM, onCamFix, camWanted, camLayout, loadAimCam, oneFile, pointAt, pointCenter, matFromEuler, matFromQuat, onOrient, RX, PRESS, net: () => ({ mq: !!(mq && mq.up), rmq: !!(R.mq && R.mq.up), fast: !!(R.mq && R.mq.fast), peerOpen: !!(peer && peer.open), peerId: peer && peer.id, conns: conns.size, connOpen: [...conns].map(c => c.open), rPeer: !!(R.peer && R.peer.open), rConn: !!(R.conn && R.conn.open), rIce: R.conn && R.conn.peerConnection ? R.conn.peerConnection.iceConnectionState : null, lastTv: R.lastTv }), G, LEVELS, TYPES, slots, mouse, keys, loadLevel, update, startGame, fire, trace, aimPlan, explode, layMine, readInput, phones, onPadMsg, makeTank, bfs, W, H, C };
}
