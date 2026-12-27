import test from 'node:test';
import assert from 'node:assert/strict';

test('sun as a compass: the sun is where JPL Horizons puts it, and one real picture gives its heading error', async () => {
  const { sun, headingError } = await import('./sun.ts');
  for (const [when, lat, lon, bearing, height] of [      // apparent, without the air's bending
    ['2026-10-09T14:20:00Z', 41, 29, 249.799027, 12.557536],
    ['2027-06-21T02:00:00Z', 64.1, -21.9, 7.048777, -2.259925],
    ['2028-03-20T04:00:00Z', 1.35, 103.8, 94.044848, 71.904167],
    ['2026-12-21T22:30:00Z', -33.9, 151.2, 90.579395, 44.619902],
    ['2030-09-01T15:00:00Z', -0.2, -78.5, 75.242312, 55.601639],
    ['2027-02-10T08:30:00Z', 50.9, 4.5, 129.444576, 10.786761],
  ]) {
    const s = sun(new Date(when), lat, lon);
    assert.ok(Math.abs(s.height - height) < 0.006, `${when}: ${s.height}`);
    assert.ok(Math.abs(s.bearing - bearing) * Math.cos(height * Math.PI / 180) < 0.006, `${when}: ${s.bearing}`);
  }
  const s = sun(new Date('2026-10-09T14:19:10.95Z'), 41.21972, 29.76926), glare = { x: 537.26, y: 596.97, radius: 66.2 };
  const picture = { focal: 1278.39, cx: 539.14, cy: 968.79, shutter: 0.000018,
    held: [[-0.317734, -0.079679, 0.944826], [0.946444, 0.033624, 0.321113], [-0.057355, 0.996253, 0.064728]] };
  const { error, doubt } = headingError(picture, glare, s);
  assert.ok(Math.abs(error - 1.93) < 0.01, `${error}`);
  assert.ok(Math.abs(doubt - 0.26) < 0.01, `${doubt}`);
  assert.equal(headingError({ ...picture, shutter: 1 / 56 }, glare, s), undefined);                       // a lamp
  assert.equal(headingError(picture, { ...glare, radius: 20 }, s), undefined);                            // a spark
  assert.equal(headingError(picture, { ...glare, x: 100 }, s), undefined);                                // not where it should be
  // Turn the phone by any amount about straight up, and that is what comes back.
  const turn = 5 * Math.PI / 180, [e, n, u] = picture.held;
  const held = [e.map((v, i) => v * Math.cos(turn) + n[i] * Math.sin(turn)), n.map((v, i) => n[i] * Math.cos(turn) - e[i] * Math.sin(turn)), u];
  assert.ok(Math.abs(headingError({ ...picture, held }, glare, s).error - error - 5) < 1e-6);
  // A phone that is 1° wrong about down, whichever way: put right by the sun, it draws a town on the horizon off by up to the doubt's part for that.
  const about = ([x, y], deg, m) => {                                             // turned by deg about a level axis, or about up without one
    const [c, q, z] = [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180), x === undefined], k = 1 - c;
    const by = z ? [[c, -q, 0], [q, c, 0], [0, 0, 1]] : [[c + x * x * k, x * y * k, y * q], [x * y * k, c + y * y * k, -x * q], [-y * q, x * q, c]];
    return by.map((row) => [0, 1, 2].map((i) => row.reduce((sum, v, j) => sum + v * m[j][i], 0)));
  };
  const truth = about([], error, picture.held), town = [Math.sin(250 * Math.PI / 180), Math.cos(250 * Math.PI / 180), 0], seen = [0, 1, 2].map((i) => town.reduce((sum, v, j) => sum + v * truth[j][i], 0));
  let worst = 0;
  for (let way = 0; way < 360; way += 10) {
    const held = about([Math.cos(way * Math.PI / 180), Math.sin(way * Math.PI / 180)], 1, truth), found = headingError({ ...picture, held }, glare, s);
    const [e, n] = about([], found.error, held).map((row) => row.reduce((sum, v, i) => sum + v * seen[i], 0));
    worst = Math.max(worst, Math.abs(Math.atan2(e, n) * 180 / Math.PI + 360 - 250));
  }
  assert.ok(Math.abs(worst - Math.tan(s.height * Math.PI / 180)) < 0.02, `${worst}`);
  assert.ok(worst < doubt);
});
