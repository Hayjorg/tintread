import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const pg = await b.newPage(); pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log('console', m.text()));
await pg.goto('http://127.0.0.1:8080/camtest.html');
console.log(JSON.stringify(await pg.evaluate(async () => {
  const W = 800, H = 450, sw = 300, sh = sw * 640 / 880, x0 = 260, y0 = 100;
  const q = [[x0, y0], [x0 + sw, y0 + 6], [x0 + sw - 4, y0 + sh], [x0, y0 + sh - 5]];
  const { img, inv } = render(screenImage(), quadH(q), W, H, 14);
  const bmp = await createImageBitmap(img);
  const wk = new Worker('aimcam-worker.js');
  const res = await new Promise(r => { wk.onmessage = e => r(e.data); wk.postMessage({ bmp, L: AimCam.LAYOUT, t: performance.now() }, [bmp]); });
  const [tu, tv] = AimCam.apply(inv, W / 2, H / 2);
  return { worker: res, errPx: res.x != null ? +Math.hypot(res.x * 880 - tu, res.y * 640 - tv).toFixed(1) : null };
})));
await b.close();
