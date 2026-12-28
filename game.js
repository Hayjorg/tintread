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

/* ---------- Levels: 22x16 ----------
   # wall, x crate, o pit, P/Q players, a-h, k, m and t enemies (see LETTER), i ice, < > ^ v conveyor belts,
   | door that starts open, : door that starts closed, S spot where reinforcements arrive.
   Kitchen theme: crates turn into cake and ice into butter in every level. Its own levels also use: = waffle wall, K cake (shells eat it), J jelly (free bounce), ~ frosting (slow), N banana peel (slip), V veggies (wall), H and Y hobs that take turns lighting
   (each hob is a 2x2 square of the same letter).
   Optional: tip (shown in the intro), dark (lights out), hp (boss hits),
   waves (reinforcements: sent when `at` or fewer enemies are left, or when the boss is down to `hp` hits). */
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
'......................'] },

 /* World 3, Ice rink */
 { name: 'Thin ice', tip: 'New: ice. Tanks keep sliding on it', map: [
'......................',
'......................',
'.....iiiiiiiiiiii.....',
'.....iiiiiiiiiiii..b..',
'.....ii##iiii##ii.....',
'.....ii#iiiiii#ii.....',
'.....iiiiiiiiiiii.....',
'.P...iiiiiiiiiiii.a...',
'.Q...iiiiiiiiiiii.....',
'.....iiiiiiiiiiii.....',
'.....ii#iiiiii#ii.....',
'.....ii##iiii##ii.....',
'.....iiiiiiiiiiii..b..',
'.....iiiiiiiiiiii.....',
'......................',
'......................'] },
 { name: 'Snowball fight', tip: 'New: Lobbers throw over walls. Leave the red circle', map: [
'......................',
'..g....x....x....g....',
'.###...x....x...###...',
'.......x....x.........',
'..iiiiiiiiiiiiiiiiii..',
'..iiiiiiiiiiiiiiiiii..',
'....##..iiiiii..##....',
'....#...iibiii...#....',
'........iiiiii........',
'..x...iiiiiiiiii...x..',
'..x...iiiiiiiiii...x..',
'......##......##......',
'......................',
'......................',
'.........P..Q.........',
'......................'] },
 { name: 'Snowed in', map: [
'......................',
'.P..x..xxxxxxxx..x..Q.',
'....x............x....',
'....xxx...##...xxx....',
'..........##..........',
'.xxx..iiiiiiiiii..xxx.',
'......iiiiiiiiii......',
'..##..iiiieiiiii..##..',
'..##..iiiiieiiii..##..',
'......iiiiiiiiii......',
'.xxx..iiiiiiiiii..xxx.',
'..........##..........',
'....xxx...##...xxx....',
'....x............x....',
'....x..xxxxxxxx..x....',
'...b..............b...'] },
 { name: 'Frozen pond', map: [
'......................',
'......................',
'....iiiiiiiiiiiiii....',
'...iiiiiiiiiiiiiiii...',
'...iiiooooooooiiii.c..',
'...iiiooooooooiiii....',
'...iiioo....ooiiii....',
'.P.iiioo.g..ooiiii.d..',
'.Q.iiioo....ooiiii....',
'...iiiooooooooiiii....',
'...iiiooooooooiiii.b..',
'...iiiiiiiiiiiiiiii...',
'....iiiiiiiiiiiiii....',
'......................',
'......................',
'......................'] },
 { name: 'Penguin parade', tip: 'New: reinforcements. Watch the marked spots', waves: [{ at: 1, k: 'bb' }, { at: 1, k: 'be' }, { at: 1, k: 'dd' }], map: [
'......................',
'.S..................S.',
'....ii..iiiiii..ii....',
'....ii##iiiiii##ii....',
'....ii#iiiiiiii#ii....',
'....iiiiiiiiiiiiii....',
'....iiiiii##iiiiii....',
'..b.iiiii.P..iiiii.b..',
'....iiiii..Q.iiiii....',
'....iiiiii##iiiiii....',
'....iiiiiiiiiiiiii....',
'....ii#iiiiiiii#ii....',
'....ii##iiiiii##ii....',
'....ii..iiiiii..ii....',
'.S..................S.',
'......................'] },
 { name: 'Cold front', tip: 'Two Wardens on the ice', map: [
'......................',
'......................',
'...##..iiiiiiii..##...',
'...#...iiiiiiii...#...',
'......iii####iii......',
'......iiiiiiiiii...f..',
'...iiiiiiiiiiiiiii....',
'.P.iii..oo..oo..ii....',
'.Q.iii..oo..oo..ii..c.',
'...iiiiiiiiiiiiiii....',
'......iiiiiiiiii...f..',
'......iii####iii......',
'...#...iiiiiiii...#...',
'...##..iiiiiiii..##...',
'......................',
'......................'] },

 /* World 4, Toy factory */
 { name: 'Conveyor belt', tip: 'New: belts carry tanks and mines along', map: [
'......................',
'......................',
'..>>>>>>>>>>>>>>>>v...',
'..^...............v...',
'..^...##.....##...v...',
'..^...#.......#...v...',
'..^...............v...',
'.P^.......c.......v.b.',
'.Q^...............v...',
'..^...............v.b.',
'..^...#.......#...v...',
'..^...##.....##...v...',
'..^...............v...',
'..^<<<<<<<<<<<<<<<<...',
'......................',
'......................'] },
 { name: 'Swing shift', tip: 'New: doors that open and close on a timer', map: [
'..........#...........',
'..........#.......b...',
'..........#...........',
'..........|...........',
'..........|...........',
'####::#####....####::.',
'..........#...........',
'.P........#.....a.....',
'.Q........#...........',
'..........#.......d...',
'####::#####....####::.',
'..........|...........',
'..........|...........',
'..........#...........',
'..........#.......b...',
'..........#...........'] },
 { name: 'Bulwark bay', tip: 'New: Bulwarks block shells in front. Hit the side or back', map: [
'......................',
'......................',
'....##..........##....',
'....#............#....',
'..........xx..........',
'......#........#...h..',
'......#........#......',
'.P........oo..........',
'.Q........oo......b...',
'......#........#......',
'......#........#...h..',
'..........xx..........',
'....#............#....',
'....##..........##....',
'......................',
'......................'] },
 { name: 'Sorting line', map: [
'......................',
'...b...c..e.......d...',
'......................',
'.>>>>>>>>>>>>>>>>>>>>.',
'......................',
'..xx..##..xx..##..xx..',
'......................',
'.<<<<<<<<<<<<<<<<<<<<.',
'......................',
'..##..xx..##..xx..##..',
'......................',
'.>>>>>>>>>>>>>>>>>>>>.',
'......................',
'......................',
'....P............Q....',
'......................'] },
 { name: 'Double doors', map: [
'......................',
'......................',
'......#####||#####....',
'......#..........#....',
'......#..g....h..#....',
'......#..........#....',
'......:...####...:....',
'.P....:...####...:..d.',
'.Q....:...####...:....',
'......:...####...:....',
'......#..........#....',
'......#..h....g..#....',
'......#..........#....',
'......#####||#####....',
'......................',
'......................'] },
 { name: 'The Overseer', tip: 'Boss: takes 6 hits and calls for help', hp: 6, waves: [{ hp: 3, k: 'bb' }], map: [
'......................',
'.S..................S.',
'....##..........##....',
'....#............#....',
'.......>>>>>>>v.......',
'.......^......v.......',
'.......^.oooo.v.......',
'.P.....^.oooo.v..k....',
'.Q.....^......v.......',
'.......^<<<<<<<.......',
'......................',
'....#............#....',
'....##..........##....',
'......................',
'.S..................S.',
'......................'] },

 /* World 5, Lights out */
 { name: 'Power cut', tip: 'New: lights out. You only see what is lit', dark: true, map: [
'......................',
'......................',
'....##....xx....##....',
'..................b...',
'........##............',
'........##......##....',
'......................',
'.P...............a....',
'.Q....................',
'........##............',
'........##......##....',
'..................b...',
'....##....xx....##....',
'......................',
'......................',
'......................'] },
 { name: 'Flashlight tag', dark: true, map: [
'......................',
'.P..#............#.b..',
'....#....####....#....',
'....#............#....',
'......................',
'.######........######.',
'..........c...........',
'...#....##..##....#...',
'...#....##..##....#...',
'...........c..........',
'.######........######.',
'......................',
'....#............#....',
'....#....####....#....',
'....#..b.........#..Q.',
'......................'] },
 { name: 'Night mail', dark: true, map: [
'......................',
'...........#....d.....',
'...........#..........',
'...xxx.....|.....xxx..',
'...........|..........',
'...####.########.####.',
'......................',
'.P....................',
'.Q..............h.....',
'......................',
'...####.########.####.',
'...........:..........',
'...xxx.....:.....xxx..',
'...........#..........',
'...........#....d.....',
'......................'] },
 { name: 'Night shift', dark: true, map: [
'......................',
'...g..............g...',
'..####..........####..',
'........b....b........',
'v..>>>>>>>..<<<<<<<..v',
'v....................v',
'v....xx...##...xx....v',
'v.........##.........v',
'v..........e.........v',
'v....xx...##...xx....v',
'v.........##.........v',
'v..<<<<<<<..>>>>>>>..v',
'......................',
'......................',
'......P.......Q.......',
'......................'] },
 { name: 'Last stand', tip: 'Hold the fort: four waves are coming', dark: true, waves: [{ at: 1, k: 'bbe' }, { at: 1, k: 'bdd' }, { at: 1, k: 'hbc' }, { at: 1, k: 'dec' }], map: [
'S..........S.........S',
'...b..............b...',
'...##............##...',
'...#..............#...',
'........xxxxxx........',
'........x....x........',
'.....o..........o.....',
'S.......x.P..x.......S',
'........x..Q.x........',
'.....o..........o.....',
'........x....x........',
'........xxxxxx........',
'...#..............#...',
'...##............##...',
'......................',
'S..........S.........S'] },
 { name: "Overseer's office", tip: 'Boss: 9 hits, and it calls everyone', dark: true, hp: 9, waves: [{ hp: 7, k: 'bb' }, { hp: 4, k: 'dc' }, { hp: 2, k: 'f' }], map: [
'......................',
'.S..................S.',
'...###..........###...',
'...#..............#...',
'......................',
'......##||||||##......',
'......#........#......',
'.P....:...k....:......',
'.Q....:........:......',
'......#........#......',
'......##||||||##......',
'......................',
'...#..............#...',
'...###..........###...',
'.S..................S.',
'......................'] },

 /* Extra world, only in the Kitchen theme */
 { name: 'Snack time', tip: 'New: cake. Shells eat through it in two bites', map: [
'......................',
'......................',
'....##....KK....##....',
'....#.....KK.....#....',
'..........KK..........',
'..........KK......b...',
'......VV..KK..VV......',
'.P........KK..........',
'.Q........KK.....a....',
'......VV..KK..VV......',
'..........KK......b...',
'..........KK..........',
'....#.....KK.....#....',
'....##....KK....##....',
'......................',
'......................'] },
 { name: 'Jelly mould', tip: 'New: jelly. Shells bounce off it for free', map: [
'......................',
'....JJJJ......JJJJ....',
'......................',
'..................b...',
'...JJ....####....JJ...',
'...J.....#..#.....J...',
'..............c.......',
'.P......J.VV.J........',
'.Q......J.VV.J.....a..',
'..............c.......',
'...J.....#..#.....J...',
'...JJ....####....JJ...',
'..................b...',
'......................',
'....JJJJ......JJJJ....',
'......................'] },
 { name: 'Breakfast rush', tip: 'New: sticky frosting, slippery peels and Toasters', map: [
'......................',
'......................',
'....===...~~...===....',
'....=....~~~~....=....',
'.........~~~~.....t...',
'...N....~~~~~~........',
'......V.~~==~~.V......',
'.P......~~==~~....b...',
'.Q......~~==~~....b...',
'......V.~~==~~.V......',
'...N....~~~~~~........',
'.........~~~~.....t...',
'....=....~~~~....=....',
'....===...~~...===....',
'..............N.......',
'......................'] },
 { name: 'Hot hobs', tip: 'New: hobs. Get off before they light', map: [
'......................',
'......................',
'...##...HH..YY...##...',
'...#....HH..YY...#.e..',
'......................',
'......VV......VV......',
'..........HH..........',
'.P..YY....HH....YY.d..',
'.Q..YY....KK....YY....',
'..........HH.......t..',
'......VV..HH..VV......',
'......................',
'...#....YY..HH...#.b..',
'...##...YY..HH...##...',
'......................',
'......................'] },
 { name: 'Food fight', tip: 'Everyone is hungry: three waves are coming', waves: [{ at: 2, k: 'bbt' }, { at: 1, k: 'dc' }, { at: 1, k: 'the' }], map: [
'S....................S',
'....g............g....',
'..KKKK....JJ....KKKK..',
'..........JJ..........',
'....N............N....',
'.....VV..~~~~..VV.....',
'.....V..~~~~~~..V.....',
'........~~P~~~........',
'........~~~Q~~........',
'.....V..~~~~~~..V.....',
'.....VV..~~~~..VV.....',
'....N............N....',
'..........JJ..........',
'..KKKK....JJ....KKKK..',
'...b..............b...',
'S....................S'] },
 { name: 'The Head Chef', tip: 'Boss: 7 hits. A lit hob burns the Chef too', hp: 7, waves: [{ hp: 5, k: 'bb' }, { hp: 3, k: 'td' }], map: [
'......................',
'.S..................S.',
'....==..JJ..JJ..==....',
'....=............=....',
'......................',
'.......HH....YY.......',
'...V...HH....YY...V...',
'.P........KK..........',
'.Q........KK....m.....',
'...V...YY....HH...V...',
'.......YY....HH.......',
'......................',
'....=............=....',
'....==..JJ..JJ..==....',
'.S.........N........S.',
'......................'] }
];
// Worlds: six levels each, with their own look and key for the music.
const WORLDS = [
  { name: 'Sandbox', key: 0, bg: '#21160e', rim: ['#7a3a22', '#9b4b2d'], floor: ['#e8cb93', '#e2c287'], speck: ['rgba(150,105,50,.12)', 'rgba(255,245,215,.25)'], mark: '110,75,35', shadow: 'rgba(80,45,15,.28)',
    wall: 'brick', w: ['#c8633f', '#8b3d24', '#a84f30', 'rgba(255,220,190,.18)'], pit: ['#b38c58', '#4a3320', '#1b120b'] },
  { name: 'Back garden', key: 3, bg: '#131a10', rim: ['#4b3a22', '#6b5330'], floor: ['#a9c98a', '#a0c180'], speck: ['rgba(60,100,40,.16)', 'rgba(240,255,200,.22)'], mark: '70,85,35', shadow: 'rgba(30,55,20,.3)',
    wall: 'hedge', w: ['#3f7d46', '#24512c', '#5a9a5a', 'rgba(230,255,200,.16)'], pit: ['#8a7a4c', '#3a3320', '#15120b'] },
  { name: 'Ice rink', key: 5, bg: '#0f1a26', rim: ['#234a6b', '#3a6c93'], floor: ['#e9eff3', '#dfe8ee'], speck: ['rgba(90,130,160,.12)', 'rgba(255,255,255,.6)'], mark: '95,125,150', shadow: 'rgba(40,70,100,.24)',
    wall: 'block', w: ['#4f86ad', '#2d5676', '#76a8ca', 'rgba(255,255,255,.35)'], pit: ['#a9c4d6', '#2a4a63', '#0d1a26'] },
  { name: 'Toy factory', key: -2, bg: '#17171b', rim: ['#3a3d45', '#565b66'], floor: ['#c3c2bb', '#b9b8b0'], speck: ['rgba(70,70,75,.14)', 'rgba(255,255,255,.25)'], mark: '70,68,65', shadow: 'rgba(30,30,35,.3)',
    wall: 'plate', w: ['#d9a62e', '#8f6714', '#b8871c', 'rgba(255,250,210,.3)'], pit: ['#8d8c86', '#33333a', '#101014'] },
  { name: 'Lights out', key: -4, bg: '#0c0a14', rim: ['#2c2440', '#43375f'], floor: ['#b9a7c9', '#b09dc1'], speck: ['rgba(70,45,100,.14)', 'rgba(255,240,255,.2)'], mark: '75,55,95', shadow: 'rgba(35,20,55,.32)',
    wall: 'brick', w: ['#7a5a9e', '#47315f', '#634784', 'rgba(255,230,255,.18)'], pit: ['#8d7aa0', '#2f2340', '#0f0a16'] }
];
// The Kitchen theme: the same worlds made of food, plus its own six levels at the end.
const CHOC = ['#74452a', '#45240f', '#5a3319', 'rgba(255,225,195,.22)'], SINK = ['#c3ccd0', '#6b777d', '#22292d'];
const KITCHEN = [
  { name: 'Kitchen floor', key: 0, bg: '#1d1512', rim: ['#6e4526', '#a9713f'], floor: ['#f4eedd', '#cfe2d6'], speck: ['rgba(120,100,70,.10)', 'rgba(255,255,255,.5)'], mark: '105,95,75', shadow: 'rgba(70,50,35,.26)', wall: 'choc', w: CHOC, pit: SINK },
  { name: 'Veggie patch', key: 3, bg: '#17140d', rim: ['#5d3b20', '#8f5f34'], floor: ['#ecd2a4', '#e3c591'], speck: ['rgba(130,85,35,.16)', 'rgba(255,245,220,.35)'], mark: '115,80,40', shadow: 'rgba(85,55,20,.28)', wall: 'veg', w: ['#5fa845', '#3f7a22', '#7cc04b', 'rgba(0,0,0,0)'], pit: SINK },
  { name: 'Butter dish', key: 5, bg: '#101a24', rim: ['#2c5876', '#4c86a8'], floor: ['#eef3f6', '#c6dcea'], speck: ['rgba(80,120,150,.10)', 'rgba(255,255,255,.6)'], mark: '95,120,140', shadow: 'rgba(40,70,100,.24)', wall: 'waffle', w: ['#dc9d3a', '#a8661c', '#b97722', 'rgba(0,0,0,0)'], pit: SINK },
  { name: 'Sushi belt', key: -2, bg: '#1c1213', rim: ['#7d2322', '#b23a33'], floor: ['#f1e8dc', '#e9cfc4'], speck: ['rgba(120,80,60,.10)', 'rgba(255,255,255,.4)'], mark: '110,80,70', shadow: 'rgba(70,40,35,.28)', wall: 'choc', w: CHOC, pit: SINK },
  { name: 'Midnight snack', key: -4, bg: '#0c0a14', rim: ['#2c2440', '#43375f'], floor: ['#c3b4d6', '#a99bc4'], speck: ['rgba(70,45,100,.14)', 'rgba(255,240,255,.2)'], mark: '75,55,95', shadow: 'rgba(35,20,55,.32)', wall: 'waffle', w: ['#dc9d3a', '#a8661c', '#b97722', 'rgba(0,0,0,0)'], pit: SINK },
  { name: "Chef's specials", key: 2, bg: '#1d1512', rim: ['#6e4526', '#a9713f'], floor: ['#f4eedd', '#cfe2d6'], speck: ['rgba(120,100,70,.10)', 'rgba(255,255,255,.5)'], mark: '105,95,75', shadow: 'rgba(70,50,35,.26)', wall: 'choc', w: CHOC, pit: SINK }
];
const WORLD_LEN = 6, kitchen = () => G.theme === 'kitchen', worlds = () => kitchen() ? KITCHEN : WORLDS, levelCount = () => worlds().length * WORLD_LEN;
const worldOf = i => worlds()[Math.min(worlds().length - 1, (i / WORLD_LEN) | 0)];
const tipOf = L => L.tip ? (kitchen() ? L.tip.replace('New: ice', 'New: butter').replace('on the ice', 'on the butter') : L.tip) : kitchen() && L === LEVELS[0] ? 'Cake walls: shells eat them in two bites' : '';

/* ---------- Tank types (all original) ---------- */
const TYPES = {
  player:   { speed: 125, shellSpeed: 245, bounces: 1, maxShells: 5, mines: 2, cd: 0.16 },
  pillbox:  { name: 'Pillbox',  body: '#8b8a3c', dark: '#5a5920', speed: 0,   turret: 1.3, cd: 2.6, maxShells: 1, shellSpeed: 190, bounces: 1, aimBounces: 0, mines: 0, jitter: 0.07, blind: 0.15 },
  prowler:  { name: 'Prowler',  body: '#5a7da3', dark: '#34506e', speed: 55,  turret: 2.0, cd: 2.1, maxShells: 1, shellSpeed: 190, bounces: 1, aimBounces: 0, mines: 0, jitter: 0.06, blind: 0.2 },
  ricochet: { name: 'Ricochet', body: '#8f62c4', dark: '#5c3a86', speed: 45,  turret: 2.3, cd: 1.9, maxShells: 2, shellSpeed: 205, bounces: 2, aimBounces: 2, mines: 0, jitter: 0.02, blind: 0.1 },
  comet:    { name: 'Comet',    body: '#d6336c', dark: '#8c1d44', speed: 65,  turret: 2.6, cd: 1.7, maxShells: 1, shellSpeed: 400, bounces: 0, aimBounces: 0, mines: 0, jitter: 0.03, blind: 0.1, fast: true },
  sapper:   { name: 'Sapper',   body: '#ece1bd', dark: '#a89c76', speed: 100, turret: 2.0, cd: 2.8, maxShells: 1, shellSpeed: 190, bounces: 1, aimBounces: 0, mines: 2, mineCd: 5, jitter: 0.07, blind: 0.2 },
  warden:   { name: 'Warden',   body: '#2d2c36', dark: '#121118', trim: '#e9b949', speed: 90, turret: 3.2, cd: 0.8, maxShells: 3, shellSpeed: 275, bounces: 1, aimBounces: 1, mines: 1, mineCd: 7, jitter: 0.02, blind: 0.25 },
  lobber:   { name: 'Lobber',   body: '#7b4b2e', dark: '#432512', trim: '#f2c84b', speed: 0,   turret: 3.0, cd: 3.4, lob: true, maxShells: 0, shellSpeed: 200, bounces: 0, aimBounces: 0, mines: 0, jitter: 0, blind: 0 },
  bulwark:  { name: 'Bulwark',  body: '#6b7f86', dark: '#3b4a50', speed: 40,  turret: 0.75, cd: 2.4, shield: 1.05, maxShells: 1, shellSpeed: 200, bounces: 1, aimBounces: 0, mines: 0, jitter: 0.05, blind: 0.15 },
  toaster:  { name: 'Toaster',  body: '#c3cdd3', dark: '#56626a', trim: '#e0533a', speed: 38, turret: 1.6, cd: 2.5, twin: true, maxShells: 2, shellSpeed: 200, bounces: 1, aimBounces: 0, mines: 0, jitter: 0.05, blind: 0.15 },
  chef:     { name: 'Head Chef', body: '#f7f3ea', dark: '#7d6f62', trim: '#e0453a', speed: 52, turret: 2.3, cd: 2.0, spread: 3, volley: true, pies: 5, hp: 7, r: 18, big: 1.25, maxShells: 6, shellSpeed: 215, bounces: 1, aimBounces: 1, mines: 0, jitter: 0.04, blind: 0.1 },
  overseer: { name: 'Overseer', body: '#3f4757', dark: '#1d222c', trim: '#ff6b4a', speed: 58, turret: 2.2, cd: 1.9, spread: 3, hp: 6, r: 18, big: 1.25, maxShells: 6, shellSpeed: 215, bounces: 1, aimBounces: 0, mines: 1, mineCd: 8, jitter: 0.04, blind: 0.2 }
};
const LETTER = { a: 'pillbox', b: 'prowler', c: 'ricochet', d: 'comet', e: 'sapper', f: 'warden', g: 'lobber', h: 'bulwark', k: 'overseer', m: 'chef', t: 'toaster' };
const PCOL = [{ body: '#1fa89e', dark: '#0e615c', ring: '#36e0d2' }, { body: '#f08a24', dark: '#9e5310', ring: '#ffb35c' }];

/* ---------- State ---------- */
const coarse = matchMedia('(pointer: coarse)').matches;
const G = { theme: store.get('theme', 'classic') === 'kitchen' ? 'kitchen' : 'classic', phase: 'title', phaseT: 0, t: 0, level: 0, lives: 4, grid: [], tanks: [], shells: [], mines: [], parts: [], marks: [], decals: [], chain: [], lobs: [], floor: [], doors: [], doorT: 0, spawns: [], waves: [], coming: [], dark: false,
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
const shellSolid = (x, y) => { const v = cellAt(x, y); return v === 1 || v === 2 || v >= 4; };
const tankSolidCell = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS) ? true : G.grid[r][c] !== 0;

function makeTank(kind, x, y, slot) {
  const t = TYPES[kind], pc = kind === 'player' ? PCOL[slot] : null, face = x < W / 2 ? 0 : Math.PI;
  return { kind, t, slot, side: kind === 'player' ? 0 : 1, x, y, a: face, ta: face, r: t.r || 15, hp: t.hp || 1, maxHp: t.hp || 1, sx: 0, sy: 0, alive: true,
    cd: kind === 'player' ? 0 : rnd(0.8, 1.8), mineCd: rnd(2, 5), shellsOut: 0, minesOut: 0,
    body: pc ? pc.body : t.body, dark: pc ? pc.dark : t.dark, trim: t.trim, trav: 0, lastX: x, lastY: y, markD: 0,
    vx: 0, vy: 0, path: null, pathT: 0, aiT: rnd(0, 0.3), aimA: null, idleA: face, stuckT: 0, stuckX: x, stuckY: y,
    dodgeT: 0, dodgeA: 0, turn: kind === 'player' ? 14 : 4, deadT: 0 };
}
const slotActive = s => slots[s].type !== 'off';

function loadLevel(i) {
  const L = LEVELS[i];
  G.level = i; G.freeze = 0; G.grid = []; G.tanks = []; G.shells = []; G.mines = []; G.parts = []; G.marks = []; G.decals = []; G.chain = [];
  G.lobs = []; G.floor = []; G.doors = []; G.doorT = 0; G.spawns = []; G.coming = []; G.dark = !!L.dark; G.belts = null; G.hasBelts = false; G.look = []; G.cake = {}; G.wob = []; G.hobs = []; G.hobCells = new Set(); G.hobT = 0; G.jelly = {}; G.peels = [];
  G.waves = (L.waves || []).map(w => ({ ...w }));
  for (let r = 0; r < ROWS; r++) {
    const row = (L.map[r] || '').padEnd(COLS, '.').slice(0, COLS); G.grid.push([]); G.floor.push([]); G.look.push(row);
    for (let c = 0; c < COLS; c++) {
      const ch = row[c], x = c * C + C / 2, y = r * C + C / 2;
      G.grid[r].push(ch === '#' || ch === '=' || ch === 'V' ? 1 : ch === 'x' ? (kitchen() ? 5 : 2) : ch === 'o' ? 3 : ch === ':' ? 4 : ch === 'K' ? 5 : ch === 'J' ? 6 : 0);
      G.floor[r].push('i<>^v~'.includes(ch) ? ch : /[a-zPQ]/.test(ch) && row[c - 1] === 'i' && row[c + 1] === 'i' ? 'i' : /[a-zPQ]/.test(ch) && row[c - 1] === '~' && row[c + 1] === '~' ? '~' : ''); // a tank that starts on ice or frosting has it underneath
      if (ch === '|' || ch === ':') G.doors.push({ r, c, late: ch === ':', shut: ch === ':' ? 1 : 0 });
      if (ch === 'H' || ch === 'Y') {
        G.hobCells.add(r * COLS + c);
        if (!G.hobs.some(h => c - h.c < 2 && c >= h.c && r - h.r < 2)) G.hobs.push({ r, c, x: x + C / 2, y: y + C / 2, late: ch === 'Y', hot: 0 });
      }
      if (ch === 'N') G.peels.push({ x, y, a: rnd(0, TAU) });
      if (ch === 'S') G.spawns.push([x, y]);
      if (ch === 'P' || ch === 'Q') { const s = ch === 'P' ? 0 : 1; if (slotActive(s)) G.tanks.push(makeTank('player', x, y, s)); }
      else if (LETTER[ch]) { const tk = makeTank(LETTER[ch], x, y); if (L.hp && tk.t.hp) tk.hp = tk.maxHp = L.hp; G.tanks.push(tk); }
    }
  }
  nameJelly(); if (kitchen() && i < WORLDS.length * WORLD_LEN) dropPeels(i);
  G.dirty = true; syncSeen();
  for (const tk of G.tanks) if (tk.side === 0) { const p = padState[padIndexFor(tk.slot)]; if (p) { p.cx = tk.x + 160; p.cy = tk.y; } }
}
// The Kitchen theme leaves two banana peels in each of the shared levels, always in the same open spots.
function dropPeels(i) {
  const q = seeded(i * 37 + 5), open = []; q();
  for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) {
    const x = c * C + C / 2, y = r * C + C / 2;
    if (G.grid[r][c] === 0 && !G.floor[r][c] && !G.doors.some(d => Math.abs(d.r - r) + Math.abs(d.c - c) < 2) && !G.tanks.some(t => Math.hypot(t.x - x, t.y - y) < 130)) open.push([x, y]);
  }
  for (let n = 0; n < 2 && open.length; n++) { const [x, y] = open.splice((q() * open.length) | 0, 1)[0]; G.peels.push({ x, y, a: q() * TAU }); }
}
// Every separate blob of jelly gets its own flavour.
function nameJelly() {
  let n = 0;
  for (let i = 0; i < COLS * ROWS; i++) {
    if (G.grid[(i / COLS) | 0][i % COLS] !== 6 || G.jelly[i] != null) continue;
    const q = [i]; G.jelly[i] = n;
    while (q.length) { const k = q.pop(), c = k % COLS, r = (k / COLS) | 0; for (const [a, b] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (a >= 0 && b >= 0 && a < COLS && b < ROWS && G.grid[b][a] === 6 && G.jelly[b * COLS + a] == null) { G.jelly[b * COLS + a] = n; q.push(b * COLS + a); } }
    n++;
  }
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
  if (S.type === 'keys') { const tk = G.tanks.find(t => t.side === 0 && t.slot === s); return tk ? [clamp(tk.x + Math.cos(kb2.a) * 150, 0, W), clamp(tk.y + Math.sin(kb2.a) * 150, 0, H)] : null; }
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
    if (fire && !p.prev.f) { p.f++; pressStart(); }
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
const pidOf = t => t && t.side === 0 && slots[t.slot].type === 'phone' ? slots[t.slot].phone : null; // the phone driving this tank
let shotN = 0;
function fire(tk) {
  const t = tk.t;
  if (tk.cd > 0 || tk.shellsOut >= t.maxShells) return false;
  const ca = Math.cos(tk.ta), sa = Math.sin(tk.ta), bx = tk.x + ca * 24, by = tk.y + sa * 24;
  tk.cd = t.cd;
  if (shellSolid(bx, by)) { if (cellAt(bx, by) === 5) { biteCake(bx, by); tk.recoil = 1; if (pidOf(tk)) tvSend({ k: 'fx', id: pidOf(tk), e: 'shot', n: ++shotN }); return true; } puff(bx, by, 4); sfx('fizz'); return false; }
  for (let i = 0, n = t.spread || 1; i < n; i++) {
    const a = tk.ta + (i - (n - 1) / 2) * 0.24;
    for (const o of t.twin ? [-7, 7] : [0]) {
      G.shells.push({ x: bx - sa * o, y: by + ca * o, vx: Math.cos(a) * t.shellSpeed, vy: Math.sin(a) * t.shellSpeed, b: t.bounces, owner: tk, age: 0, fast: !!t.fast, volley: !!t.volley, trail: [] });
      tk.shellsOut++;
    }
  }
  tk.recoil = 1;
  if (tk.side === 0) { move(tk, -ca * 2.5, -sa * 2.5); G.shake = Math.min(16, G.shake + 1.6); tk.fireT = G.t; }
  G.parts.push({ k: 'flash', x: bx + ca * 4, y: by + sa * 4, a: tk.ta, life: 0, max: 0.07, size: 13 });
  for (let i = 0; i < 5; i++) G.parts.push({ k: 'smoke', x: bx, y: by, vx: ca * rnd(20, 60) + rnd(-20, 20), vy: sa * rnd(20, 60) + rnd(-20, 20), life: 0, max: rnd(0.3, 0.6), size: rnd(4, 7) });
  sfx(t.fast ? 'rocket' : 'shoot', tk.side);
  if (pidOf(tk)) tvSend({ k: 'fx', id: pidOf(tk), e: 'shot', n: ++shotN }); // the shooter's phone kicks
  return true;
}
// Kitchen shells are squirts of sauce, so they leave a splat where they land.
function splat(s) {
  addDecal({ k: 'sauce', x: s.x, y: s.y, r: rnd(5, 8), a: rnd(0, TAU), col: sauceOf(s)[0] });
  const n = G.decals.filter(d => d.k === 'sauce').length; if (n > 50) G.decals.splice(G.decals.findIndex(d => d.k === 'sauce'), 1);
}
// Mustard for the players, ketchup for enemies, hot sauce for fast shells, mayo for the Chef: [fill, edge, shine]
const sauceOf = s => s.owner.side === 0 ? ['#ffc81f', '#8a5a00', '#fff3b8'] : s.fast ? ['#ff5a1a', '#7d1c00', '#ffd08a'] : s.owner.kind === 'chef' ? ['#fffbe8', '#6d5b3f', '#ffffff'] : ['#e02a26', '#6d0b0d', '#ffb3a8'];
function killShell(i, fx) { const s = G.shells[i]; if (fx && kitchen() && s.owner.kind !== 'toaster') splat(s); s.owner.shellsOut = Math.max(0, s.owner.shellsOut - 1); G.shells.splice(i, 1); if (fx) puff(s.x, s.y, 6); }
let lastBounceSfx = 0;
// Cake stops a shell but loses a bite; the second bite finishes it. Jelly bounces a shell without using up its bounce.
const JELLY_MAX = 4;
function crumbs(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, 140); G.parts.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.4, 0.9), size: rnd(3, 7), col: ['#f3cf8e', '#fff6e6', '#f07ba0'][i % 3], rot: rnd(0, TAU) }); } }
function biteCake(x, y) {
  const c = Math.floor(x / C), r = Math.floor(y / C), k = r * COLS + c; G.cake[k] = (G.cake[k] || 0) + 1;
  if (G.cake[k] > 1) G.grid[r][c] = 0;
  patchCell(r, c); crumbs(x, y, 9); sfx('munch');
}
function wobble(x, y) {
  const c = Math.floor(x / C), r = Math.floor(y / C); G.wob = G.wob.filter(w => w.c !== c || w.r !== r); G.wob.push({ r, c, t: G.t });
  if (G.t - lastBounceSfx > 0.05) { sfx('boing'); lastBounceSfx = G.t; }
}
function updateShells(dt) {
  const S = G.shells;
  for (let i = S.length - 1; i >= 0; i--) {
    const s = S[i]; s.age += dt;
    const sp = Math.hypot(s.vx, s.vy), steps = Math.max(1, Math.ceil(sp * dt / 4));
    let dead = false;
    for (let k = 0; k < steps && !dead; k++) {
      const nx = s.x + s.vx * dt / steps, ny = s.y + s.vy * dt / steps;
      if (shellSolid(nx, ny)) {
        const hit = cellAt(nx, ny), jelly = hit === 6 && (s.j || 0) < JELLY_MAX;
        if (hit === 5) { biteCake(nx, ny); dead = true; break; }
        if (!jelly && s.b <= 0) { dead = true; break; }
        const hx = shellSolid(nx, s.y), hy = shellSolid(s.x, ny);
        if (!hx && !hy) { s.vx = -s.vx; s.vy = -s.vy; } else { if (hx) s.vx = -s.vx; if (hy) s.vy = -s.vy; }
        if (jelly) { s.j = (s.j || 0) + 1; wobble(nx, ny); continue; }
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
        if ((tk.x - s.x) ** 2 + (tk.y - s.y) ** 2 < rr * rr) {
          dead = true;
          if (tk.t.shield && Math.abs(angDiff(Math.atan2(s.y - tk.y, s.x - tk.x), tk.ta)) < tk.t.shield) { tk.blockT = G.t; sparks(s.x, s.y, 7); sfx('block'); }
          else killTank(tk, s.owner);
          break;
        }
      }
      if (dead) break;
      for (const m of G.mines) if ((m.x - s.x) ** 2 + (m.y - s.y) ** 2 < 144) { m.fuse = 0; dead = true; break; }
    }
    if (dead) { killShell(i, true); continue; }
    s.trail.push(s.x, s.y); if (s.trail.length > 16) s.trail.splice(0, 2);
  }
  // shell vs shell
  for (let i = S.length - 1; i >= 0; i--) for (let j = i - 1; j >= 0; j--) {
    const a = S[i], b = S[j]; if (!a || !b || (a.volley && a.owner === b.owner && a.age < 0.6)) continue;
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
// Lobbed shells fly over everything and burst where the red circle is.
const LOB_R = 42, LOB_T = 1.35;
function lob(tk, x, y) {
  G.lobs.push({ x0: tk.x, y0: tk.y, x, y, t: 0, owner: tk }); tk.recoil = 1; puff(tk.x, tk.y, 8); sfx('lob');
}
function updateLobs(dt) {
  for (let i = G.lobs.length - 1; i >= 0; i--) { const l = G.lobs[i]; l.t += dt; if (l.t >= LOB_T) { G.lobs.splice(i, 1); explode(l.x, l.y, LOB_R, l.owner); } }
}
// Doors swap every few seconds. A door waits for a tank or mine in the doorway to clear before it shuts.
const DOOR_T = 4;
const doorPhase = d => { const p = (G.doorT / DOOR_T + (d.late ? 1 : 0)) % 2; return { shut: p >= 1, left: (1 - p % 1) * DOOR_T }; };
function updateDoors(dt) {
  if (!G.doors.length) return;
  G.doorT += dt; let swung = false;
  for (const d of G.doors) {
    const want = doorPhase(d).shut, v = G.grid[d.r][d.c];
    if (want && v === 0) {
      const x = d.c * C + C / 2, y = d.r * C + C / 2, near = o => Math.abs(o.x - x) < C / 2 + (o.r || 6) && Math.abs(o.y - y) < C / 2 + (o.r || 6);
      if (!G.tanks.some(t => t.alive && near(t)) && !G.mines.some(near)) { G.grid[d.r][d.c] = 4; swung = true; }
    } else if (!want && v === 4) { G.grid[d.r][d.c] = 0; swung = true; }
    d.shut += clamp((G.grid[d.r][d.c] === 4 ? 1 : 0) - d.shut, -dt * 7, dt * 7);
  }
  if (swung) sfx('door');
}
// Hobs: off, a warning glow, then flames. The two kinds take turns.
const HOB_OFF = 3.4, HOB_WARN = 1.3, HOB_ON = 1.8, HOB_T = HOB_OFF + HOB_WARN + HOB_ON, HOB_R = 35;
function hobState(h) { const p = (G.hobT + (h.late ? HOB_T / 2 : 0)) % HOB_T; return p < HOB_OFF ? 0 : p < HOB_OFF + HOB_WARN ? 1 : 2; }
function updateHobs(dt) {
  if (!G.hobs.length) return;
  G.hobT += dt; let lit = false;
  for (const h of G.hobs) {
    const st = hobState(h); if (st === 2 && h.st !== 2) lit = true; h.st = st;
    h.hot += clamp((st ? 1 : 0) - h.hot, -dt * 0.9, dt * 1.5);
    if (st !== 2) continue;
    for (const tk of G.tanks) if (tk.alive && Math.hypot(tk.x - h.x, tk.y - h.y) < HOB_R) {
      if (tk.maxHp > 1) { if (G.t - (tk.burnT ?? -9) < HOB_ON) continue; tk.burnT = G.t; } // a boss loses one hit each time a hob lights
      killTank(tk, null);
    }
    for (const m of G.mines) if (Math.hypot(m.x - h.x, m.y - h.y) < HOB_R) m.fuse = Math.min(m.fuse, m.t);
  }
  if (lit) sfx('sizzle');
}
// A banana peel sends a tank skidding the way it was going. Each peel works once.
const SLIP_T = 0.75;
function updatePeels() {
  for (let i = G.peels.length - 1; i >= 0; i--) {
    const p = G.peels[i], tk = G.tanks.find(t => t.alive && t.t.speed > 0 && !(t.slip > 0) && Math.hypot(t.x - p.x, t.y - p.y) < 19 && Math.hypot(t.vx, t.vy) > 15);
    if (!tk) continue;
    const v = Math.hypot(tk.vx, tk.vy); tk.slip = SLIP_T; tk.sx = tk.vx / v * 230; tk.sy = tk.vy / v * 230; G.peels.splice(i, 1); sfx('slip');
    for (let k = 0; k < 6; k++) { const a = rnd(0, TAU), q = rnd(60, 150); G.parts.push({ k: 'chip', x: p.x, y: p.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life: 0, max: 0.7, size: rnd(4, 8), col: '#ffd84a', rot: a }); }
  }
}
// Belts carry tanks and mines. On ice, a tank's speed only slowly follows where it wants to go.
const BELT = { '<': [-1, 0], '>': [1, 0], '^': [0, -1], v: [0, 1] }, BELT_V = 46, STICKY = 0.45;
const floorAt = (x, y) => { const r = G.floor[Math.floor(y / C)]; return (r && r[Math.floor(x / C)]) || ''; };
function floorEffects(tk, ox, oy, dt) {
  const f = floorAt(tk.x, tk.y);
  if (tk.slip > 0) tk.slip -= dt;
  if (f === 'i' || tk.slip > 0) {
    const grip = 1 - Math.exp(-(tk.slip > 0 ? 1.2 : tk.side === 0 ? 2.6 : 5) * dt), px = tk.x, py = tk.y;
    tk.sx += ((px - ox) / dt - tk.sx) * grip; tk.sy += ((py - oy) / dt - tk.sy) * grip;
    tk.x = ox; tk.y = oy; move(tk, tk.sx * dt, tk.sy * dt);
  }
  if (f === '~') { tk.x = ox + (tk.x - ox) * STICKY; tk.y = oy + (tk.y - oy) * STICKY; collideWalls(tk); }
  if (tk.t.speed > 0 && BELT[f]) move(tk, BELT[f][0] * BELT_V * dt, BELT[f][1] * BELT_V * dt);
  tk.sx = clamp((tk.x - ox) / dt, -230, 230); tk.sy = clamp((tk.y - oy) / dt, -230, 230);
}
// Reinforcements: a marked spot first, then the tank.
function updateWaves(dt) {
  for (let i = G.coming.length - 1; i >= 0; i--) {
    const w = G.coming[i]; w.t -= dt;
    if (w.t <= 0) { G.coming.splice(i, 1); const tk = makeTank(w.kind, w.x, w.y); tk.cd = rnd(1, 2); G.tanks.push(tk); puff(w.x, w.y, 14); sfx('arrive'); }
  }
  if (!G.waves.length || G.coming.length) return;
  const boss = G.tanks.find(t => t.alive && t.t.hp), w = G.waves[0], here = G.tanks.filter(t => t.alive && t.side === 1).length;
  if (w.hp && !boss) { G.waves.shift(); return; } // the boss went down before calling for help
  if (w.hp ? boss.hp > w.hp : here > w.at) return;
  G.waves.shift();
  const ps = G.tanks.filter(t => t.alive && t.side === 0), far = ([x, y]) => Math.min(...ps.map(p => Math.hypot(p.x - x, p.y - y)));
  const spots = G.spawns.slice().sort((a, b) => far(b) - far(a));
  [...w.k].forEach((ch, i) => { const [x, y] = spots[i % spots.length]; G.coming.push({ kind: LETTER[ch], x, y, t: 1.5 + i * 0.35 }); });
  sfx('alarm');
}
function explode(x, y, R, by) {
  G.shake = Math.min(16, G.shake + R / 7); sfx('boom');
  for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), v = rnd(30, 190); G.parts.push({ k: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.35, 0.8), size: rnd(8, 18) }); }
  for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), v = rnd(10, 70); G.parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.8, 1.6), size: rnd(10, 20) }); }
  G.parts.push({ k: 'ring', x, y, life: 0, max: 0.35, size: R });
  addDecal({ k: 'scorch', x, y, r: R * 0.7 });
  for (const tk of G.tanks) if (tk.alive && Math.hypot(tk.x - x, tk.y - y) < R + tk.r * 0.4) killTank(tk, by);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (G.grid[r][c] !== 2 && G.grid[r][c] !== 5) continue;
    if (Math.hypot(c * C + C / 2 - x, r * C + C / 2 - y) < R + 6) { const cake = G.grid[r][c] === 5; G.grid[r][c] = 0; patchCell(r, c); (cake ? crumbs : debris)(c * C + C / 2, r * C + C / 2, 12); }
  }
  for (let i = G.shells.length - 1; i >= 0; i--) { const s = G.shells[i]; if (Math.hypot(s.x - x, s.y - y) < R) killShell(i, true); }
  for (const m of G.mines) if (Math.hypot(m.x - x, m.y - y) < R + 10 && !G.chain.some(c => c.m === m)) G.chain.push({ m, t: 0.1 });
}
function killTank(tk, by) {
  if (!tk.alive) return;
  if (tk.hp > 1) { // bosses take several hits
    if (G.t - (tk.hurtT ?? -9) < 0.25) return;
    tk.hp--; tk.hurtT = G.t; G.shake = Math.min(16, G.shake + 5); sparks(tk.x, tk.y, 14); sfx('hurt');
    if (by && by.side === 0 && slots[by.slot].type === 'phone') tvSend({ k: 'fx', id: slots[by.slot].phone, e: 'kill' });
    return;
  }
  tk.alive = false; tk.deadT = G.t;
  if (tk.side === 1) G.kills++;
  G.freeze = Math.max(G.freeze || 0, tk.side === 0 ? 0.16 : 0.06);
  G.flashT = G.t; G.flashCol = tk.side === 0 ? 'rgba(255,90,60,' : 'rgba(255,245,210,';
  if (tk.side === 1 && pidOf(by)) tvSend({ k: 'fx', id: pidOf(by), e: 'kill' });
  if (tk.side === 0 && pidOf(tk)) tvSend({ k: 'fx', id: pidOf(tk), e: 'down' });
  G.shake = Math.min(16, G.shake + 7);
  for (let i = 0; i < 20; i++) { const a = rnd(0, TAU), v = rnd(40, 170); G.parts.push({ k: 'fire', x: tk.x, y: tk.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.3, 0.7), size: rnd(6, 14) }); }
  for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), v = rnd(60, 200); G.parts.push({ k: 'chip', x: tk.x, y: tk.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.5, 0.9), size: rnd(3, 6), col: tk.body, rot: rnd(0, TAU) }); }
  addDecal({ k: 'wreck', x: tk.x, y: tk.y, a: tk.a, col: tk.dark });
  sfx(tk.side === 0 ? 'down' : 'pop');
}
function puff(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(10, 60); G.parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.25, 0.5), size: rnd(3, 7) }); } }
function sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(60, 160); G.parts.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.12, 0.25), size: 2 }); } }
function debris(x, y) { for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), v = rnd(40, 160); G.parts.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(0.5, 1), size: rnd(3, 7), col: '#c8964f', rot: rnd(0, TAU) }); } }

/* ---------- Enemy brains ---------- */
function trace(sh, a, bounces) {
  let x = sh.x + Math.cos(a) * 24, y = sh.y + Math.sin(a) * 24, vx = Math.cos(a), vy = Math.sin(a), b = bounces, dist = 0, j = 0;
  if (shellSolid(x, y)) return 0;
  const step = 7;
  while (dist < 1500) {
    const nx = x + vx * step, ny = y + vy * step;
    if (shellSolid(nx, ny)) {
      const hit = cellAt(nx, ny), jelly = hit === 6 && j < JELLY_MAX;
      if (hit === 5 || (!jelly && b <= 0)) return 0;
      const hx = shellSolid(nx, y), hy = shellSolid(x, ny);
      if (!hx && !hy) { vx = -vx; vy = -vy; } else { if (hx) vx = -vx; if (hy) vy = -vy; }
      if (jelly) j++; else b--;
      continue;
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
      const nc = c + dc, nr = r + dr; if (tankSolidCell(nc, nr) || G.hobCells.has(nr * COLS + nc)) continue;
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
    if (G.grid[r][c] !== 0 || G.hobCells.has(r * COLS + c)) continue;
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
  if (t.lob) {
    const tg = nearestPlayer(tk); if (!tg) return;
    tk.ta += clamp(angDiff(Math.atan2(tg.y - tk.y, tg.x - tk.x), tk.ta), -t.turret * dt, t.turret * dt);
    if (tk.cd > 0) return;
    const x = clamp(tg.x + tg.vx * 0.45 + rnd(-16, 16), 20, W - 20), y = clamp(tg.y + tg.vy * 0.45 + rnd(-16, 16), 20, H - 20);
    if (Math.hypot(x - tk.x, y - tk.y) < 95 || G.tanks.some(o => o.alive && o.side === 1 && Math.hypot(o.x - x, o.y - y) < 75)) { tk.cd = 0.4; return; }
    lob(tk, x, y); tk.cd = t.cd * rnd(0.85, 1.25); return;
  }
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
  if (t.pies) { // the chef also throws pies over the walls
    tk.pieCd = (tk.pieCd ?? 3) - dt; const tg = nearestPlayer(tk);
    if (tk.pieCd <= 0 && tg) {
      tk.pieCd = t.pies * rnd(0.85, 1.2) * (tk.hp <= tk.maxHp / 2 ? 0.7 : 1);
      lob(tk, clamp(tg.x + tg.vx * 0.5, 20, W - 20), clamp(tg.y + tg.vy * 0.5, 20, H - 20));
    }
  }
  for (const h of G.hobs) if (h.st) { const d = Math.hypot(tk.x - h.x, tk.y - h.y); if (d < HOB_R + 22) { steer(tk, Math.atan2(tk.y - h.y, tk.x - h.x), t.speed * 1.3, dt); tk.path = null; return; } }
  // dodge shells heading this way
  if (tk.dodgeT > 0) { tk.dodgeT -= dt; steer(tk, tk.dodgeA, t.speed * 1.35, dt); return; }
  if (!t.shield) for (const s of G.shells) {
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
    else steer(tk, Math.atan2(wy - tk.y, wx - tk.x), t.speed * (t.hp && tk.hp <= tk.maxHp / 2 ? 1.4 : 1), dt);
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
  G.lives = 4; G.kills = 0; G.bonus = false; G.startTime = now(); G.paused = false;
  $('phones').hidden = $('levels').hidden = $('offline').hidden = true; keepAwake();
  loadLevel(level || 0); store.set('last', G.level); picked = G.level; setPhase('intro'); sfx('start');
}
function nextLevel() {
  if (G.level + 1 >= levelCount()) { setPhase('win'); sfx('win'); return; }
  if ((G.level + 1) % 4 === 0) { G.lives++; G.bonus = true; } else G.bonus = false;
  G.best = Math.max(G.best, G.level + 1); store.set('best', G.best);
  loadLevel(G.level + 1); picked = G.level; store.set('last', picked); setPhase('intro');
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
const enemiesLeft = () => G.tanks.filter(t => t.alive && t.side === 1).length + G.coming.length + G.waves.reduce((n, w) => n + w.k.length, 0);
const playersLeft = () => G.tanks.filter(t => t.alive && t.side === 0).length;

function sim(dt) {
  for (const tk of G.tanks) {
    if (!tk.alive) continue;
    tk.cd -= dt; tk.mineCd -= dt;
    const ox = tk.x, oy = tk.y;
    if (tk.side === 0) drivePlayer(tk, readInput(tk.slot, tk), dt);
    else if (G.phase === 'play') ai(tk, dt);
    floorEffects(tk, ox, oy, dt);
    const d = Math.hypot(tk.x - ox, tk.y - oy), ease = 1 - Math.pow(0.8, dt * 60);
    tk.vx += ((tk.x - ox) / dt - tk.vx) * ease; tk.vy += ((tk.y - oy) / dt - tk.vy) * ease;
    tk.trav += d; tk.markD += d;
    if (tk.markD > 10) { tk.markD = 0; G.marks.push({ x: tk.x, y: tk.y, c: Math.cos(tk.a), s: Math.sin(tk.a), t: G.t }); if (G.marks.length > 700) G.marks.splice(0, 100); }
  }
  while (G.marks.length && G.t - G.marks[0].t > 9) G.marks.shift();
  for (const m of G.mines) { const b = BELT[floorAt(m.x, m.y)]; if (b) { const x = m.x + b[0] * BELT_V * dt, y = m.y + b[1] * BELT_V * dt; if (!shellSolid(x + b[0] * 9, y + b[1] * 9)) { m.x = x; m.y = y; } } }
  G.beltT = (G.beltT || 0) + dt;
  updateDoors(dt); updateHobs(dt); updatePeels(); if (G.phase === 'play') updateWaves(dt); updateLobs(dt);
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
  if (G.phase === 'intro' && G.phaseT > (tipOf(LEVELS[G.level]) ? 3 : 1.9)) setPhase('play');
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
const cv = $('cv'), ctx = cv.getContext('2d', { alpha: false });
const bake = document.createElement('canvas'), bctx = bake.getContext('2d');
function seeded(n) { let s = n * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// The floor, walls, scorch marks and wrecks are painted once into an off-screen picture at the exact size the
// screen shows, and only the touched part is repainted, so a big explosion doesn't cost a frame.
let patch = null;
function patchCell(r, c) { if (G.dirty) return; patch = patch ? [Math.min(patch[0], r), Math.min(patch[1], c), Math.max(patch[2], r), Math.max(patch[3], c)] : [r, c, r, c]; }
function bakeXf() { const k = VIEW.s; bctx.setTransform(k, 0, 0, k, RIM * k, RIM * k); }
function addDecal(d) { G.decals.push(d); if (G.dirty) return; bctx.save(); bakeXf(); paintDecal(bctx, d); bctx.restore(); }
function paintDecal(b, d) {
  b.save();
  if (d.k === 'scorch') { const g = b.createRadialGradient(d.x, d.y, 2, d.x, d.y, d.r); g.addColorStop(0, 'rgba(50,30,15,.45)'); g.addColorStop(1, 'rgba(50,30,15,0)'); b.fillStyle = g; b.beginPath(); b.arc(d.x, d.y, d.r, 0, TAU); b.fill(); }
  else if (d.k === 'sauce') { b.fillStyle = d.col; b.globalAlpha = 0.75; b.translate(d.x, d.y); b.rotate(d.a); b.beginPath(); b.arc(0, 0, d.r, 0, TAU); b.fill(); for (let i = 0; i < 5; i++) { const a = i * 1.3, q = d.r * (1.2 + (i * 7 % 3) * 0.25); b.beginPath(); b.arc(Math.cos(a) * q, Math.sin(a) * q, d.r * (0.22 + (i % 3) * 0.1), 0, TAU); b.fill(); } }
  else { b.translate(d.x, d.y); b.rotate(d.a); b.strokeStyle = d.col; b.globalAlpha = 0.55; b.lineWidth = 5; b.lineCap = 'round'; b.beginPath(); b.moveTo(-11, -11); b.lineTo(11, 11); b.moveTo(11, -11); b.lineTo(-11, 11); b.stroke(); }
  b.restore();
}
function bakeArena(part) {
  const b = bctx, T = worldOf(G.level); let r0 = 0, c0 = 0, r1 = ROWS - 1, c1 = COLS - 1;
  if (part) { r0 = Math.max(0, part[0] - 1); c0 = Math.max(0, part[1] - 1); r1 = Math.min(r1, part[2] + 1); c1 = Math.min(c1, part[3] + 1); }
  else { bake.width = Math.ceil((W + RIM * 2) * VIEW.s); bake.height = Math.ceil((H + RIM * 2) * VIEW.s); }
  b.save(); bakeXf();
  if (part) { b.beginPath(); b.rect(c0 * C, r0 * C, (c1 - c0 + 1) * C, (r1 - r0 + 1) * C); b.clip(); }
  else {
    b.fillStyle = T.rim[0]; rr(b, -RIM, -RIM, W + RIM * 2, H + RIM * 2, 14); b.fill();
    b.fillStyle = T.rim[1]; rr(b, -RIM + 3, -RIM + 3, W + RIM * 2 - 6, H + RIM * 2 - 6, 12); b.fill();
  }
  const each = f => { for (let r = Math.max(0, r0 - 1); r <= Math.min(ROWS - 1, r1 + 1); r++) for (let c = Math.max(0, c0 - 1); c <= Math.min(COLS - 1, c1 + 1); c++) f(r, c, c * C, r * C, G.grid[r][c]); };
  b.fillStyle = T.floor[0]; b.fillRect(0, 0, W, H);
  each((r, c, x, y) => {
    if ((r + c) % 2) { b.fillStyle = T.floor[1]; b.fillRect(x, y, C, C); }
    const rand = seeded(G.level * 400 + r * COLS + c + 3), f = G.floor[r][c]; rand();
    for (let i = 0; i < 3; i++) { b.fillStyle = T.speck[rand() < 0.5 ? 0 : 1]; b.fillRect(x + rand() * (C - 2), y + rand() * (C - 2), 2, 2); }
    if (kitchen()) { b.strokeStyle = 'rgba(120,110,90,.16)'; b.lineWidth = 1.5; b.strokeRect(x, y, C, C); }
    if (f === 'i') paintIce(b, r, c, x, y, rand);
    else if (f === '~') paintFrosting(b, r, c, x, y, rand);
    else if (f) { b.fillStyle = '#3d3f45'; b.fillRect(x, y, C, C); const [dx, dy] = BELT[f]; b.fillStyle = '#6a6d75'; if (dx) { b.fillRect(x, y, C, 3); b.fillRect(x, y + C - 3, C, 3); } else { b.fillRect(x, y, 3, C); b.fillRect(x + C - 3, y, 3, C); } }
  });
  for (const h of G.hobs) paintHob(b, h);
  for (const d of G.doors) { const x = d.c * C, y = d.r * C; b.fillStyle = 'rgba(30,28,34,.5)'; b.fillRect(x, y, C, C); b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(x + 4, y + 4, C - 8, C - 8); }
  b.fillStyle = T.shadow; b.fillRect(0, 0, W, 6); b.fillRect(0, 0, 6, H);
  each((r, c, x, y, v) => { if (v === 3) {
    b.fillStyle = T.pit[0]; rr(b, x + 2, y + 2, C - 4, C - 4, 10); b.fill();
    const g = b.createRadialGradient(x + C / 2, y + C / 2 + 4, 2, x + C / 2, y + C / 2, C / 2);
    g.addColorStop(0, T.pit[2]); g.addColorStop(1, T.pit[1]); b.fillStyle = g; rr(b, x + 5, y + 5, C - 10, C - 10, 8); b.fill();
  } });
  b.fillStyle = T.shadow; each((r, c, x, y, v) => { if (v === 1 || v === 2 || v >= 5) b.fillRect(x + 7, y + 7, C, C); });
  each((r, c, x, y, v) => {
    if (v === 5) return paintCake(b, r, c, x, y);
    if (v === 6) return paintJelly(b, r, c, x, y);
    if (v !== 1 && v !== 2) return;
    const face = r + 1 < ROWS && G.grid[r + 1][c] === v ? 0 : 9;
    if (v === 1 && (G.look[r][c] === '=' || T.wall === 'waffle')) paintWaffle(b, r, c, x, y, face);
    else if (v === 1 && (G.look[r][c] === 'V' || T.wall === 'veg')) paintVeg(b, r, c, x, y);
    else if (v === 1) paintWall(b, T, r, c, x, y, face);
    else {
      b.fillStyle = '#8f6430'; b.fillRect(x + 1, y + C - face - 1, C - 2, face + 1);
      b.fillStyle = '#d4a35c'; b.fillRect(x + 1, y, C - 2, C - face);
      b.strokeStyle = '#9b6e35'; b.lineWidth = 3; b.strokeRect(x + 3, y + 2, C - 6, C - face - 4);
      b.lineWidth = 2.5; b.beginPath(); b.moveTo(x + 5, y + 4); b.lineTo(x + C - 5, y + C - face - 4); b.stroke();
    }
  });
  for (const d of G.decals) paintDecal(b, d);
  b.restore(); patch = null; G.dirty = false;
}
function paintIce(b, r, c, x, y, rand) {
  const same = (rr2, cc) => rr2 >= 0 && cc >= 0 && rr2 < ROWS && cc < COLS && G.floor[rr2][cc] === 'i';
  const butter = kitchen();
  b.fillStyle = butter ? ((r + c) % 2 ? '#ffe27d' : '#ffe78f') : (r + c) % 2 ? '#a9d8ee' : '#b1ddf1'; b.fillRect(x, y, C, C);
  b.fillStyle = butter ? '#e0b33a' : '#7fbbd9'; if (!same(r - 1, c)) b.fillRect(x, y, C, 2.5); if (!same(r + 1, c)) b.fillRect(x, y + C - 2.5, C, 2.5); if (!same(r, c - 1)) b.fillRect(x, y, 2.5, C); if (!same(r, c + 1)) b.fillRect(x + C - 2.5, y, 2.5, C);
  if (rand() < 0.45) { b.strokeStyle = 'rgba(255,255,255,.75)'; b.lineWidth = 2; b.lineCap = 'round'; const u = 6 + rand() * 12, l = 8 + rand() * 9; b.beginPath(); b.moveTo(x + u, y + u + l); b.lineTo(x + u + l, y + u); b.stroke(); }
}
function paintWall(b, T, r, c, x, y, face) {
  const [top, side, line, shine] = T.w, h = C - face;
  b.fillStyle = side; b.fillRect(x, y + h - 1, C, face + 1);
  b.fillStyle = top; b.fillRect(x, y - 1, C, h + 1);
  b.strokeStyle = b.fillStyle = line; b.lineWidth = 1.5;
  if (T.wall === 'brick') {
    const off = (r % 2) * C / 2; b.beginPath();
    b.moveTo(x, y + h / 2); b.lineTo(x + C, y + h / 2);
    b.moveTo(x + C / 2 - off / 2, y); b.lineTo(x + C / 2 - off / 2, y + h / 2);
    b.moveTo(x + (off ? C - 4 : C / 4), y + h / 2); b.lineTo(x + (off ? C - 4 : C / 4), y + h); b.stroke();
  } else if (T.wall === 'hedge') {
    const q = seeded(r * COLS + c + 11); q();
    for (let i = 0; i < 9; i++) { b.globalAlpha = 0.35 + q() * 0.5; b.beginPath(); b.arc(x + 5 + q() * (C - 10), y + 5 + q() * (h - 10), 2.5 + q() * 3, 0, TAU); b.fill(); }
    b.globalAlpha = 1; if (q() < 0.3) { b.fillStyle = '#ffd9e6'; b.beginPath(); b.arc(x + 8 + q() * (C - 16), y + 8 + q() * (h - 16), 2.6, 0, TAU); b.fill(); }
  } else if (T.wall === 'choc') { // a chocolate bar, four chunks to a block
    const u = C / 2, k = h / 2;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const px = x + i * u + 2, py = y + j * k + 1.5, w = u - 4, q = k - 4;
      b.fillStyle = side; rr(b, px, py + 1, w, q + 1.5, 3); b.fill(); b.fillStyle = '#87553a'; rr(b, px, py, w, q, 3); b.fill();
      b.fillStyle = '#7a4a2f'; rr(b, px + 3, py + 3, w - 6, q - 5, 2); b.fill(); b.fillStyle = 'rgba(255,235,215,.35)'; b.fillRect(px + 3, py + 1, w - 7, 1.5);
    }
  } else if (T.wall === 'block') {
    b.strokeRect(x + 1, y + 0.5, C - 2, h - 1.5);
    b.strokeStyle = 'rgba(255,255,255,.4)'; b.lineWidth = 2.5; b.beginPath(); b.moveTo(x + 7, y + 16); b.lineTo(x + 16, y + 7); b.stroke();
  } else {
    b.strokeRect(x + 1, y + 0.5, C - 2, h - 1.5);
    for (const [dx, dy] of [[6, 6], [C - 6, 6], [6, h - 6], [C - 6, h - 6]]) { b.fillStyle = side; b.beginPath(); b.arc(x + dx, y + dy, 1.9, 0, TAU); b.fill(); }
  }
  b.fillStyle = shine; b.fillRect(x, y - 1, C, 3);
}
/* The kitchen's food blocks */
// A cell of a blob: corners are round only where the blob ends.
function blobCell(b, x, y, w, h, R, n, e, s, o) {
  const a = !n && !o ? R : 0, d = !n && !e ? R : 0, f = !s && !e ? R : 0, g = !s && !o ? R : 0;
  b.beginPath(); b.moveTo(x + a, y); b.lineTo(x + w - d, y); b.arcTo(x + w, y, x + w, y + d, d); b.lineTo(x + w, y + h - f); b.arcTo(x + w, y + h, x + w - f, y + h, f);
  b.lineTo(x + g, y + h); b.arcTo(x, y + h, x, y + h - g, g); b.lineTo(x, y + a); b.arcTo(x, y, x + a, y, a); b.closePath();
}
const around = (r, c, is) => [is(r - 1, c), is(r, c + 1), is(r + 1, c), is(r, c - 1)];
const gridIs = v => (r, c) => !!G.grid[r] && G.grid[r][c] === v;
function paintFrosting(b, r, c, x, y, rand) {
  const N = around(r, c, (a, k) => !!G.floor[a] && G.floor[a][k] === '~');
  b.fillStyle = '#a27bd0'; blobCell(b, x, y, C, C, 17, ...N); b.fill();
  const [n, e, s, o] = N, i = 3; b.fillStyle = '#d3b4f3'; blobCell(b, x + (o ? 0 : i), y + (n ? 0 : i), C - (o ? 0 : i) - (e ? 0 : i), C - (n ? 0 : i) - (s ? 0 : i), 14, ...N); b.fill();
  if (rand() < 0.5) { b.strokeStyle = 'rgba(255,255,255,.75)'; b.lineWidth = 3; b.lineCap = 'round'; const u = 9 + rand() * 12, v = 10 + rand() * 14; b.beginPath(); b.moveTo(x + u, y + v); b.quadraticCurveTo(x + u + 6, y + v - 5, x + u + 13, y + v - 1); b.stroke(); }
}
function paintHob(b, h) {
  const x = h.c * C, y = h.r * C, S = C * 2;
  b.fillStyle = '#aeb8bd'; rr(b, x + 2, y + 2, S - 4, S - 4, 10); b.fill();
  b.fillStyle = '#23262b'; rr(b, x + 5, y + 5, S - 10, S - 10, 8); b.fill();
  b.strokeStyle = '#4a5058'; b.lineWidth = 4; for (const q of [30, 21, 12]) { b.beginPath(); b.arc(h.x, h.y, q, 0, TAU); b.stroke(); }
}
function paintWaffle(b, r, c, x, y, face) {
  const h = C - face; b.fillStyle = '#a8661c'; b.fillRect(x, y + h - 1, C, face + 1);
  b.fillStyle = '#eab04c'; b.fillRect(x, y - 1, C, h + 1);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const px = x + 3 + i * 12.5, py = y + 2 + j * (h - 2) / 3, q = (h - 2) / 3 - 3; b.fillStyle = '#b97722'; rr(b, px, py, 9, q, 2); b.fill(); b.fillStyle = '#d0902f'; rr(b, px, py + 2, 9, q - 2, 2); b.fill(); }
  if ((r * 7 + c * 5) % 6 === 0) { b.fillStyle = '#d9b63a'; rr(b, x + 12, y + 9, 17, 15, 3); b.fill(); b.fillStyle = '#ffe98a'; rr(b, x + 12, y + 7, 17, 14, 3); b.fill(); b.fillStyle = 'rgba(255,255,255,.7)'; b.fillRect(x + 15, y + 9, 8, 2); }
}
function paintVeg(b, r, c, x, y) {
  const kind = (r * 5 + c * 3 + G.level) % 4, cx = x + C / 2, cy = y + C / 2 - 3;
  const [top, side, hi] = [['#e5402f', '#9c2015', '#ff9a85'], ['#7cc04b', '#3f7a22', '#c6ec9d'], ['#f6b51e', '#ad7206', '#ffe596'], ['#7a3f8f', '#46204f', '#c08ad4']][kind];
  b.fillStyle = side; rr(b, x + 0.5, y + 4, C - 1, C - 4, 13); b.fill(); b.fillStyle = top; rr(b, x + 0.5, y, C - 1, C - 6, 13); b.fill();
  if (kind === 1) { // cabbage
    b.strokeStyle = hi; b.lineWidth = 2; b.lineCap = 'round'; b.beginPath(); b.moveTo(cx, y + 31); b.lineTo(cx, y + 6); for (const k of [-1, 1]) for (const v of [26, 19, 12]) { b.moveTo(cx, y + v); b.quadraticCurveTo(cx + k * 8, y + v - 2, cx + k * 13, y + v - 7); } b.stroke();
  } else {
    if (kind === 2) { b.strokeStyle = side; b.globalAlpha = 0.5; b.lineWidth = 2; b.beginPath(); for (const k of [-1, 1]) { b.moveTo(cx + k * 4, y + 3); b.quadraticCurveTo(cx + k * 15, cy, cx + k * 4, y + 31); } b.stroke(); b.globalAlpha = 1; }
    b.fillStyle = '#3f8f35'; b.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 3 : 10; b.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } b.closePath(); b.fill(); b.fillStyle = '#2a6424'; b.beginPath(); b.arc(cx, cy, 2.5, 0, TAU); b.fill();
    b.fillStyle = hi; b.beginPath(); b.ellipse(x + 10, y + 9, 5, 3, -0.7, 0, TAU); b.fill();
  }
}
function paintCake(b, r, c, x, y) {
  const deep = gridIs(5)(r + 1, c) ? 0 : 15, h = C - deep, q = seeded(r * COLS + c + 5), bit = G.cake[r * COLS + c]; q();
  b.save();
  if (bit) { // one bite taken: a ragged half is left
    b.beginPath(); b.moveTo(x, y + C); b.lineTo(x, y + 21); b.arc(x + 7, y + 17, 8, 2.6, 0.2); b.arc(x + 21, y + 19, 8, 3.4, 0.1); b.arc(x + 34, y + 14, 8, 2.8, 5.6); b.lineTo(x + C, y + C); b.closePath(); b.clip();
  }
  b.fillStyle = '#eebf77'; b.fillRect(x, y + h - 1, C, deep + 1);
  if (deep) { b.fillStyle = '#fff6e6'; b.fillRect(x, y + h + 5, C, 3); b.fillStyle = '#c98f45'; b.fillRect(x, y + C - 1.5, C, 1.5); }
  b.fillStyle = bit ? '#f3cf8e' : '#f58cae'; b.fillRect(x, y - 1, C, h + 1);
  if (deep) { b.fillStyle = bit ? '#eebf77' : '#f58cae'; for (let i = 0; i < 4; i++) { b.beginPath(); b.arc(x + 5 + i * 10, y + h - 1, 5, 0, Math.PI); b.fill(); } }
  if (!bit) {
    b.fillStyle = 'rgba(255,255,255,.45)'; b.fillRect(x, y - 1, C, 3);
    for (let i = 0; i < 7; i++) { b.save(); b.translate(x + 5 + q() * 30, y + 5 + q() * (h - 10)); b.rotate(q() * 3); b.fillStyle = ['#ffffff', '#ffe066', '#6fd3c7', '#a06be0'][i % 4]; b.fillRect(-3, -1, 6, 2.2); b.restore(); }
    if ((r + c) % 2) { b.fillStyle = '#fff6f0'; b.beginPath(); b.arc(x + 20, y + h / 2, 8, 0, TAU); b.fill(); b.fillStyle = '#cf2338'; b.beginPath(); b.arc(x + 20, y + h / 2 - 2, 5, 0, TAU); b.fill(); b.fillStyle = 'rgba(255,255,255,.8)'; b.beginPath(); b.arc(x + 18.5, y + h / 2 - 4, 1.5, 0, TAU); b.fill(); }
  }
  b.restore();
}
const JELLY = [['#e8384f', '#a81b33', '#ff8a96'], ['#58b947', '#2f7d27', '#a9ea93'], ['#8b55d6', '#55299a', '#c6a3f7'], ['#f0862e', '#b2540d', '#ffc182']];
const jellyCol = (r, c) => JELLY[(G.jelly[r * COLS + c] || 0) % JELLY.length];
function paintJelly(b, r, c, x, y) {
  const N = around(r, c, gridIs(6)), [n, e, s, o] = N, J = jellyCol(r, c);
  b.fillStyle = J[1]; blobCell(b, x + (o ? 0 : 1), y, C - (o ? 0 : 1) - (e ? 0 : 1), C, 12, ...N); b.fill();
  b.fillStyle = J[0]; blobCell(b, x + (o ? 0 : 1), y, C - (o ? 0 : 1) - (e ? 0 : 1), C - (s ? 0 : 8), 12, ...N); b.fill();
  b.strokeStyle = J[2]; b.lineWidth = 3; b.lineCap = 'round';
  if (!n) { b.beginPath(); b.moveTo(x + (o ? 0 : 10), y + 5); b.lineTo(x + (e ? C : C - 10), y + 5); b.stroke(); }
  if (!o && !n) { b.fillStyle = 'rgba(255,255,255,.75)'; b.beginPath(); b.ellipse(x + 11, y + 12, 5, 3, -0.7, 0, TAU); b.fill(); }
  b.fillStyle = J[2]; b.globalAlpha = 0.55; const q = seeded(r * COLS + c + 9); q(); for (let i = 0; i < 2; i++) { b.beginPath(); b.arc(x + 9 + q() * 22, y + 13 + q() * 14, 1.5 + q() * 1.5, 0, TAU); b.fill(); } b.globalAlpha = 1;
}
function drawKitchen(c) {
  for (const h of G.hobs) {
    const st = hobState(h);
    if (h.hot > 0.02) { c.globalAlpha = h.hot * (st === 1 ? 0.65 + 0.35 * Math.sin(G.t * 16) : 1); c.strokeStyle = st === 2 ? '#ffb347' : '#ff4a26'; c.lineWidth = 4; for (const q of [30, 21, 12]) { c.beginPath(); c.arc(h.x, h.y, q, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
    if (st === 2) for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU, l = 11 + 5 * Math.sin(G.t * 23 + i * 2.1), x = h.x + Math.cos(a) * 24, y = h.y + Math.sin(a) * 24;
      for (const [k, col] of [[1, '#ff7a1f'], [0.55, '#ffe27a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 6 * k, y); c.quadraticCurveTo(x - 5 * k, y - l * k * 0.6, x, y - l * k * 1.5); c.quadraticCurveTo(x + 5 * k, y - l * k * 0.6, x + 6 * k, y); c.arc(x, y, 6 * k, 0, Math.PI); c.fill(); }
    }
  }
  for (const p of G.peels) { // three flaps and a stub
    c.save(); c.translate(p.x, p.y); c.fillStyle = 'rgba(60,40,10,.25)'; c.beginPath(); c.ellipse(2, 4, 15, 12, 0, 0, TAU); c.fill(); c.rotate(p.a);
    for (const [k, col] of [[1, '#b98208'], [0.86, '#ffd42e']]) { c.fillStyle = col; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-3 * k, -5 * k); c.bezierCurveTo(8 * k, -11 * k, 17 * k, -7 * k, 20 * k, 3 * k); c.bezierCurveTo(14 * k, 3 * k, 7 * k, 4 * k, -3 * k, 6 * k); c.fill(); c.rotate(TAU / 3); } }
    c.fillStyle = '#fff0a6'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill(); c.fillStyle = '#5b4210'; c.beginPath(); c.arc(0, 0, 1.8, 0, TAU); c.fill(); c.restore();
  }
  for (let i = G.wob.length - 1; i >= 0; i--) {
    const w = G.wob[i], k = (G.t - w.t) / 0.45; if (k >= 1 || k < 0) { G.wob.splice(i, 1); continue; }
    const g = Math.sin(k * 16) * (1 - k) * 6, J = jellyCol(w.r, w.c); c.fillStyle = J[2]; c.globalAlpha = 0.85 * (1 - k); rr(c, w.c * C - g, w.r * C + g, C + g * 2, C - g * 2 - 4, 11); c.fill(); c.globalAlpha = 1;
  }
}
// Lights out: a dark sheet at half size with soft holes cut for everything that glows.
const NQ = 0.5, night = document.createElement('canvas'), nctx = night.getContext('2d');
let glow = null, beam = null;
function drawNight(c) {
  if (!glow) {
    night.width = (W + RIM * 2) * NQ; night.height = (H + RIM * 2) * NQ;
    glow = document.createElement('canvas'); glow.width = glow.height = 128; const g = glow.getContext('2d'), rg = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    rg.addColorStop(0, '#fff'); rg.addColorStop(0.5, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    beam = document.createElement('canvas'); beam.width = 192; beam.height = 128; const e = beam.getContext('2d'), eg = e.createRadialGradient(0, 64, 4, 0, 64, 190);
    eg.addColorStop(0, 'rgba(255,255,255,.95)'); eg.addColorStop(0.6, 'rgba(255,255,255,.6)'); eg.addColorStop(1, 'rgba(255,255,255,0)'); e.fillStyle = eg;
    for (let i = 0; i < 12; i++) { e.globalAlpha = 0.24; e.beginPath(); e.moveTo(0, 64); e.lineTo(192, 64 - 28 - i * 3); e.lineTo(192, 64 + 28 + i * 3); e.fill(); }
  }
  const n = nctx; n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'copy'; n.fillStyle = 'rgba(9,6,20,.87)'; n.fillRect(0, 0, night.width, night.height);
  n.globalCompositeOperation = 'destination-out'; n.setTransform(NQ, 0, 0, NQ, RIM * NQ, RIM * NQ);
  const lamp = (x, y, r, a) => { n.globalAlpha = a; n.drawImage(glow, x - r, y - r, r * 2, r * 2); };
  for (const tk of G.tanks) if (tk.alive) {
    if (tk.side === 1) { lamp(tk.x, tk.y, 40, 0.5); continue; }
    lamp(tk.x, tk.y, 125, 1); n.save(); n.translate(tk.x, tk.y); n.rotate(tk.ta); n.globalAlpha = 1; n.drawImage(beam, 0, -120, 380, 240); n.restore();
  }
  for (const s of G.shells) lamp(s.x, s.y, 50, 0.9);
  for (const m of G.mines) lamp(m.x, m.y, 34, 0.8);
  for (const w of G.coming) lamp(w.x, w.y, 60, 0.9);
  for (const p of G.parts) if (p.k === 'ring') lamp(p.x, p.y, p.size * 3.2, 1 - p.life / p.max); else if (p.k === 'flash') lamp(p.x, p.y, 95, 1 - p.life / p.max);
  n.globalAlpha = 1; c.drawImage(night, -RIM, -RIM, W + RIM * 2, H + RIM * 2);
}
// The arena fills the screen height on a wide screen, with the scoreboard in the empty space on each side.
// On narrow screens the scoreboard gets its own strip on top, so it never covers the arena.
const STRIP = 38, SIDE_MIN = 148;
let quality = 1;
function resize() {
  const box = $('stage').getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1) * quality;
  const w = Math.max(1, Math.round(box.width * dpr)), h = Math.max(1, Math.round(box.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  cv.style.width = box.width + 'px'; cv.style.height = box.height + 'px';
  const aw = W + RIM * 2 + 8, ah = H + RIM * 2 + 8, wide = (box.width - box.height * aw / ah) / 2 >= SIDE_MIN, top = wide ? 0 : STRIP * dpr;
  const s = Math.max(0.05, Math.min(w / aw, (h - top) / ah));
  $('stage').classList.toggle('wide', wide);
  // whole-pixel corner, so the painted arena lands sharp
  VIEW.s = s; VIEW.dpr = dpr; VIEW.ox = Math.round((w - W * s) / 2 - RIM * s) + RIM * s; VIEW.oy = Math.round(top + (h - top - H * s) / 2 - RIM * s) + RIM * s;
  $('hud').style.setProperty('--gutter', Math.floor((VIEW.ox - RIM * s) / dpr) + 'px');
  G.dirty = true;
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
  if (tk.t.big) c.scale(tk.t.big, tk.t.big);
  c.fillStyle = 'rgba(70,40,12,.3)'; c.beginPath(); c.ellipse(4, 5, 19, 17, 0, 0, TAU); c.fill();
  const food = kitchen(), spin = tk.slip > 0 ? (1 - tk.slip / SLIP_T) * TAU : 0;
  c.rotate(tk.a + spin);
  // treads
  for (const sy of [-15, 8]) {
    c.fillStyle = '#2f2923'; rr(c, -18, sy, 36, 7, 3); c.fill();
    c.fillStyle = '#4b4239'; const o = tk.trav % 6;
    for (let x = -18 + o; x < 17; x += 6) c.fillRect(x, sy + 1, 2, 5);
  }
  const burger = food && tk.kind !== 'toaster';
  if (burger) drawBurger(c, tk);
  else {
  c.fillStyle = tk.dark; rr(c, -15, -10, 30, 20, 5); c.fill();
  c.fillStyle = tk.body; rr(c, -14, -10, 28, 17, 5); c.fill();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-12, -9, 24, 3);
  c.fillStyle = tk.dark; for (const [x, y] of [[-11, -6], [11, -6], [-11, 4], [11, 4]]) { c.beginPath(); c.arc(x, y, 1.4, 0, TAU); c.fill(); }
  if (tk.trim) { c.fillStyle = tk.trim; c.fillRect(-14, 4, 28, 3); }
  }
  c.rotate(tk.ta - tk.a - spin);
  const kick = (tk.recoil || 0) * 5; c.translate(-kick, 0);
  if (tk.t.lob) { // a short, fat mortar
    c.fillStyle = tk.dark; rr(c, 0, -7, 17, 14, 4); c.fill(); c.fillStyle = tk.body; rr(c, 0, -5.5, 14, 9, 3); c.fill();
    c.fillStyle = '#1d120a'; c.beginPath(); c.ellipse(15, 0, 2.6, 5, 0, 0, TAU); c.fill();
  } else if (tk.t.twin) for (const o of [-7, 7]) { c.fillStyle = tk.dark; rr(c, 4, o - 3.5, 22, 7, 2); c.fill(); c.fillStyle = '#e9eef1'; rr(c, 4, o - 2, 19, 3, 1.5); c.fill(); c.fillStyle = tk.trim; c.fillRect(21, o - 3.5, 4, 7); }
  else for (let i = 0, n = tk.t.spread || 1; i < n; i++) {
    c.save(); c.rotate((i - (n - 1) / 2) * 0.3);
    if (food) { // the nozzle of a sauce bottle
      c.fillStyle = tk.dark; c.beginPath(); c.moveTo(4, -7); c.lineTo(17, -4); c.lineTo(28, -2.5); c.lineTo(28, 2.5); c.lineTo(17, 4); c.lineTo(4, 7); c.fill();
      c.fillStyle = tk.body; c.beginPath(); c.moveTo(4, -5); c.lineTo(17, -2.4); c.lineTo(26, -1.2); c.lineTo(26, 1.2); c.lineTo(17, 2.4); c.lineTo(4, 5); c.fill();
      c.fillStyle = '#fff'; c.fillRect(14, -4, 3, 8); c.restore(); continue;
    }
    c.fillStyle = tk.dark; rr(c, 2, -3.5, 24, 7, 2); c.fill();
    c.fillStyle = tk.body; rr(c, 2, -2.5, 22, 4, 2); c.fill();
    c.fillStyle = tk.dark; c.fillRect(22, -4.5, 5, 9); c.restore();
  }
  c.translate(kick, 0);
  if (tk.kind === 'toaster') { drawToaster(c, tk); c.restore(); return; }
  if (tk.t.shield) { // front plate
    const hit = tk.blockT != null ? Math.max(0, 1 - (G.t - tk.blockT) / 0.2) : 0, k = tk.t.shield - 0.12;
    c.lineCap = 'round'; c.strokeStyle = '#26323a'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 19, -k, k); c.stroke();
    c.strokeStyle = hit > 0 ? '#ffffff' : '#c9d6db'; c.lineWidth = 4 + hit * 2; c.beginPath(); c.arc(0, 0, 19, -k, k); c.stroke();
  }
  c.fillStyle = tk.dark; c.beginPath(); c.arc(0, 0, burger ? 8 : 10, 0, TAU); c.fill();
  c.fillStyle = tk.body; c.beginPath(); c.arc(-0.5, -1, burger ? 6.6 : 8.5, 0, TAU); c.fill();
  c.fillStyle = tk.trim || 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-2, -2.5, 3, 0, TAU); c.fill();
  if (tk.kind === 'chef') { // a tall white hat, seen from above
    c.fillStyle = '#b9ac9c'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.arc(Math.cos(a) * 7, Math.sin(a) * 7 + 1.5, 6.5, 0, TAU); c.fill(); }
    c.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.arc(Math.cos(a) * 7, Math.sin(a) * 7, 6, 0, TAU); c.fill(); }
    c.fillStyle = '#f1ebe0'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); c.fillStyle = tk.trim; c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fill();
  }
  if (tk.hurtT != null && G.t - tk.hurtT < 0.14) { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(0, 0, 19, 0, TAU); c.fill(); }
  c.restore();
  if (tk.side === 0) {
    c.font = '700 13px Rubik, system-ui, sans-serif'; c.textAlign = 'center';
    c.fillStyle = PCOL[tk.slot].dark; c.fillText(tk.slot ? '2' : '1', tk.x, tk.y - 23);
  }
}
function drawToaster(c, tk) {
  c.fillStyle = tk.dark; rr(c, -13, -12, 23, 24, 5); c.fill(); c.fillStyle = '#dfe6ea'; rr(c, -12, -11.5, 20, 21, 4); c.fill();
  c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(-9, -10, 14, 2);
  const up = tk.shellsOut ? 0 : 1; for (const o of [-7.5, 1.5]) { c.fillStyle = '#2b2522'; rr(c, -9, o, 14, 5.5, 2); c.fill(); if (up) { c.fillStyle = '#a7672a'; rr(c, -8, o + 0.8, 12, 4, 1.5); c.fill(); c.fillStyle = '#eec27c'; rr(c, -7, o + 1.5, 10, 2.4, 1); c.fill(); } }
}
// In the kitchen every tank is a burger with a sauce bottle for a turret. The bottle keeps the tank's own colour.
function drawBurger(c, tk) {
  const frill = (k, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q = k * (i % 2 ? 1 : 0.88); c.lineTo(Math.cos(a) * 21.5 * q, Math.sin(a) * 19.5 * q); } c.closePath(); c.fill(); };
  frill(1, '#2f7d2a'); frill(0.94, '#86d653'); // lettuce
  c.fillStyle = '#5a2c16'; c.beginPath(); c.ellipse(0, 0, 18, 16, 0, 0, TAU); c.fill(); // patty
  c.fillStyle = '#ffc62e'; c.beginPath(); for (const [x, y] of [[-20, 0], [0, -18], [20, 0], [0, 18]]) c.lineTo(x, y); c.closePath(); c.fill(); // cheese
  c.fillStyle = '#9c5617'; c.beginPath(); c.ellipse(0, 0, 16.5, 14.5, 0, 0, TAU); c.fill(); // bun
  c.fillStyle = '#e39a42'; c.beginPath(); c.ellipse(0, -0.6, 15.5, 13.3, 0, 0, TAU); c.fill(); c.fillStyle = '#f3b867'; c.beginPath(); c.ellipse(-1, -2, 12, 9.5, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff6df'; for (const [x, y] of [[-12, -3], [-11, 4], [12, -4], [11, 5], [-5, -10], [5, -10], [-4, 10], [5, 10]]) { c.beginPath(); c.ellipse(x, y, 2, 1.2, x + y, 0, TAU); c.fill(); }
}
// Kitchen shells: squirts of sauce, and toast from toasters.
function drawSnack(c, sh) {
  c.fillStyle = 'rgba(60,35,10,.28)'; c.beginPath(); c.ellipse(0, 4, 8, 4, 0, 0, TAU); c.fill();
  if (sh.owner.kind === 'toaster') { c.fillStyle = '#7d4714'; rr(c, -6.5, -5.5, 13, 11, 3); c.fill(); c.fillStyle = '#eab765'; rr(c, -4.5, -3.5, 9, 7, 2); c.fill(); return; }
  const [fill, edge, shine] = sauceOf(sh);
  for (const [q, col] of [[1, edge], [0.72, fill]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-13 * q, 0); c.quadraticCurveTo(-4 * q, -2 * q, -1, -5.6 * q); c.arc(1.5, 0, 5.8 * q, -2, 2); c.quadraticCurveTo(-4 * q, 2 * q, -13 * q, 0); c.fill(); }
  c.fillStyle = shine; c.beginPath(); c.arc(3, -1.6, 1.4, 0, TAU); c.fill();
}
function drawDonut(c, m, left) {
  c.fillStyle = 'rgba(60,35,10,.3)'; c.beginPath(); c.arc(m.x + 2, m.y + 3, 12, 0, TAU); c.fill();
  c.fillStyle = '#b3702c'; c.beginPath(); c.arc(m.x, m.y, 11.5, 0, TAU); c.fill();
  c.fillStyle = m.owner.side === 0 ? PCOL[m.owner.slot].body : '#f27fa5'; c.beginPath(); c.arc(m.x, m.y, 9.5, 0, TAU); c.fill();
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; c.save(); c.translate(m.x + Math.cos(a) * 7, m.y + Math.sin(a) * 7); c.rotate(a * 2.3); c.fillStyle = ['#fff', '#ffe066', '#fff'][i % 3]; c.fillRect(-2, -0.8, 4, 1.6); c.restore(); }
  const blink = left < 2.5 ? Math.sin(G.t * 28) > 0 : Math.sin(G.t * 6) > 0.6;
  c.fillStyle = '#3d2413'; c.beginPath(); c.arc(m.x, m.y, 4.5, 0, TAU); c.fill(); c.fillStyle = blink ? '#ff4a2e' : '#7a2a1d'; c.beginPath(); c.arc(m.x, m.y, 3, 0, TAU); c.fill();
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
function drawBars(c) { // hits left over each boss, drawn above the dark so it always shows
  for (const tk of G.tanks) if (tk.alive && tk.maxHp > 1) {
    const w = 7, x0 = tk.x - tk.maxHp * w / 2; c.fillStyle = 'rgba(20,12,8,.8)'; c.fillRect(x0 - 2, tk.y - 40, tk.maxHp * w + 3, 9);
    for (let i = 0; i < tk.maxHp; i++) { c.fillStyle = i < tk.hp ? '#ff6b4a' : '#5b4a44'; c.fillRect(x0 + i * w, tk.y - 38, w - 1, 5); }
  }
}
function drawFloorMoving(c) {
  // belt arrows, kept inside the belts
  if (!G.belts) { G.belts = new Path2D(); G.floor.forEach((row, r) => row.forEach((f, k) => { if (BELT[f]) { G.belts.rect(k * C, r * C, C, C); G.hasBelts = true; } })); }
  if (!G.hasBelts) return;
  c.save(); c.clip(G.belts);
  c.strokeStyle = 'rgba(255,205,80,.75)'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  const p = (G.beltT || 0) * BELT_V % 20;
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
    const d = BELT[G.floor[r][k]]; if (!d) continue;
    const [dx, dy] = d, x = k * C + C / 2, y = r * C + C / 2;
    for (const u of [p - 20, p]) { const tx = x + dx * u, ty = y + dy * u; c.moveTo(tx - dx * 4 - dy * 7, ty - dy * 4 - dx * 7); c.lineTo(tx + dx * 3, ty + dy * 3); c.lineTo(tx - dx * 4 + dy * 7, ty - dy * 4 + dx * 7); }
  }
  c.stroke(); c.restore();
}
function drawDoors(c) {
  for (const d of G.doors) {
    const x = d.c * C, y = d.r * C, ph = doorPhase(d), soon = ph.left < 1 && Math.sin(G.t * 22) > 0, h = (C / 2) * d.shut;
    if (d.shut > 0.02) {
      c.fillStyle = 'rgba(20,18,24,.3)'; c.fillRect(x + 6, y + 6, C, C * d.shut);
      for (const yy of [y, y + C - h]) { c.fillStyle = '#7c2f2a'; c.fillRect(x, yy, C, h); c.fillStyle = '#b8453c'; c.fillRect(x, yy, C, Math.max(0, h - 4)); }
      c.fillStyle = '#f2d9b0'; for (let i = 0; i < 3; i++) c.fillRect(x + 4 + i * 13, y + 2, 6, Math.max(0, h - 7));
    }
    c.fillStyle = soon ? '#fff2a8' : G.grid[d.r][d.c] === 4 ? '#ff5a45' : '#63d68a';
    for (const [px, py] of [[4, 4], [C - 4, 4], [4, C - 4], [C - 4, C - 4]]) { c.beginPath(); c.arc(x + px, y + py, 3, 0, TAU); c.fill(); }
  }
}
function drawComing(c) {
  for (const w of G.coming) { const k = clamp(w.t / 1.5, 0, 1); c.strokeStyle = '#ff5a45'; c.lineWidth = 3; c.setLineDash([7, 6]); c.lineDashOffset = -G.t * 40; c.beginPath(); c.arc(w.x, w.y, 17 + k * 22, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = `rgba(255,90,69,${0.15 + 0.35 * (1 - k)})`; c.beginPath(); c.arc(w.x, w.y, 16, 0, TAU); c.fill(); }
}
function drawLobs(c) {
  for (const l of G.lobs) {
    const k = l.t / LOB_T, x = l.x0 + (l.x - l.x0) * k, y = l.y0 + (l.y - l.y0) * k, z = Math.sin(k * Math.PI) * 90, r = 6 + z * 0.07;
    c.fillStyle = `rgba(230,50,30,${0.12 + k * 0.25})`; c.beginPath(); c.arc(l.x, l.y, LOB_R + 6, 0, TAU); c.fill();
    c.strokeStyle = '#ff4a2e'; c.lineWidth = 2.5; c.beginPath(); c.arc(l.x, l.y, LOB_R + 6, 0, TAU); c.stroke();
    c.beginPath(); c.arc(l.x, l.y, Math.max(1, (LOB_R + 6) * (1 - k)), 0, TAU); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, TAU); c.fill();
    if (l.owner.kind === 'chef') { c.fillStyle = '#b8752e'; c.beginPath(); c.arc(x, y - z, r + 4, 0, TAU); c.fill(); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y - z, r + 1.5, 0, TAU); c.fill(); c.fillStyle = '#d6263c'; c.beginPath(); c.arc(x, y - z, r * 0.45, 0, TAU); c.fill(); continue; }
    c.fillStyle = '#2f2923'; c.beginPath(); c.arc(x, y - z, r, 0, TAU); c.fill();
    c.fillStyle = '#e07b3c'; c.beginPath(); c.arc(x - r * 0.25, y - z - r * 0.25, r * 0.55, 0, TAU); c.fill();
  }
}
// Tread marks fade in six steps, each step drawn as one shape.
function drawMarks(c) {
  const n = 6; let i = 0;
  for (let b = 0; b < n && i < G.marks.length; b++) {
    const old = 9 * (n - b - 1) / n; let any = false; c.beginPath();
    for (; i < G.marks.length && G.t - G.marks[i].t >= old; i++) {
      const m = G.marks[i], ax = m.c * 2, ay = m.s * 2; any = true;
      for (const q of [-12, 12]) { const x = m.x - m.s * q, y = m.y + m.c * q, ux = -m.s * 3, uy = m.c * 3; c.moveTo(x - ax - ux, y - ay - uy); c.lineTo(x + ax - ux, y + ay - uy); c.lineTo(x + ax + ux, y + ay + uy); c.lineTo(x - ax + ux, y - ay + uy); c.closePath(); }
    }
    if (any) { c.fillStyle = `rgba(${worldOf(G.level).mark},${0.24 * (b + 0.7) / n})`; c.fill(); }
  }
}
function draw() {
  if (G.dirty) bakeArena(); else if (patch) bakeArena(patch);
  const c = ctx, s = VIEW.s, sx = rnd(-1, 1) * G.shake * s * 0.5, sy = rnd(-1, 1) * G.shake * s * 0.5;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = worldOf(G.level).bg; c.fillRect(0, 0, cv.width, cv.height);
  c.drawImage(bake, Math.round(VIEW.ox - RIM * s + (G.shake > 0.2 ? sx : 0)), Math.round(VIEW.oy - RIM * s + (G.shake > 0.2 ? sy : 0)));
  c.setTransform(s, 0, 0, s, VIEW.ox + sx, VIEW.oy + sy);
  drawFloorMoving(c); drawKitchen(c); drawMarks(c); drawDoors(c); drawComing(c);
  // mines
  const food = kitchen();
  for (const m of G.mines) {
    if (food) { drawDonut(c, m, m.fuse - m.t); continue; }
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
    if (tr.length > 3) { c.strokeStyle = sh.fast ? 'rgba(255,120,80,.55)' : !food ? 'rgba(255,255,255,.55)' : sh.owner.side ? 'rgba(200,50,40,.4)' : 'rgba(230,165,10,.55)'; c.lineWidth = sh.fast ? 4 : 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(tr[0], tr[1]); for (let i = 2; i < tr.length; i += 2) c.lineTo(tr[i], tr[i + 1]); c.stroke(); }
    const a = Math.atan2(sh.vy, sh.vx);
    c.save(); c.translate(sh.x, sh.y); c.rotate(a);
    if (food) { drawSnack(c, sh); c.restore(); continue; }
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
  if (G.dark) drawNight(c);
  drawLobs(c); drawBars(c);
  if (G.flashT != null && G.t - G.flashT < 0.12) { c.fillStyle = G.flashCol + (0.22 * (1 - (G.t - G.flashT) / 0.12)) + ')'; c.fillRect(0, 0, W, H); }
  for (let s2 = 0; s2 < 2; s2++) if (slotActive(s2)) drawCross(s2);
  // banner
  const B = banner();
  if (B) {
    c.save(); const bw = B[2] ? 620 : 520, bh = B[2] ? 152 : B[1] ? 120 : 84, bx = W / 2 - bw / 2, by = H / 2 - bh / 2;
    c.fillStyle = 'rgba(33,22,14,.88)'; rr(c, bx, by, bw, bh, 18); c.fill();
    c.strokeStyle = '#e8cb93'; c.lineWidth = 3; c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#fbf0d8'; c.font = '400 38px Bungee, Impact, sans-serif'; c.fillText(B[0], W / 2, by + 54);
    if (B[1]) { c.font = '500 19px Rubik, system-ui, sans-serif'; c.fillStyle = '#e8cb93'; c.fillText(B[1], W / 2, by + 90); }
    if (B[2]) { c.font = '700 18px Rubik, system-ui, sans-serif'; c.fillStyle = '#ffd15a'; c.fillText(B[2], W / 2, by + 126); }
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
  if (G.phase === 'intro') { const n = enemiesLeft(); return [`Level ${G.level + 1}`, `${worldOf(G.level).name}: ${L.name} · ${n} enemy tank${n === 1 ? '' : 's'}${G.bonus && G.level % 4 === 0 && G.level ? ' · +1 life' : ''}`, tipOf(L)]; }
  if (G.phase === 'clear') return ['Cleared!', G.level + 1 < levelCount() ? 'Next level coming up' : 'That was the last one'];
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
  lob() { tone('sine', 180, 420, 0.22, 0.14); noise(0.12, 0.12, 1200, 300); },
  block() { tone('square', 620, 500, 0.08, 0.05); tone('triangle', 1480, 1300, 0.16, 0.06); },
  hurt() { tone('sawtooth', 300, 110, 0.2, 0.09); noise(0.15, 0.16, 3000, 500); },
  door() { noise(0.14, 0.08, 900, 250); tone('triangle', 170, 110, 0.12, 0.08); },
  munch() { noise(0.07, 0.2, 1500, 500, 2); noise(0.09, 0.16, 1100, 300, 2, 0.07); },
  boing() { tone('sine', 210, 520, 0.09, 0.12); tone('sine', 520, 300, 0.12, 0.08, 0.08); },
  slip() { tone('sine', 380, 1300, 0.28, 0.12); },
  sizzle() { noise(0.9, 0.12, 7000, 3000, 0.5); tone('triangle', 120, 220, 0.18, 0.08); },
  arrive() { tone('triangle', 160, 90, 0.18, 0.14); noise(0.2, 0.12, 1400, 200); },
  alarm() { notes([587, 440, 587, 440], 'square', 0.035, 0.11); },
  click() { tone('square', 900, 700, 0.03, 0.04); }
};
function sfx(n, a) { if (G.muted || !AC || !SFX[n]) return; try { SFX[n](a); } catch (e) {} }


/* ---------- Background music: a short original loop, built from oscillators ---------- */
const MUS = { on: store.get('music', true), timer: null, step: 0, next: 0, gain: null };
// semitones from A3 (220 Hz); null = rest. 32 steps of 8th notes, two phrases.
const LEAD = [7, null, 7, 10, 12, null, 10, 7, 5, null, 3, 5, 7, null, null, null, 7, null, 7, 10, 12, 14, 15, 14, 12, null, 10, 12, 7, null, null, null];
const BASS = [-17, -5, -17, -5, -20, -8, -20, -8, -22, -10, -22, -10, -17, -5, -15, -13, -17, -5, -17, -5, -20, -8, -20, -8, -22, -10, -24, -12, -17, -5, -17, -5];
const hz = n => 220 * Math.pow(2, (n + worldOf(G.level).key) / 12); // each world plays in its own key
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
  $('bLevels').textContent = `Level ${picked + 1}: ${LEVELS[picked].name}`;
  $('theme').querySelectorAll('button').forEach(b => { const on = b.dataset.t === G.theme; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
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
  $('hud').hidden = p === 'title'; hudLast = '';
  if (p === 'over' || p === 'win') {
    const secs = Math.round((now() - G.startTime) / 1000);
    $('endTitle').textContent = p === 'win' ? `All ${levelCount()} levels cleared` : 'Game over';
    $('bRetry').hidden = p === 'win'; $('bAgain').classList.toggle('go', p === 'win'); $('bAgain').textContent = p === 'win' ? 'Play again' : 'Start from level 1';
    $('endText').textContent = p === 'win' ? `${G.kills} enemy tanks in ${Math.floor(secs / 60)} min ${secs % 60} s.` : `You reached level ${G.level + 1}, ${LEVELS[G.level].name}, with ${G.kills} enemy tanks taken out.`;
  }
  $('tMine').hidden = !slots.some(x => x.type === 'touch') || p === 'title';
  cv.style.cursor = p === 'title' ? 'default' : 'none';
}
let hudLast = '';
function hudTick() {
  if (G.phase === 'title') return;
  const fb = (slots[0].type === 'phone' && !(phones.get(slots[0].phone) && now() - phones.get(slots[0].phone).last < 1500)) || (slots[0].type === 'pad' && !padState[padIndexFor(0)]);
  const foes = G.tanks.filter(t => t.alive && t.side === 1).map(t => t.kind), more = enemiesLeft() - foes.length;
  const me = [0, 1].map(s => { const tk = G.tanks.find(t => t.side === 0 && t.slot === s); return tk ? [tk.alive ? 1 : 0, Math.max(0, tk.t.maxShells - tk.shellsOut), tk.t.mines - tk.minesOut] : null; });
  const txt = [G.level, G.lives, foes, more, fb, slots.map(s => s.type + (s.phone || '')), JSON.stringify(me)].join('|');
  if (txt === hudLast) return; hudLast = txt;
  const n = foes.length + more;
  $('hWorld').textContent = worldOf(G.level).name;
  $('hLevel').textContent = `Level ${G.level + 1}`; $('hName').textContent = LEVELS[G.level].name;
  $('hLives').textContent = `${G.lives} ${G.lives === 1 ? 'life' : 'lives'}`;
  $('hEnemies').textContent = `${n} ${n === 1 ? 'enemy' : 'enemies'} left`;
  $('hFoes').innerHTML = foes.map(k => `<i style="background:${TYPES[k].body};border-color:${TYPES[k].trim || TYPES[k].dark}"></i>`).join('') + (more ? `<em>+${more} coming</em>` : '');
  me.forEach((m, s) => {
    const el = $('hP' + (s + 1)); el.hidden = !m; if (!m) return;
    el.classList.toggle('out', !m[0]);
    el.innerHTML = `<b>P${s + 1}</b>` + (m[0] ? `<span class="pips" aria-label="${m[1]} shells ready">${Array.from({ length: TYPES.player.maxShells }, (_, i) => `<i class="${i < m[1] ? 'on' : ''}"></i>`).join('')}</span><span class="pips mines" aria-label="${m[2]} mines ready">${Array.from({ length: TYPES.player.mines }, (_, i) => `<i class="${i < m[2] ? 'on' : ''}"></i>`).join('')}</span>` : '<span>out</span>');
  });
  $('hNote').hidden = !fb; $('hNote').textContent = slots[0].type === 'phone' ? 'No phone connected, so Player 1 uses the mouse and keys' : 'No gamepad found, so Player 1 uses the mouse and keys';
}

/* ---------- Level picker ---------- */
// Open: everything up to the furthest level reached, plus the first level of every world.
const levelOpen = i => i < levelCount() && (i <= G.best || i % WORLD_LEN === 0);
let picked = clamp(store.get('last', 0) | 0, 0, levelCount() - 1); if (!levelOpen(picked)) picked = 0;
function pickLevel(i) { if (!LEVELS[i] || !levelOpen(i)) return; picked = i; $('bLevels').textContent = `Level ${i + 1}: ${LEVELS[i].name}`; if (G.phase === 'title' && G.level !== i) loadLevel(i); }
function drawThumb(cv2, i) {
  const k = 5, T = worldOf(i), c = cv2.getContext('2d'); cv2.width = COLS * k; cv2.height = ROWS * k;
  c.fillStyle = T.floor[0]; c.fillRect(0, 0, cv2.width, cv2.height);
  LEVELS[i].map.forEach((row, r) => [...row].forEach((ch, x) => {
    const col = ch === '#' ? T.w[0] : ch === '=' ? '#dc9d3a' : ch === 'K' ? '#f27fa5' : ch === 'J' ? '#e8384f' : ch === '~' ? '#c9a5ef' : ch === 'V' ? '#5fa845' : ch === 'N' ? '#ffd84a' : ch === 'H' || ch === 'Y' ? '#33373d' : ch === 'x' ? (kitchen() ? '#f27fa5' : '#b98544') : ch === 'o' ? T.pit[2] : ch === 'i' ? (kitchen() ? '#ffdf6e' : '#9fd2ea') : BELT[ch] ? '#55585f' : ch === '|' || ch === ':' ? '#b8453c' : null;
    if (col) { c.fillStyle = col; c.fillRect(x * k, r * k, k, k); }
    const who = ch === 'P' ? PCOL[0].body : ch === 'Q' ? PCOL[1].body : LETTER[ch] ? TYPES[LETTER[ch]].body : null;
    if (who) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc((x + 0.5) * k, (r + 0.5) * k, 4.6, 0, TAU); c.fill(); c.fillStyle = who; c.beginPath(); c.arc((x + 0.5) * k, (r + 0.5) * k, 3.6, 0, TAU); c.fill(); }
  }));
  if (LEVELS[i].dark) { c.fillStyle = 'rgba(9,6,20,.45)'; c.fillRect(0, 0, cv2.width, cv2.height); }
}
function openLevels() {
  $('worlds').innerHTML = worlds().map((w, n) => `<section><h3>${n + 1}. ${w.name}</h3><div class="lv">${LEVELS.slice(n * WORLD_LEN, (n + 1) * WORLD_LEN).map((L, j) => { const i = n * WORLD_LEN + j, ok = levelOpen(i); return `<button data-l="${i}" ${ok ? '' : 'disabled title="Locked"'} class="${i === picked ? 'on' : ''}"><canvas></canvas><span>${i + 1}. ${L.name}</span></button>`; }).join('')}</div></section>`).join('');
  $('worlds').querySelectorAll('button').forEach(b => drawThumb(b.firstElementChild, +b.dataset.l));
  $('levels').hidden = false; const on = $('worlds').querySelector('.on'); if (on) { on.focus(); on.scrollIntoView({ block: 'nearest' }); }
}
// Theme: the classic toy look, or the same levels made of food. Chosen on the title screen and remembered.
function setTheme(t) {
  G.theme = t === 'kitchen' ? 'kitchen' : 'classic'; store.set('theme', G.theme);
  if (!levelOpen(picked)) { picked = 0; store.set('last', 0); }
  if (G.phase === 'title') loadLevel(picked);
  renderLobby();
}
// FIRE or Start on a controller: begin from the title, or try the same level again after a game over.
function pressStart() {
  if (G.phase === 'title') startGame(picked);
  else if (G.phase === 'over' && G.phaseT > 1.2) startGameAt(G.level);
  else if (G.phase === 'win' && G.phaseT > 2.5) toTitle();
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
  if (e.code === 'Escape' && !$('levels').hidden) { $('levels').hidden = true; return; }
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (e.code === 'KeyM') setMuted(!G.muted);
  if (e.code === 'KeyN') setMusic(!MUS.on);
  if (e.code === 'KeyF') { PERF.show = !PERF.show; $('fps').hidden = !PERF.show; $('fps').textContent = 'measuring…'; }
  if (e.code === 'Enter' && G.phase === 'title' && !(e.target && e.target.tagName === 'BUTTON')) startGame(picked);
  if (/^Arrow/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
function setMuted(m) { G.muted = m; store.set('muted', m); if (master) master.gain.value = m ? 0 : 0.7; if ($('snd')) $('snd').checked = !m; }

/* ---------- Buttons ---------- */
$('slots').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) { sfxClick(); setSlot(+b.dataset.s, b.dataset.k); } });
const sfxClick = () => { ensureAudio(); sfx('click'); };
$('bStart').addEventListener('click', () => startGame(picked));
$('bAgain').addEventListener('click', () => startGame(0));
$('bRetry').addEventListener('click', () => startGameAt(G.level));
$('bLevels').addEventListener('click', () => { sfxClick(); openLevels(); });
$('theme').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { sfxClick(); setTheme(b.dataset.t); } });
$('bLevelsClose').addEventListener('click', () => { $('levels').hidden = true; });
$('worlds').addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (!b || b.disabled) return; pickLevel(+b.dataset.l); startGame(picked); });
const startGameAt = i => startGame(i);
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
function toTitle() { G.paused = false; loadLevel(picked); setPhase('title'); renderLobby(); }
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
  if (d.st === 1) pressStart();
}
function renderPhoneList() {
  const el = $('pList'); if (!el) return;
  el.innerHTML = slots.map((S, i) => `<li>Player ${i + 1}: ${S.type === 'phone' && S.phone ? (phones.get(S.phone) && now() - phones.get(S.phone).last < 2000 ? 'phone connected' : 'phone paired, not heard from lately') : 'no phone yet'}</li>`).join('');
}
setInterval(() => { if (!$('phones').hidden) renderPhoneList(); }, 1000);
const SITE = 'https://hayjorg.github.io/tintread/';
function openPhonePanel() {
  togglePause(true);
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
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (document.body.classList.contains('remote') ? R.send : G.phase !== 'title')) keepAwake(); });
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
    if (d && d.k === 'fx' && d.id === R.id && d.e === 'shot') { if (d.n !== R.shotN) { R.shotN = d.n; buzz(SHOT_BUZZ); } return; } // same number twice: it came over both links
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
  // the wait counts from the last update that really went out, so the first move after a pause leaves at once
  if (!force && now() - (R.lastSend || 0) < gap) return;
  if (now() - (R.lastPing || 0) > (direct ? 2000 : 4000)) { R.lastPing = now(); try { R.send({ k: 'ping', id: R.id, t: R.lastPing }); } catch (e) {} }
  const pk = [R.slot, R.claimed, R.x.toFixed(3), R.y.toFixed(3), R.mx.toFixed(2), R.my.toFixed(2), R.f, R.m, R.p, R.st].join();
  const quiet = !force && pk === R.lastPk && now() - R.lastSend < (direct ? 250 : 1000);
  if (!quiet) { R.lastPk = pk; R.lastSend = now(); }
  if (!quiet) try { R.send({ k: 'pad', id: R.id, s: R.slot, c: R.claimed ? 0 : 1, x: +R.x.toFixed(4), y: +R.y.toFixed(4), mx: +R.mx.toFixed(3), my: +R.my.toFixed(3), f: R.f, m: R.m, p: R.p, st: R.st, g: R.gyro ? 1 : 0, l: R.rtt ? Math.round(R.rtt / 2) : 0, cm: R.cam ? 1 : 0, cl: R.cam && now() - CAM.last < 600 ? 1 : 0 }); } catch (e) {}
  const dx = (R.x * 100).toFixed(1) + '%', dy = (R.y * 100).toFixed(1) + '%', dot = $('rDot');
  if (R.dotAt !== dx + dy) { R.dotAt = dx + dy; dot.style.left = dx; dot.style.top = dy; }
  R.st = 0;
  if (now() - (R.uiT || 0) > 200) { R.uiT = now(); padStatus(); }
}
// Status line and link upkeep, five times a second, so reading the thumbs and the aim never waits on text layout.
const setText = (id, s) => { const el = $(id); if (el.textContent !== s) el.textContent = s; };
function padStatus() {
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
  if (R.rtt && !directOpen() && !R.gyro && !LOCAL) setText('rHint', R.mq && R.mq.fast ? 'On the fast relay. Same wifi as the big screen, with any VPN off, can be quicker still.' : `On the backup relay (direct link: ${ice}). If a VPN is on, on this phone or the big screen, turn it off and reload; it blocks the quick direct link.`);
  setText('rStat', ok ? (R.claimed ? `Player ${R.slot + 1} · connected to code ${R.code}${lag}` : 'Connected, joining…') : waitLong && LOCAL ? `Can't find code ${R.code}. Check that Tin Tread is still open on the computer and this phone is on the same wifi.` : waitLong ? `Can't find code ${R.code}. Open ${INSIDE_CLAUDE ? 'hayjorg.github.io/tintread' : 'this same site'} on the big screen and check the code there.` : `Looking for the big screen with code ${R.code}…`);
  if (ok) R.since = now();
  $('rStat').classList.toggle('good', ok && R.claimed);
}
// aim pad works like a laptop trackpad
let padPt = null;
$('aimPad').addEventListener('pointerdown', e => { padPt = [e.clientX, e.clientY, e.pointerId]; try { $('aimPad').setPointerCapture(e.pointerId); } catch (er) {} });
$('aimPad').addEventListener('pointermove', e => {
  if (!padPt || padPt[2] !== e.pointerId) return;
  const box = $('aimPad').getBoundingClientRect();
  const dx = e.clientX - padPt[0], dy = e.clientY - padPt[1], sp = Math.hypot(dx, dy), k = 0.9 + Math.min(1.6, sp / 14);
  R.x = clamp(R.x + dx / box.width * k * R.sens, 0, 1); R.y = clamp(R.y + dy / box.height * k * R.sens, 0, 1);
  padPt[0] = e.clientX; padPt[1] = e.clientY; sendPad(false);
});
const padUp = () => { padPt = null; };
$('aimPad').addEventListener('pointerup', padUp); $('aimPad').addEventListener('pointercancel', padUp);
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const SHOT_BUZZ = 60; // ms. The 18 ms tick on the press is too short to feel on many phones.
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
  R.mx = dx / m; R.my = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; sendPad(false);
}
const stickUp = () => { stickPt = null; R.mx = R.my = 0; knob.style.transform = ''; sendPad(true); };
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
  sendPad(false);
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
// Time comes from the screen's own refresh clock, so motion is even at 60, 120 or 144 Hz. A slow frame is
// split into small steps instead of slowing the game down.
let lastT = 0;
const MAX_STEP = 1 / 55;
function advance(dt) { const n = Math.max(1, Math.ceil(dt / MAX_STEP)); for (let i = 0; i < n; i++) update(dt / n); }
// If the screen can't keep up (some TV browsers), draw fewer pixels, one step at a time. If that doesn't
// help, the limit is somewhere else, so go back to full sharpness.
const PERF = { n: 0, sum: 0, slow: 0, before: 0, done: false, fps: 0, show: false };
function watchSpeed(ms) {
  if (ms > 250) { PERF.n = PERF.sum = PERF.slow = 0; return; } // tab was in the background
  PERF.n++; PERF.sum += ms; if (ms > 21) PERF.slow++;
  if (PERF.n < 90) return;
  const avg = PERF.sum / PERF.n, slow = PERF.slow / PERF.n; PERF.n = PERF.sum = PERF.slow = 0; PERF.fps = Math.round(1000 / avg);
  if (PERF.show) { $('fps').hidden = false; $('fps').textContent = `${PERF.fps} fps${quality < 1 ? ` · ${Math.round(quality * 100)}% detail` : ''}`; }
  if (PERF.done || G.phase !== 'play' || G.paused) return;
  if (PERF.before && avg > PERF.before * 0.92) { quality = 1; PERF.done = true; resize(); return; }
  if (slow > 0.4 && quality > 0.5) { PERF.before = avg; quality = Math.max(0.5, quality - 0.2); resize(); } else PERF.before = 0;
}
function frame(t) {
  t = t || now(); const ms = lastT ? Math.max(0, t - lastT) : 16; lastT = t;
  if (!document.body.classList.contains('remote')) { watchSpeed(ms); if (ms > 0) advance(Math.min(0.1, ms / 1000)); draw(); }
  requestAnimationFrame(frame);
}
const ro = new ResizeObserver(resize); ro.observe($('stage'));
function boot(data) {
  data = data || {};
  loadLevel(picked); resize(); renderLobby(); renderOverlays();
  if (data.code) roomCode = data.code;
  if (data.phase === 'play' && Number.isInteger(data.level) && data.level < levelCount() && LEVELS[data.level]) { G.lives = data.lives || 4; G.startTime = now(); loadLevel(data.level); setPhase('intro'); }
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
window.__tt = { rtcs, phoneAim, oneEuro, VIEW, R, P, CAM, onCamFix, camWanted, camLayout, loadAimCam, oneFile, pointAt, pointCenter, matFromEuler, matFromQuat, onOrient, enemiesLeft, floorAt, draw, advance, PERF, WORLDS, setTheme, levelCount, worldOf, LETTER, RX, PRESS, net: () => ({ mq: !!(mq && mq.up), rmq: !!(R.mq && R.mq.up), fast: !!(R.mq && R.mq.fast), peerOpen: !!(peer && peer.open), peerId: peer && peer.id, conns: conns.size, connOpen: [...conns].map(c => c.open), rPeer: !!(R.peer && R.peer.open), rConn: !!(R.conn && R.conn.open), rIce: R.conn && R.conn.peerConnection ? R.conn.peerConnection.iceConnectionState : null, lastTv: R.lastTv }), G, LEVELS, TYPES, slots, mouse, keys, loadLevel, update, startGame, fire, trace, aimPlan, explode, layMine, readInput, phones, onPadMsg, makeTank, bfs, W, H, C };
}
