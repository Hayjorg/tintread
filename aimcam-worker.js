/* Reads camera pictures for AimCam off the main thread. */
importScripts('vendor/aruco.js', 'aimcam.js');
const det = new AR.Detector({ dictionaryName: 'ARUCO_MIP_36h12' });
let cv = null, ctx = null;
onmessage = e => {
  const { bmp, L, t } = e.data, t0 = performance.now();
  if (!cv || cv.width !== bmp.width || cv.height !== bmp.height) { cv = new OffscreenCanvas(bmp.width, bmp.height); ctx = cv.getContext('2d', { willReadFrequently: true }); }
  ctx.drawImage(bmp, 0, 0); bmp.close();
  const r = AimCam.locate(det, ctx.getImageData(0, 0, cv.width, cv.height), L);
  postMessage({ x: r.point ? r.point[0] : null, y: r.point ? r.point[1] : null, marks: r.marks, ms: performance.now() - t0, t });
};
