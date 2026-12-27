import test from 'node:test';
import assert from 'node:assert/strict';

test('turning plane: "down" holds through a turn that fools the accelerometer', async () => {
  const { Down } = await import('./down.ts');
  const filter = new Down(), dt = 0.01, g = 9.81, speed = 75, rad = Math.PI / 180;
  // 20 s level, 5 s to roll in to 30°, 60 s of turn, 5 s out, 20 s level, in a smooth (coordinated) turn.
  const bank = (t) => 30 * rad * Math.max(0, Math.min(1, (t - 20) / 5, (90 - t) / 5));
  const wrong = (v, b) => Math.acos(Math.min(1, -v[1] * Math.sin(b) - v[2] * Math.cos(b))) / rad;
  let worst = 0, fooled = 0;
  for (let t = 0; t < 110; t += dt) {
    const b = bank(t), roll = (bank(t + dt) - bank(t - dt)) / (2 * dt), yaw = (-g * Math.tan(b)) / speed;
    const felt = [0, 0, -1 / Math.cos(b)];
    const down = filter.update([roll, yaw * Math.sin(b), yaw * Math.cos(b)], felt, dt);
    worst = Math.max(worst, wrong(down, b));
    fooled = Math.max(fooled, wrong([0, 0, -1], b));
  }
  assert.ok(fooled > 29.9);
  assert.ok(worst < 3, `at worst ${worst.toFixed(1)}°`);
  const missed = filter.update([0, 0, 0], [0, -1, 0], 0.25);               // a few readings lost: it goes on
  assert.ok(missed[2] < -0.9);
  const after = filter.update([0, 0, 0], [0, -1, 0], 5);                   // a long gap: it starts over with what is felt
  assert.deepEqual(after.map((v) => Math.round(v)), [0, -1, 0]);
});

test('turning plane, opened in mid-turn: GPS finds "down" where the accelerometer cannot', async () => {
  const { DownFromGps } = await import('./down.ts');
  const filter = new DownFromGps(), dt = 0.01, g = 9.81, speed = 120, rad = Math.PI / 180, bank = 25 * rad;
  const rate = (-g * Math.tan(bank)) / speed, felt = [0, 0, -1 / Math.cos(bank)];
  const gyro = [0, rate * Math.sin(bank), rate * Math.cos(bank)];
  let down, steps = 0;
  for (let t = 0; t < 30; t += dt) {
    if (steps++ % 100 === 50) filter.fix(t, speed * Math.cos(rate * (t - 1)), speed * Math.sin(rate * (t - 1)));   // a second old
    down = filter.update(t, gyro, felt, dt);
    if (t < 5) assert.equal(down, undefined);
  }
  const wrong = Math.acos(Math.min(1, -down[1] * Math.sin(bank) - down[2] * Math.cos(bank))) / rad;
  assert.ok(wrong < 1, `${wrong.toFixed(2)}° wrong, where the accelerometer is 25°`);
});
