# Find a phone's heading by matching the map to a photo

From a plane window you see roads, and the map knows where they run. [`place-map.ts`](place-map.ts) lays the map's roads over the photo for every way the phone could have been held, 32,725 of them, and keeps the one that fits best.

```ts
const found = placeMap(grey, roads, shot);   // [yaw, pitch, roll]: degrees from how the phone says it was held
const held = turned(shot.R, found);          // how it was really held
```

A positive yaw is to the left, so the true heading is the phone's heading minus the yaw. A positive pitch is down.

**Something always fits best, even over solid cloud.** On 48 test photos the best fit was right in 26. Where it was clearly ahead of the second best, it was right 19 times out of 19, but I chose what counts as clearly after seeing them, and all 48 show clear ground. **This code gives you the best fit without that lead**, so it can't tell you when to trust it. The article says how the full version does.

The whole story, with figures to play with: <https://bgezer.com/writing/roads-below/>
