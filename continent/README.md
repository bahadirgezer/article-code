# The highest ground of Europe and the US in 3.6 MB

[`highest-ground.avh`](highest-ground.avh) has one byte for every square of 1.7 km: the highest ground in it, plus 60 m, rounded up to the next 25 m. It covers Europe with Turkey and without Russia, and all 50 US states. [`ceiling.ts`](ceiling.ts) reads it in Node, and in a browser once the types are stripped.

```ts
await ceiling(file, 45.8326, 6.8652);   // Mont Blanc: 4875
```

It is a ceiling, not a height: it says how high the ground can be at most, not how high it is where you stand. **A few sharp summits are higher.** Of 515,988 summits in OpenStreetMap, 498 stand above their number. At least 14 of those are real, by up to 196 m; about half are probably mistakes in the map.

| Bytes | What, little-endian |
|---|---|
| 0 to 3 | `AVHG` |
| 4 | Version, 2 |
| 5 | Squares to a degree, 64 |
| 6 to 7 | Metres a byte counts, 25 |
| 8 to 9 | Metres that were added, 60 |
| 10 to 11 | Not used |
| 12 to 15 | How many blocks, 3,069 |
| 16 to 31 | The release of Mapterhorn it was read from, 0.0.13 |
| 32 to 63 | SHA-256 of the outline it covers |
| 64 on | 12 bytes a block: south and west edge in degrees (two `int16`), where it starts after this index, and its length (two `uint32`). Sorted by south, then west |
| After that | The blocks: raw deflate, 64 rows from the south, each from west to east |

A byte of 255 means that the height isn't known.

## Where the heights come from

From [Mapterhorn](https://mapterhorn.com/) 0.0.13, which joins the open height maps of many countries. **The MIT licence is not for this file.** Its sources have their own terms, and most want to be named: keep [CREDITS.md](CREDITS.md) with it.

The whole story, with figures to play with: <https://bgezer.com/writing/continent/>
