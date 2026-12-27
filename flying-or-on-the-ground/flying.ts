// How it works, and where it breaks: https://bgezer.com/writing/flying-or-on-the-ground/

const SQUARES = 64;   // to a degree: 1.7 km from north to south
const LIMIT = 50;     // metres above a stored number, which already has 60 added
const SURE = 15;      // metres: an altitude GPS is less sure of can be hundreds of metres off

interface Fix {
  lat: number; lon: number; speed: number;             // degrees, metres a second
  altitude: number;                                    // metres above mean sea level, not the ellipsoid
  altitudeError: number; positionError: number;        // metres, as GPS states them
}

/** "flying", or "unknown": it never claims to be on the ground.
 *  `highest(row, col)` is the stored number of a square: its highest ground plus 60 m, rounded up to the next 25,
 *  or undefined where the table has none. With a raw height map, add those 60 m yourself. */
export function flying(fix: Fix, before: 'flying' | 'unknown', highest: (row: number, col: number) => number | undefined) {
  if (!(fix.speed >= 0 && fix.positionError >= 0 && fix.altitudeError > 0 && fix.altitudeError <= SURE)) return before;   // iOS sends −1 for "not known"
  if (before === 'flying' && fix.speed > 1) return 'flying';   // it remembers, until the phone stops
  if (fix.speed < 3) return 'unknown';                         // a tower is high too, and stands still
  const north = fix.positionError / 111_320;
  const east = north / Math.cos((fix.lat * Math.PI) / 180);
  let top = -Infinity;
  for (let row = Math.floor((fix.lat - north) * SQUARES); row <= Math.floor((fix.lat + north) * SQUARES); row++) {
    for (let col = Math.floor((fix.lon - east) * SQUARES); col <= Math.floor((fix.lon + east) * SQUARES); col++) {
      const ground = highest(row, col);
      if (ground === undefined) return 'unknown';
      top = Math.max(top, ground);
    }
  }
  return fix.altitude - fix.altitudeError - top > LIMIT ? 'flying' : 'unknown';
}
