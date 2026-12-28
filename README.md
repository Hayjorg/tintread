# Tin Tread

An original top-down tin-toy tank game for one or two players on one screen. Point to aim, press to fire, drive with a stick or keys, and drop mines. Shells bounce off walls. 30 levels in five worlds: Sandbox, Back garden, Ice rink, Toy factory and Lights out. That is the classic look, picked on the title screen. The main game is the food theme: 60 levels in four meals of 15 (breakfast, lunch, dinner, dessert), with burger tanks, sauce shells, walls you can eat through, slippery spills and banana peels. Its first 30 levels use the classic maps.

Play: https://hayjorg.github.io/tintread/

## Controls
- Mouse or trackpad: point to aim, click to fire, WASD or arrows to drive, Space or right-click for a mine.
- Keyboard only (second player on one laptop): arrows drive, K/L turn the turret, Enter fires, right Shift drops a mine.
- Gamepad: left stick drives, right stick moves the crosshair, RT/A fires, LT/B drops a mine.
- Phone as a pointer: open the site on the phone, tap "Use this phone as a controller", enter the code from the big screen. Point the phone like a TV remote, or drag on the aim pad.

## Adding a level
Levels are text maps at the top of game.js; the comment there lists every letter (walls, crates, pits, ice, belts, doors, cake, jelly, frosting, banana peels, hobs, enemies). The first 30 maps are shared by both themes; maps 31 to 60 are only in the food theme. `npm test` checks every map and has a bot clear it.

## Play offline
The Play offline button on the title screen has three ways:
- **Mac or Windows download, with phones**: a small program (`offline/`) with the whole game inside. It serves the game to the computer's browser and passes messages from phones on the same wifi or hotspot. No internet is used. Tin Tread isn't signed with a paid developer account, so the first launch needs Open Anyway (Mac) or Run anyway (Windows); the note in the zip explains it. Pointing the phone and camera aim need a secure page, so the phone shows a certificate warning once.
- **One file**: the page packs itself into `tin-tread.html`. Mouse, keys and gamepad. Phones only pair with it when there is internet.
- **The website itself**: `sw.js` keeps a copy in the browser, so the site opens without internet after one visit. Added to a phone's home screen, it plays there with touch.

## Files
- index.html, game.js: the game (plain scripts, no build step).
- sw.js, manifest.webmanifest, icons/: offline copy and home-screen app. A new game file must be added to the list in sw.js.
- offline/: the downloadable program (Go, no dependencies). `offline/build.sh` builds it, and `.github/workflows/offline.yml` publishes it from main to the `offline` release.
- fonts/: Bungee and Rubik, SIL Open Font License.
- qrcode.js: qrcode-generator 1.4.4 by Kazuhiko Arase, MIT license.
- peerjs.min.js: PeerJS 1.5.4, MIT license. Phones pair through the free public PeerJS server.
- vendor/aruco.js: js-aruco2 2.0.0 by Damiano Falcioni and Juan Mellado, MIT license (vendor/LICENSE-js-aruco2.txt). Used only for the optional camera aim; pictures stay on the phone.

All art and sound are drawn and synthesized in code.

## Testing
- `tests/smoke.mjs`: checks every level's layout, the game rules (bounces, shell vs shell, mine blasts, co-op), a simulated gamepad, an AI soak and a bot that must clear every level. Run `cd tests && npm install && npx playwright install chromium && npm test`.
- `tests/phone-delay.mjs`: pairs a phone page with a big-screen page on this computer, no internet needed, and times the drive stick from thumb to screen (`npm run phone`).
- `tests/vibration.mjs`: two phones; only the shooter's phone kicks, once per real shot (`npm run vibration`).
- `tests/offline-site.mjs`: the site and the one-file version with no internet. `tests/offline-phones.mjs path/to/program`: two phones on the downloadable program with no internet.
- `selftest.html` on the live site opens the game and a phone controller side by side, pairs them through the real pairing servers and shows PASS or FAIL.

## How phones pair
Each phone and the big screen meet by a 4-letter code. Controls go over a direct link when the network allows it, and through free public relay servers otherwise (shiftr.io's public broker on the normal web port, with HiveMQ's public broker as a spare), so it works on home, guest and airport wifi as well as mobile data.
