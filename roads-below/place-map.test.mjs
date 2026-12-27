import test from 'node:test';
import assert from 'node:assert/strict';

test('roads below: the best fit finds how a drawn photo was turned', async () => {
  const { placeMap, turned } = await import('./place-map.ts');
  // Roads that wander over flat land 1,000 m below, seen by a camera that looks east and 15° down.
  const map = Array.from({ length: 26 }, (_, k) => {
    let e = 1500 + ((k * 737) % 6000), n = -3500 + ((k * 1291) % 7000), way = k * 1.9;
    return { wide: 14, at: Array.from({ length: 40 }, (_, i) => { way += 0.25 * Math.sin(i * 0.7 + k * 2.3); e += 90 * Math.cos(way); n += 90 * Math.sin(way); return [e, n, -1000]; }) };
  });
  const s = Math.sin(15 * Math.PI / 180), c = Math.cos(15 * Math.PI / 180), w = 540, h = 432, shot = { w, h, f: 640, cx: 270, cy: 216, R: [0, s, -c, -1, 0, 0, 0, c, s] };
  const truth = [-6.3, 1.4, 1.5], R = turned(shot.R, truth), grey = new Float32Array(w * h);
  let seed = 7;
  for (let i = 0; i < grey.length; i++) { seed = (seed * 16807) % 2147483647; grey[i] = 96 + 10 * (seed / 2147483647) + 18 * Math.sin((i % w) / 37) * Math.cos(i / w / 29); }
  for (const { at } of map) for (let i = 1; i < at.length; i++) for (let t = 0; t < 1; t += 0.02) {
    const [e, n, u] = at[i].map((v, k) => at[i - 1][k] + (v - at[i - 1][k]) * t), away = -(R[2] * e + R[5] * n + R[8] * u);
    const x = Math.round(270 + (640 * (R[0] * e + R[3] * n + R[6] * u)) / away), y = Math.round(216 - (640 * (R[1] * e + R[4] * n + R[7] * u)) / away);
    if (away > 0 && x > 0 && y > 0 && x < w - 1 && y < h - 1) for (const d of [0, 1, w, w + 1]) grey[y * w + x + d] = 135;
  }
  const found = placeMap(grey, map, shot);
  assert.ok(found.every((v, k) => Math.abs(v - truth[k]) < [0.15, 0.15, 0.4][k]), found.join());
});
