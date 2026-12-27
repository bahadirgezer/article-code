// How it works, and where it breaks: https://bgezer.com/writing/turning-plane/

type Vec = [number, number, number];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: Vec): Vec => add([0, 0, 0], a, 1 / Math.hypot(...a));
const towards = (a: Vec, b: Vec, part: number) => unit(add(a, add(b, a, -1), part));

/** Keeps "down", in the phone's own axes, through a long turn. */
export class Down {
  private down?: Vec;
  private felt!: Vec;
  private time = 0;      // since it began to listen
  private agreed = 0;    // for how long the two have agreed, in seconds
  private apart = 0;     // and for how long they have not

  /** `gyro` in rad/s with the drift already taken out, `accel` in g with gravity in it, `dt` in seconds: ten readings a
   *  second or more. */
  update(gyro: Vec, accel: Vec, dt: number): Vec {
    // At first, after two seconds without readings, and after two minutes apart (longer than most turns): begin with
    // what is felt.
    if (!this.down || dt > 2 || this.apart > 120) {
      this.time = this.agreed = this.apart = 0;
      return (this.down = this.felt = unit(accel));
    }
    this.time += dt;
    // The gyroscope carries both: what stands still outside turns the other way in here.
    const carry = (v: Vec) => {
      const a = cross(v, gyro);
      return unit(add(add(v, a, dt), cross(a, gyro), (dt * dt) / 2));
    };
    let down = carry(this.down);
    this.felt = towards(carry(this.felt), unit(accel), Math.min(1, dt / 0.5));   // half a second of what is felt

    // For ten seconds what is felt may teach "down". After that, only while the two agree within 3°.
    const angle = (Math.acos(Math.min(1, dot(this.felt, down))) * 180) / Math.PI;
    const agree = this.time < 10 || angle < 3;
    this.agreed = agree ? this.agreed + dt : 0;
    this.apart = agree ? 0 : this.apart + dt;
    if (this.agreed >= 0.5) down = towards(down, this.felt, Math.min(1, dt / 5));
    return (this.down = down);
  }
}

/** "Down" from GPS and the motion sensors, for an app that is opened in the middle of a turn. */
export class DownFromGps {
  private axes: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];   // the phone's axes at the start, seen from the phone now
  private sum: Vec = [0, 0, 0];                              // everything felt so far, along those axes
  private past: { at: number; sum: Vec }[] = [];
  private last?: { at: number; east: number; north: number };
  private pairs: { at: number; felt: Vec; world: Vec }[] = [];
  private down?: Vec;                                        // along those axes too, so it stays put

  /** Every reading, `gyro` and `accel` as for the class above, `time` in seconds. Gives "down" in the phone's axes
   *  of now, or nothing while there is too little to go on. */
  update(time: number, gyro: Vec, accel: Vec, dt: number): Vec | undefined {
    this.axes = this.axes.map((v) => {
      const a = cross(v, gyro);
      return unit(add(add(v, a, dt), cross(a, gyro), (dt * dt) / 2));
    });
    this.sum = add(this.sum, this.axes.map((axis) => dot(axis, accel)) as Vec, dt);
    this.past.push({ at: time, sum: this.sum });
    if (this.past[0].at < time - 10) this.past.shift();
    const { down } = this;
    return down && unit(this.axes.reduce<Vec>((v, axis, i) => add(v, axis, down[i]), [0, 0, 0]));
  }

  /** Every GPS fix, once a second: the speed to the east and to the north, in m/s. */
  fix(time: number, east: number, north: number) {
    const at = time - 1;                                     // the speed is about a second old when it arrives
    const before = this.last;
    this.last = { at, east, north };
    const from = before && this.past.find((p) => p.at >= before.at), to = this.past.find((p) => p.at >= at);
    if (!before || !from || !to || at - before.at > 3) return;
    // Between two fixes, what was felt is gravity less the change of speed. One side is in the phone's axes, the other
    // in east, north and up. With enough pairs of the two, only one attitude fits them all.
    const g = 9.81 * (at - before.at);
    const felt = add([0, 0, 0], add(to.sum, from.sum, -1), 1 / (to.at - from.at));
    this.pairs.push({ at, felt, world: [(before.east - east) / g, (before.north - north) / g, -1] });
    this.pairs = this.pairs.filter((p) => p.at > at - 45);
    if (this.pairs.length < 8) return;

    // Wahba's problem, by Davenport's method: the attitude is the largest eigenvector of a 4 by 4 matrix.
    const K = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    for (const { felt: f, world: w } of this.pairs) {
      const c = cross(f, w), d = dot(f, w);
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) K[i][j] += f[i] * w[j] + w[i] * f[j] - (i === j ? d : 0);
        K[i][3] += c[i]; K[3][i] += c[i];
      }
      K[3][3] += d;
    }
    let q = [0.5, 0.5, 0.5, 0.5];
    for (let n = 0; n < 2000; n++) {
      q = q.map((v, i) => v * this.pairs.length + K[i].reduce((s, k, j) => s + k * q[j], 0));
      const size = Math.hypot(...q);
      q = q.map((v) => v / size);
    }
    const [x, y, z, s] = q;
    this.down = [2 * (s * y - x * z), -2 * (s * x + y * z), 2 * (x * x + y * y) - 1];
  }
}
