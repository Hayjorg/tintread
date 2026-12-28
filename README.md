# Tin Tread

An original top-down tin-toy tank game for one or two players on one screen. Point to aim, press to fire, drive with a stick or keys, and drop mines. Shells bounce off walls. 30 levels in five worlds: Sandbox, Back garden, Ice rink, Toy factory and Lights out.

Play: https://hayjorg.github.io/tintread/

## Controls
- Mouse or trackpad: point to aim, click to fire, WASD or arrows to drive, Space or right-click for a mine.
- Keyboard only (second player on one laptop): arrows drive, K/L turn the turret, Enter fires, right Shift drops a mine.
- Gamepad: left stick drives, right stick moves the crosshair, RT/A fires, LT/B drops a mine.
- Phone as a pointer: open the site on the phone, tap "Use this phone as a controller", enter the code from the big screen. Point the phone like a TV remote, or drag on the aim pad.

## Adding a level
Levels are text maps at the top of game.js; the comment there lists every letter (walls, crates, pits, ice, belts, doors, enemies). Each world has six levels. `npm test` checks every map and has a bot clear it.

## Files
- index.html, game.js: the game (plain scripts, no build step).
- qrcode.js: qrcode-generator 1.4.4 by Kazuhiko Arase, MIT license.
- peerjs.min.js: PeerJS 1.5.4, MIT license. Phones pair through the free public PeerJS server.
- vendor/aruco.js: js-aruco2 2.0.0 by Damiano Falcioni and Juan Mellado, MIT license (vendor/LICENSE-js-aruco2.txt). Used only for the optional camera aim; pictures stay on the phone.

All art and sound are drawn and synthesized in code.

## Testing
- `tests/smoke.mjs`: checks every level's layout, the game rules (bounces, shell vs shell, mine blasts, co-op), a simulated gamepad, an AI soak and a bot that must clear every level. Run `cd tests && npm install && npx playwright install chromium && npm test`.
- `tests/phone-delay.mjs`: pairs a phone page with a big-screen page on this computer, no internet needed, and times the drive stick from thumb to screen (`npm run phone`).
- `selftest.html` on the live site opens the game and a phone controller side by side, pairs them through the real pairing servers and shows PASS or FAIL.

## How phones pair
Each phone and the big screen meet by a 4-letter code. Controls go over a direct link when the network allows it, and through free public relay servers otherwise (shiftr.io's public broker on the normal web port, with HiveMQ's public broker as a spare), so it works on home, guest and airport wifi as well as mobile data.
