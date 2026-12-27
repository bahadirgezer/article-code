// How it works, and where it breaks: https://bgezer.com/writing/sun-compass/

const RAD = Math.PI / 180;
const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180;

export interface Direction { bearing: number; height: number }     // from true north, and above the horizon, in degrees

/** Where the sun is: NOAA's formulae, after Meeus. The air's bending is left out: it lifts the sun and does not turn it. */
export function sun(when: Date, latitude: number, longitude: number): Direction {
  const days = when.getTime() / 86_400_000 - 10_957.5, t = days / 36_525;      // since noon on 1 January 2000
  const mean = 280.46646 + t * (36_000.76983 + t * 0.0003032);
  const round = (357.52911 + t * (35_999.05029 - t * 0.0001537)) * RAD;
  const uneven = Math.sin(round) * (1.914602 - t * 0.004817) + Math.sin(2 * round) * 0.019993 + Math.sin(3 * round) * 0.000289;
  const node = (125.04 - 1_934.136 * t) * RAD;
  const along = (mean + uneven - 0.00569 - 0.00478 * Math.sin(node)) * RAD;    // how far along its yearly path
  const tilt = (23.4392911 - 0.0130042 * t + 0.00256 * Math.cos(node)) * RAD;  // of the Earth's axis
  const declination = Math.asin(Math.sin(tilt) * Math.sin(along));
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along));
  const hour = (280.46061837 + 360.98564736629 * days + longitude) * RAD - ascension, lat = latitude * RAD;
  const east = -Math.cos(declination) * Math.sin(hour);
  const north = Math.sin(declination) * Math.cos(lat) - Math.cos(declination) * Math.sin(lat) * Math.cos(hour);
  const up = Math.sin(declination) * Math.sin(lat) + Math.cos(declination) * Math.cos(lat) * Math.cos(hour);
  return { bearing: (Math.atan2(east, north) / RAD + 360) % 360, height: Math.asin(up) / RAD };
}

/** A picture, in pixels, y down. `held` is how the phone believes it was held: the camera's right, up and backwards
 *  as columns, written in east, north and up. */
export interface Picture { focal: number; cx: number; cy: number; held: number[][]; shutter: number }
/** The largest patch that burnt out: its middle, and the radius of a circle of its size. To be left out before this: one
 *  that touches the picture's edge, that has a rival half its size, or that isn't flat white. */
export interface Glare { x: number; y: number; radius: number }

/** Where the phone believes this pixel looks. */
function looks({ focal, cx, cy, held }: Picture, x: number, y: number): Direction {
  const [e, n, u] = held.map(([right, up, back]) => right * (x - cx) + up * (cy - y) - back * focal);
  return { bearing: Math.atan2(e, n) / RAD, height: Math.atan2(u, Math.hypot(e, n)) / RAD };
}

/** How far the phone's heading is turned clockwise from the truth, and the doubt in that (one standard deviation),
 *  in degrees. Nothing at all when this can't be the sun, or when it says too little. */
export function headingError(p: Picture, glare: Glare, s: Direction, tiltDoubt = 1): { error: number; doubt: number } | undefined {
  const seen = looks(p, glare.x, glare.y);
  const error = wrap(seen.bearing - s.bearing), across = Math.cos(s.height * RAD);
  const disc = p.focal * Math.tan(0.2665 * RAD);                               // what the sun's real radius would be
  const away = Math.hypot(error * across, seen.height - s.height);
  if (p.shutter > 0.003 || away > 15 || Math.abs(seen.height - s.height) > 9) return undefined;
  if (glare.radius < 7 * disc || glare.radius > 16 * disc) return undefined;

  // The middle of the glare is good to a twentieth of its radius. And the bearing is read straight down from the sun, so
  // whatever the phone has wrong about down moves it by up to that much, times the tangent of the sun's height.
  const middle = (0.05 * glare.radius) / p.focal / RAD / across;
  const doubt = Math.hypot(middle, tiltDoubt * Math.tan(s.height * RAD));
  return doubt > 5 ? undefined : { error, doubt };
}
