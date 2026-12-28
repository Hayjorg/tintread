# Tin Tread — spec

An original top-down tin-toy tank game for the couch: the game runs on the big screen (TV), and each player aims by pointing. Same genre as classic arena tank games (bouncing shells, mines, varied enemy tanks), but its own name, look, tanks, levels and sounds. Nothing taken from any existing game.

## What players notice
- Title screen, two player slots (mouse/trackpad, keyboard only, gamepad, phone, touch) (solo or co-op with his brother), 30 hand-made levels in five worlds, a level picker, optional looping music, offline download, 4 shared lives.
- Controls like a pointer remote: point to aim the turret, press to fire, stick or d-pad to drive, another button for a mine.
- Inputs per player: mouse + keyboard; gamepad (left stick drive, right stick moves the aim cursor, RT/A fire, LT/B mine); phone as a pointer (gyro aim, on-screen fire, mine and drive stick, paired by room code or QR); touch on the screen itself as a fallback.
- Enemy tanks: Pillbox (still), Prowler (roams), Ricochet (plans bank shots), Comet (fast shells), Sapper (lays mines), Warden (fast, quick shots), Lobber (throws over walls, marks where it lands), Bulwark (armor in front), Overseer (boss: several hits, triple shots, calls for help), Toaster (two shells side by side), Head Chef (boss: triple shots and pies thrown over walls), Sugar Baron (last boss: five shots and donut mines).
- Later worlds add ice (tanks slide), conveyor belts, doors on a timer, reinforcement waves and lights-out levels.
- Themes, switched on the title screen: Food (the main game, 60 levels: breakfast, lunch, dinner, dessert, 15 each, with a different look and different walls every five levels) or Classic toys (30 levels). The first 30 maps are shared; in Food, crates become something shells can eat, ice becomes a spill, and each shared level gets two banana peels. In the food theme, tanks are burgers that squirt sauce, mines are donuts. Cake walls that shells eat in two bites, jelly that bounces a shell for free, frosting that slows tanks, banana peels that make them skid, and hobs that light on a timer.
- Even motion at any refresh rate; slow screens get fewer pixels instead of slow motion. F shows the frame rate.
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
