# Fix a phone's compass with a picture of the sun

A phone's compass can be far off at a plane window. The sun's direction is known from the clock and GPS, so when it is in the picture, the gap between where it is and where the phone expects it is the phone's own error. With a low sun, wholly in the picture, that is good to about 0.4° (one standard deviation).

[`sun.ts`](sun.ts) has:

- **`sun(when, latitude, longitude)`**: where the sun is, by NOAA's formulae. The test compares it with JPL Horizons.
- **`headingError(picture, glare, direction)`**: `{ error, doubt }` in degrees, or nothing when the bright spot can't be the sun, such as a ceiling lamp. A positive error is clockwise: subtract it from the phone's heading.

You find the bright spot in the picture yourself. The article says how, and why a high sun is of little use. A sunlit thing outside can still pass for the sun, so don't let one picture turn the map far.

The whole story, with figures to play with: <https://bgezer.com/writing/sun-compass/>
