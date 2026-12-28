# Tin Tread — spec

An original top-down tin-toy tank game for the couch: the game runs on the big screen (TV), and each player aims by pointing. Same genre as classic arena tank games (bouncing shells, mines, varied enemy tanks), but its own name, look, tanks, levels and sounds. Nothing taken from any existing game.

## What players notice
- Title screen, two player slots (mouse/trackpad, keyboard only, gamepad, phone, touch) (solo or co-op with his brother), 12 hand-made levels, optional looping music, offline download, 4 shared lives.
- Controls like a pointer remote: point to aim the turret, press to fire, stick or d-pad to drive, another button for a mine.
- Inputs per player: mouse + keyboard; gamepad (left stick drive, right stick moves the aim cursor, RT/A fire, LT/B mine); phone as a pointer (gyro aim, on-screen fire, mine and drive stick, paired by room code or QR); touch on the screen itself as a fallback.
- Enemy tanks: Pillbox (still), Prowler (roams), Ricochet (plans bank shots), Comet (fast shells), Sapper (lays mines), Warden (boss: fast, triple shots).
- Shells bounce off walls, cancel each other, set off mines. Mines blast crates, tanks and shells.
- Synth sound effects made in the page (no files).

## Out of scope (first round)
- Online play between houses; level editor; saved high scores across devices.

## Done when
- [x] Page loads and the title screen draws with no script errors (headless test).
- [x] Mouse aim + click fire + WASD drive works in a scripted headless run.
- [x] Shell bounce count, shell vs shell, mine blast and level clear pass logic tests.
- [x] Every level parses to 22x16, has a P1 spawn, a P2 spawn and at least one enemy, and every enemy is reachable by a shell path.
- [x] Co-op: two players spawn, either can clear the level, the level restarts only when both are down.
- [x] Gamepad and phone modes are coded and degrade cleanly when missing (phone pairing needs real devices: untested here).
- [x] Published as a private Claude page with room + motion declared.
