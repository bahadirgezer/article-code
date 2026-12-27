# Detect that a phone is flying, offline, from GPS altitude

GPS alone can't tell a plane from a car on a mountain pass. [`flying.ts`](flying.ts) compares the altitude with the highest ground nearby: a moving phone more than 110 m above that is flying. Anything else is `unknown`, never "on the ground". Once it says `flying`, it says so until the phone stops.

`highest` gives the stored number of a square of 1.7 km, at once and not as a promise. For Europe and the US, the numbers are in the [3.6 MB file next door](../continent/). Read the squares around you first:

```ts
const row = Math.floor(fix.lat * 64), col = Math.floor(fix.lon * 64), near = new Map();
for (const r of [row - 1, row, row + 1]) for (const c of [col - 1, col, col + 1]) {
  near.set(`${r} ${c}`, await ceiling(file, (r + 0.5) / 64, (c + 0.5) / 64));
}
const state = flying(fix, before, (r, c) => near.get(`${r} ${c}`));   // 'flying' or 'unknown'
```

- **The altitude is above sea level**, not above the ellipsoid. That is `CLLocation.altitude` on iOS and `getMslAltitudeMeters()` on Android.
- **It needs** a speed of 3 m/s and an altitude that GPS is sure of to 15 m. With a worse reading it repeats what it said before.
- **One bad reading is remembered** until the phone stops, so ask for two clear ones in a row.
- **Not tried** on a mountain pass, or in a train faster than 160 km/h. A few sharp summits stand higher than the file says.

The whole story, with figures to play with: <https://bgezer.com/writing/flying-or-on-the-ground/>
