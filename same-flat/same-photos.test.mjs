import test from 'node:test';
import assert from 'node:assert/strict';

test('same flat: a photo is itself at another size, and not its mirror image', async () => {
  const { fingerprint, samePicture, sameSet } = await import('./same-photos.ts');
  const photo = (w, h, n, flip = false) => Uint8Array.from({ length: w * h }, (_, i) => {
    const x = (((flip ? w - 1 - (i % w) : i % w) + 0.5) / w) * 6, y = ((Math.floor(i / w) + 0.5) / h) * 5;
    return 127 + 60 * Math.sin(x * (1 + n * 0.37) + n) + 60 * Math.cos(y * (1.3 + n * 0.21) + x * 0.5);
  });
  const print = (w, h, n, flip) => fingerprint(photo(w, h, n, flip), w, h);
  assert.equal(print(360, 270, 1).length, 128);
  assert.ok(samePicture(print(360, 270, 1), print(900, 675, 1)));
  assert.ok(!samePicture(print(360, 270, 1), print(360, 270, 1, true)));
  const ours = [1, 2, 3, 4, 5].map((n) => print(360, 270, n)), theirs = [5, 3, 1, 2, 4].map((n) => print(500, 375, n));
  assert.ok(sameSet(ours, theirs));
  assert.ok(!sameSet(ours, [...theirs.slice(0, 3), print(360, 270, 8, true), print(360, 270, 9, true)]));
});
