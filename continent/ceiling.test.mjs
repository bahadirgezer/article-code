import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bytes = readFileSync(new URL('./highest-ground.avh', import.meta.url));
const file = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);

test('continent: the reader finds the summits, and knows what it does not know', async () => {
  const { ceiling } = await import('./ceiling.ts');
  assert.equal(await ceiling(file, 45.8326, 6.8652), 4875);                 // Mont Blanc
  assert.equal(await ceiling(file, 63.069, -151.0063), 6250);               // Denali
  assert.equal(await ceiling(file, 40.0859, 22.3583), 2975);                // Olympus
  assert.equal(await ceiling(file, 52.37, 4.9), 75);                        // Amsterdam: the byte of the sea
  assert.equal(await ceiling(file, 46.68, 11.12), 750);                     // where both figures begin, near Merano
  assert.equal(await ceiling(file, 46.8389, 11.3203), 2275);                // Jaufen Pass, where the first one goes: a car can be at 1,800 m there
  assert.equal(await ceiling(file, 0, 0), undefined);
  assert.equal(await ceiling(file, 55.7558, 37.6173), undefined);           // Moscow
  const first = [64, 64 + 12 * 3068].map((at) => [bytes.readInt16LE(at), bytes.readInt16LE(at + 2)]);
  for (const [south, west] of first) await ceiling(file, south + 0.5, west + 0.5);   // both ends of the index can be found
});

test('continent: what is stored is never under the ground, and at most 85 m over it', async () => {
  const { stored } = await import('./ceiling.ts');
  for (let m = -10; m < 6200; m += 0.7) { const over = stored([m, m - 40]) * 25 - m; assert.ok(over >= 60 && over < 85.01, `${m}: ${over}`); }
});
