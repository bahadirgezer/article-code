// How it works, and where it breaks: https://bgezer.com/writing/same-flat/

/** 128 answers: is this square brighter than the next one across, and than the next one down?
 *  `grey` holds one byte a pixel, row by row, with any border of one colour already cut off. */
export function fingerprint(grey: Uint8Array, width: number, height: number): boolean[] {
  const shrink = (nx: number, ny: number) => (x: number, y: number) => {
    const x0 = Math.floor((x * width) / nx), x1 = Math.floor(((x + 1) * width) / nx);
    const y0 = Math.floor((y * height) / ny), y1 = Math.floor(((y + 1) * height) / ny);
    let sum = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) sum += grey[j * width + i];
    return Math.round(sum / ((x1 - x0) * (y1 - y0)));
  };
  const across = shrink(9, 8), down = shrink(8, 9), bits: boolean[] = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits.push(across(x, y) > across(x + 1, y));
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits.push(down(x, y) > down(x, y + 1));
  return bits;
}

export const samePicture = (a: boolean[], b: boolean[]) => a.filter((bit, i) => bit !== b[i]).length <= 10;

/** The same set of photos: at least 4 match one to one, and those are 90% of the smaller set. */
export function sameSet(a: boolean[][], b: boolean[][]): boolean {
  const left = [...b];
  const matched = a.filter((photo) => {
    const i = left.findIndex((other) => samePicture(photo, other));
    return i >= 0 && left.splice(i, 1).length === 1;
  }).length;
  return matched >= 4 && matched >= 0.9 * Math.min(a.length, b.length);
}
