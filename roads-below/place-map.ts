// How it works, and where it breaks: https://bgezer.com/writing/roads-below/

export type Vec = [number, number, number];
/** A photo: its size and its lens in pixels, y down. `R` is how the phone believes it was held: the camera's right,
 *  up and backwards as columns, written in east, north and up, row by row. */
export interface Shot { w: number; h: number; f: number; cx: number; cy: number; R: number[] }
/** A road, railway or river: how wide it is, and its bends, in metres east, north and up of the camera. */
export interface Road { wide: number; at: Vec[] }

const DEG = Math.PI / 180, WAYS = 6;
/** The step across a line, for each of the 6 directions a line can run in, 30° apart. */
const SIDE = Array.from({ length: WAYS }, (_, k) => [-Math.sin(k * 30 * DEG), Math.cos(k * 30 * DEG)]);

/** What a photo holds, in square cells: for each direction, how much more of a thin line there is in a cell than in
 *  the cells around it. */
export interface Lines { cell: number; across: number; down: number; ways: Float32Array[] }

/** The mean round each cell, `reach` to each side. With `bell` the near ones count more. */
function smooth(a: Float32Array, w: number, h: number, reach: number, bell = 0): Float32Array {
  const weigh = (d: number) => (bell ? Math.exp(-(d ** 2) / (2 * bell ** 2)) : 1);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, i) => weigh(i - reach)), all = weights.reduce((sum, v) => sum + v);
  const inside = (v: number, n: number) => Math.max(0, Math.min(n - 1, v));
  const pass = (from: Float32Array, dx: number, dy: number) => from.map((_, i) => {
    const x = i % w, y = (i - x) / w;
    let sum = 0;
    for (let j = -reach; j <= reach; j++) sum += weights[j + reach] * from[inside(y + j * dy, h) * w + inside(x + j * dx, w)];
    return sum / all;
  });
  return pass(pass(a, 1, 0), 0, 1);
}

/** A road is a thin stripe, lighter or darker than both its sides: the brightness bends sharply across it, hardly
 *  along it, and has no slope in the middle. The edge of a field does have a slope there, and scores about half. */
export function findLines(grey: Float32Array, w: number, h: number, cell = 6, blur = 1.5): Lines {
  const g = smooth(grey, w, h, 6, blur), across = Math.floor(w / cell), down = Math.floor(h / cell), q = blur * blur;
  const ways = SIDE.map(() => new Float32Array(across * down)), busy = new Float32Array(across * down);
  for (let y = 1; y < Math.min(h - 1, down * cell); y++) for (let x = 1; x < Math.min(w - 1, across * cell); x++) {
    const i = y * w + x;
    const gx = (blur * (g[i + 1] - g[i - 1])) / 2, gy = (blur * (g[i + w] - g[i - w])) / 2;                    // the slope
    const xx = q * (g[i - 1] - 2 * g[i] + g[i + 1]), yy = q * (g[i - w] - 2 * g[i] + g[i + w]);              // the bend
    const xy = (q * (g[i + w + 1] - g[i + w - 1] - g[i - w + 1] + g[i - w - 1])) / 4;
    // A pixel counts in its own cell and in the nearest ones beside it.
    const right = Math.round(x / cell), foot = Math.round(y / cell);
    let most = 0;
    for (let k = 0; k < WAYS; k++) {
      const [nx, ny] = SIDE[k], over = nx * nx * xx + 2 * nx * ny * xy + ny * ny * yy, along = xx + yy - over;
      const line = Math.abs(over) - Math.abs(along) / 2 - Math.abs(nx * gx + ny * gy);
      most = Math.max(most, line);
      for (let v = Math.max(0, foot - 1); v <= Math.min(down - 1, foot); v++) {
        for (let u = Math.max(0, right - 1); u <= Math.min(across - 1, right); u++) {
          if (line > ways[k][v * across + u]) ways[k][v * across + u] = line;
        }
      }
    }
    busy[Math.floor(y / cell) * across + Math.floor(x / cell)] += (most * most) / (cell * cell);
  }
  // Against how busy the photo is there, at most 4 times, and less what the cells around have: a town full of lines
  // must not outscore one road through a field.
  const usual = smooth(busy, across, down, Math.round(18 / cell)).map((v) => Math.sqrt(v + 1));
  const stands = (line: Float32Array) => {
    const s = line.map((v, c) => Math.min(4, v / usual[c])), around = smooth(s, across, down, Math.round(30 / cell));
    return s.map((v, c) => v - around[c]);
  };
  return { cell, across, down, ways: ways.map(stands) };
}

/** The phone turned `yaw`, `pitch` and `roll` degrees from how it believes it was held. */
export function turned(R: number[], [yaw, pitch, roll]: Vec): number[] {
  const times = (a: number[], b: number[]) =>
    [0, 3, 6].flatMap((r) => [0, 1, 2].map((k) => a[r] * b[k] + a[r + 1] * b[k + 3] + a[r + 2] * b[k + 6]));
  const [sy, sp, sr] = [yaw, -pitch, roll].map((v) => Math.sin(v * DEG));
  const [cy, cp, cr] = [yaw, -pitch, roll].map((v) => Math.cos(v * DEG));
  const about = times([1, 0, 0, 0, cp, -sp, 0, sp, cp], [cr, -sr, 0, sr, cr, 0, 0, 0, 1]);
  return times(times([cy, -sy, 0, sy, cy, 0, 0, 0, 1], R), about);
}

/** The map as points about 5 pixels apart, only where the camera could see it. Four numbers each: metres east, north
 *  and up of the camera, and which of the 6 directions the line runs in there, in the photo. */
export function pointsOf(map: Road[], { w, h, f, cx, cy, R }: Shot): Float32Array {
  const out: number[] = [], room = f * Math.tan(18 * DEG), [xe, ye, ze, xn, yn, zn, xu, yu, zu] = R;
  const see = (e: number, n: number, u: number) => {
    const away = -(ze * e + zn * n + zu * u);
    return away < 1 ? undefined : [cx + (f * (xe * e + xn * n + xu * u)) / away, cy - (f * (ye * e + yn * n + yu * u)) / away];
  };
  for (const { wide, at } of map) for (let i = 1, last = [1e9, 0]; i < at.length; i++) {
    const [a, b] = [at[i - 1], at[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const de = (b[0] - a[0]) / long, dn = (b[1] - a[1]) / long, du = (b[2] - a[2]) / long;
    for (let m = 0; m < long; m += 25) {
      const e = a[0] + de * m, n = a[1] + dn * m, u = a[2] + du * m;
      if (-u < Math.hypot(e, n) * Math.tan(4 * DEG)) continue;                    // too near the horizon to be seen
      const p = see(e, n, u), ahead = see(e + de * 10, n + dn * 10, u), edge = see(e + dn * wide, n - de * wide, u);
      if (!p || !ahead || !edge || Math.hypot(p[0] - last[0], p[1] - last[1]) < 5) continue;
      if (p[0] < -room || p[0] > w + room || p[1] < -room || p[1] > h + room) continue;      // out of the picture
      const dx = ahead[0] - p[0], dy = ahead[1] - p[1];
      const pixels = Math.abs((edge[0] - p[0]) * dy - (edge[1] - p[1]) * dx) / Math.hypot(dx, dy);
      if (!(pixels > 0.4)) continue;                                              // too thin to be seen
      out.push(e, n, u, (Math.round(Math.atan2(dy, dx) / (30 * DEG)) + WAYS) % WAYS);
      last = p;
    }
  }
  return Float32Array.from(out);
}

/** How well the map lies on the photo's lines with the phone held like `R`: what lies under its points, added up. */
export function score(points: Float32Array, lines: Lines, { f, cx, cy }: Shot, R: number[]): number {
  const { cell, across, down, ways } = lines, [xe, ye, ze, xn, yn, zn, xu, yu, zu] = R;
  let sum = 0, inside = 0;
  for (let i = 0; i < points.length; i += 4) {
    const e = points[i], n = points[i + 1], u = points[i + 2], away = -(ze * e + zn * n + zu * u) * cell;
    if (away <= 0) continue;
    const x = Math.floor(cx / cell + (f * (xe * e + xn * n + xu * u)) / away);
    const y = Math.floor(cy / cell - (f * (ye * e + yn * n + yu * u)) / away);
    if (x >= 0 && y >= 0 && x < across && y < down) { sum += ways[points[i + 3]][y * across + x]; inside++; }
  }
  return sum / Math.sqrt(Math.max(inside, points.length / 40));                   // by luck alone it grows like this
}

/** Every way the phone could have been held, this far round `middle`, in steps of this many degrees. */
export function everyWay(middle: Vec, reach: Vec, step: Vec): Vec[] {
  const [yaw, pitch, roll] = middle.map((m, k) => {
    const n = Math.round(reach[k] / step[k]);
    return Array.from({ length: 2 * n + 1 }, (_, i) => m + (i - n) * step[k]);
  });
  return yaw.flatMap((y) => pitch.flatMap((p) => roll.map((r): Vec => [y, p, r])));
}

/** How far the phone's own idea of how it was held is from the truth: yaw, pitch and roll, in degrees. */
export function placeMap(grey: Float32Array, map: Road[], shot: Shot): Vec {
  const points = pointsOf(map, shot);
  const best = (lines: Lines, ways: Vec[]) => {
    const scores = ways.map((way) => score(points, lines, shot, turned(shot.R, way)));
    return ways[scores.reduce((top, s, i) => (s > scores[top] ? i : top), 0)];
  };
  const near = best(findLines(grey, shot.w, shot.h), everyWay([0, 0, 0], [16, 3.2, 2.5], [0.27, 0.27, 0.5]));      // 32,725
  return best(findLines(grey, shot.w, shot.h, 2), everyWay(near, [0.36, 0.36, 0.5], [0.09, 0.09, 0.25]));          // finer, round it
}
