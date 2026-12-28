# PhonePad

Turn phones into point-and-press controllers for any browser game on a big screen, the way a TV remote points. Built for Tin Tread, made to drop into future games.

## Drop it in
```html
<script src="peerjs.min.js"></script>   <!-- optional: fast direct link -->
<script src="phonepad.js"></script>
```
Big screen:
```js
const host = PhonePad.host({
  onJoin: p => console.log('player joined', p.slot),
  onPress: (p, name) => { if (name === 'fire') fireFor(p.slot); },   // runs the moment a press arrives
  onStatus: s => console.log(s)                                       // { relay, direct, players }
});
showCode(host.code);
// each frame: for (const p of host.players.values()) { aimAt(p.slot, p.ax, p.ay); drive(p.slot, p.sx, p.sy); }
```
Phone:
```js
const pad = PhonePad.controller({ code: 'ABCD', slot: 0, onStatus: s => show(s) }); // { connected, route, delayMs }
fireButton.onpointerdown = e => { e.preventDefault(); pad.press('fire'); };
pad.stick(x, y);            // -1..1 drive stick
pad.nudge(dx, dy, w, h);    // trackpad-style aim with acceleration
await pad.tilt();           // point like a TV remote, from a tap; false if the browser sends no orientation data
pad.center();               // while pointing at the middle of the screen
pad.center();               // recenter while pointing at the middle of the screen
```
`p.ax, p.ay` are the filtered aim (0..1); `p.x, p.y` are raw.

## How it stays fast
- Presses are sent the instant they happen and acted on the instant they arrive (`onPress`), not on the next frame.
- Direct phone-to-screen link (WebRTC through PeerJS) when the network allows: about 60 updates a second.
- Backup relay through free public MQTT brokers (shiftr.io on port 443, HiveMQ as a spare), about 12 change-only updates a second, because public relays slow down badly when flooded.
- Everything is sent as absolute state, so lost or doubled messages never break input.
- A one-euro filter on the screen side steadies the aim when still and adds no lag when moving fast.
- Pointing: absolute, like a remote. The aim goes where the phone's top edge points (or its back, when held upright), read from the orientation sensor, so nothing drifts or rolls. center() saves the screen middle; fovX/fovY (default 22 and 14 degrees) set how far you turn to reach the edge. A phone senses where it points, not where it sits in the air, so moving it up and down without turning it does nothing. Flip settings are a safety net.

## Measured (Tin Tread, Dec 28 2026)
- Code path from tap to shell on screen: 32 to 38 ms median before the rework, about 3 ms after (local test, network not included).
- Public relay, live: 943 ms median when sending 30 updates a second, 187 ms after cutting to change-only updates. The direct link on the same wifi is far quicker, so the phone tells players when they are on the relay.

## Files
- `phonepad.js`: the kit (host, controller, tiny MQTT client, one-euro filter).
- `demo.html`: a working demo. Open it on the big screen, and on a phone add `#phone` to the address.
- `peerjs.min.js`: PeerJS 1.5.4, MIT license.

## Camera aim (optional, beta): aimcam.js

A software stand-in for the Wii's sensor bar. The big screen draws four marks (ArUco 36h12, ids 0-3) beside or in the corners of the play area; the phone's back camera finds them and computes exactly where it's aimed (a homography from the marks' corners to screen coordinates, evaluated at the picture's middle). Orientation pointing runs at 60 a second in between, and each camera fix only corrects its offset, so aim stays instant and never drifts.

- Big screen: `AimCam.layout(W, H, roomBeside, roomAbove)` then `AimCam.drawMarks(ctx, layout)`; send the layout to the phone.
- Phone: `AimCam.start(fix => …, { layout: () => layoutFromScreen })` from a tap; returns `{ stop }`. Hold the phone upright, back toward the screen.
- Needs vendor/aruco.js (js-aruco2, MIT). Pictures are read on the phone and never sent anywhere.
- Synthetic tests: 2 to 5 px error on an 880 px wide screen, 10 to 45 ms per picture at 800 px wide. Marks need the screen to fill about a quarter of the picture or more.
