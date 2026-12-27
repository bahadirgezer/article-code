# CMDeviceMotion gravity is wrong in a turning plane

In a turn, an iPhone's gravity reading was up to 19° wrong, because an accelerometer can't tell gravity from the push of the turn. [`down.ts`](down.ts) has two ways round it:

- **`Down`** lets the gyroscope carry "down", and listens to the accelerometer only while the two agree within 3°. In the same turn it was at most 1.3° off. It has to be running about 15 seconds before the turn. A very slow roll still fools it: in a simulation at half a degree a second it went 15° wrong.
- **`DownFromGps`** also works when the app is opened in the middle of a turn. It needs GPS, and was within 2.6° from fifteen seconds on. Started at 23 other moments of the same turn, the worst was 5.2°.

```ts
const filter = new Down();
const down = filter.update(gyro, accel, dt);   // rad/s without drift, g with gravity in it, seconds
```

On iOS, `gyro` is `CMDeviceMotion.rotationRate`, and `accel` is `gravity + userAcceleration`.

**Measured on one phone, in one turn.** Not tried on Android.

The whole story, with figures to play with: <https://bgezer.com/writing/turning-plane/>
