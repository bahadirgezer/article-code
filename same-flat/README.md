# Find duplicate property ads with dHash

The same flat is often on several websites, with the same photos saved again at another size. [`same-photos.ts`](same-photos.ts) gives each photo a fingerprint of 128 bits and compares whole sets:

- **`fingerprint(grey, width, height)`**: is each square brighter than the next one across, and than the next one down?
- **`samePicture(a, b)`**: at most 10 of the 128 bits differ.
- **`sameSet(a, b)`**: at least 4 photos match, and those are 90% of the smaller set.

**The photos are not enough by themselves.** Flats in one building share the front, the stairs and the garden, so compare price, living area, bedrooms and energy use first. Even when all four are equal on *one* website, it was often two flats.

On 543 photos, resizing and a logo in the corner changed almost nothing. With 3% cut off each side, about half no longer matched. I measured that with a Lanczos filter for the shrinking, where this code takes a plain average: use the same one for all your photos. Cut off white borders first.

The whole story, with figures to play with: <https://bgezer.com/writing/same-flat/>
