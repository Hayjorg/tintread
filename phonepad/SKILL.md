---
name: phone-pointer-controls
description: Use when building or tuning a browser game (or any big-screen app) that players control by pointing and pressing on their phones like a TV remote, including co-op on one screen, or when phone controls feel slow, laggy or imprecise.
---

# Phone pointer controls

Phones as point-and-press controllers for a game on a laptop or TV, with response time first.

## Start from the kit
Copy `phone-pointer/` (PhonePad: `phonepad.js`, `peerjs.min.js`, `README.md`, `demo.html`) into the game. Host on the big screen, controller on the phone, paired by a 4-letter code and a QR code. Host the game on a normal site (GitHub Pages), not inside a sandboxed page, because pairing needs open network access.

## Latency budget (aim: under 50 ms on the same wifi)
- Phone: send the press inside its own touch handler. No send timer between the tap and the network.
- Network: direct link first (same wifi, about 5 to 30 ms). The public relay is the backup (100 to 300 ms when not flooded).
- Screen: act on the press when the message arrives (fire, haptic and sound right away). Never wait for the next frame.
- Movement: the player's tank or avatar must react on the same frame. Quick turning, and moving while turning.

## Rules that matter
1. Send absolute state (aim x, y, stick, press counters). Never send "pressed" or "released" events that can be lost.
2. Direct link at about 60 Hz. Public relay at about 12 Hz, change-only, with a 1-second heartbeat. Flooding a public relay pushes delay from about 200 ms to about 1 s.
3. Filter aim on the screen side with a one-euro filter (min cutoff about 1.2, beta about 0.02). Never use a plain lerp, which always lags.
4. Pointing aim: absolute, never integrate the gyro (that feels like a marble rolling). Read orientation (RelativeOrientationSensor quaternion, else deviceorientation as R = Rz(alpha)·Rx(beta)·Ry(gamma)), take the phone's top-edge vector in world space (or its back when held upright), turn it into heading and pitch, subtract the angles saved by Center, and map with a field of view (about ±22° across, ±14° up and down). Wrap heading at ±180°. Smooth only the final position, lightly (One Euro on the big screen). Keep Flip buttons. Tell players a phone senses where it points, not where it sits, so moving it up and down without turning does nothing.
5. Show the measured delay and the route (direct or relay) on the phone, and suggest the same wifi when on the relay.
6. Feedback on every press: a button flash and a vibration on the phone, plus sound and screen effects on the big screen.
7. Fall back gracefully. If a player's controller isn't connected, let Player 1 use the mouse and keys.

## Tuning steps
1. Measure first. Time a press on the phone against its arrival on the screen (`selftest.html` in Tin Tread does this, and it works in background tabs).
2. Fix the code path (send at once, act at once), then the network path (direct first, slower relay), then the feel (filter, curve, turning speed).
3. Measure again and write before and after numbers in the PR.

## Test checklist
- [ ] Two phones pair as Player 1 and 2 at once, on separate devices and in separate tabs.
- [ ] A phone that reloads rejoins its slot. A player who joins mid-level gets a character right away.
- [ ] Presses arrive in under 50 ms on the direct link, and under 300 ms on the relay with `relayonly`.
- [ ] Aim holds steady when the phone is still, and doesn't drift with tilt on after Center.
- [ ] The game still works with no phone (mouse, keys, gamepad).
- [ ] The live self-test page passes on the real site before you tell the players.
