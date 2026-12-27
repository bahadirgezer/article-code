import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES, replay, right, within, worth } from './replay.ts';

const near = { km: 5, half: 7 }, middle = { km: 40, half: 4 }, far = { km: 150, half: 0.3 };

test('each review made the rule stricter, until nothing was named', () => {
  const window = [{ km: 40, half: 4 }, { km: 60, half: 2 }, { km: 90, half: 0.5 }];
  assert.deepEqual(Object.values(RULES).map((rule) => window.filter((t) => rule(t, 5)).length), [2, 1, 0]);
});

test("Chow's rule names everything when silence costs as much as an error, and nothing when it is free", () => {
  for (const t of [near, middle, far]) { assert.ok(worth(1)(t, 5)); assert.ok(!worth(0)(t, 5)); }
  assert.ok(Math.abs(within(1) - 0.6827) < 1e-4 && Math.abs(within(2) - 0.9545) < 1e-4);
  assert.ok(right(far, 5, true) > right(far, 5));                          // with the doubt drawn, more names are true
});

test('a rule that says nothing has no wrong names, so the empty seconds have to be counted too', () => {
  const flight = [{ towns: [near, far], claimed: 5, real: 6 }, { towns: [far], claimed: 5, real: 1 }];
  assert.deepEqual(replay(flight, () => true), { wrong: 2 / 3, empty: 0 });
  assert.deepEqual(replay(flight, () => false), { wrong: 0, empty: 1 });
  assert.deepEqual(replay(flight, RULES.radius), { wrong: 0, empty: 0.5 });
});
