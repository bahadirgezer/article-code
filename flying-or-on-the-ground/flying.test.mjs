import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ceiling } from '../continent/ceiling.ts';
import { flying } from './flying.ts';

test('flying: high over the highest ground is flying, and anything else is not said', async () => {
  const fix = { lat: 46.67, lon: 11.16, speed: 80, altitude: 1800, altitudeError: 8, positionError: 10 };
  assert.equal(flying(fix, 'unknown', () => 1700), 'flying');
  assert.equal(flying(fix, 'unknown', () => 1750), 'unknown');             // 42 m clear, once the error is off
  assert.equal(flying(fix, 'unknown', () => undefined), 'unknown');
  const old = { ...fix, altitude: 11000, altitudeError: 300 };            // what iOS may hand over after a flight
  assert.equal(flying(old, 'unknown', () => 300), 'unknown');
  assert.equal(flying(old, 'flying', () => 300), 'flying');
  assert.equal(flying({ ...fix, speed: 0 }, 'unknown', () => 0), 'unknown');   // a tower
  assert.equal(flying(fix, 'flying', () => 2400), 'flying');               // it remembers
  assert.equal(flying({ ...fix, speed: 0 }, 'flying', () => 2400), 'unknown');
  for (const unknown of [{ positionError: NaN }, { positionError: -1 }, { altitudeError: -1 }, { speed: -1 }]) {   // as iOS sends them
    assert.equal(flying({ ...fix, ...unknown }, 'unknown', () => 300), 'unknown');
    assert.equal(flying({ ...fix, ...unknown }, 'flying', () => 2400), 'flying');
  }
  const row = Math.floor(46.67 * 64);                                      // a high square within reach counts
  assert.equal(flying({ ...fix, positionError: 3000 }, 'unknown', (r) => (r === row + 1 ? 2000 : 300)), 'unknown');
});

test('flying: the example in the README, with the real heights', async () => {
  const bytes = readFileSync(new URL('../continent/highest-ground.avh', import.meta.url));
  const file = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
  const ask = async (fix, before = 'unknown') => {
    const row = Math.floor(fix.lat * 64), col = Math.floor(fix.lon * 64), near = new Map();
    for (const r of [row - 1, row, row + 1]) for (const c of [col - 1, col, col + 1]) {
      near.set(`${r} ${c}`, await ceiling(file, (r + 0.5) / 64, (c + 0.5) / 64));
    }
    return flying(fix, before, (r, c) => near.get(`${r} ${c}`));
  };
  const amsterdam = { lat: 52.37, lon: 4.9, speed: 80, altitude: 900, altitudeError: 8, positionError: 10 };
  assert.equal(await ask(amsterdam), 'flying');
  assert.equal(await ask({ ...amsterdam, altitude: 100 }), 'unknown');
  assert.equal(await ask({ ...amsterdam, lat: 46.8389, lon: 11.3203, altitude: 2094 }), 'unknown');   // on the Jaufen Pass
  assert.equal(await ask({ ...amsterdam, lat: 55.7558, lon: 37.6173 }), 'unknown');                    // Moscow isn't in the file
});
