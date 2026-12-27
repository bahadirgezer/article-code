// How it works, and where it breaks: https://bgezer.com/writing/continent/

/** What is stored for a square: 25 m steps, and never under any height in it. Ground below the sea counts as 0. */
export const stored = (heights: number[]) => Math.ceil((Math.max(0, ...heights) + 60) / 25);

const SIDE = 64, UNKNOWN = 255;

/** By the tiles, no ground in the square of this place is above this many metres. Undefined where the file doesn't know. */
export async function ceiling(file: ArrayBuffer, lat: number, lon: number): Promise<number | undefined> {
  const v = new DataView(file), step = v.getUint16(6, true), blocks = v.getUint32(12, true);
  const south = Math.floor(lat), west = Math.floor(lon);
  let lo = 0, hi = blocks - 1;
  while (lo <= hi) {
    const i = (lo + hi) >> 1, at = 64 + 12 * i;
    const order = v.getInt16(at, true) - south || v.getInt16(at + 2, true) - west;
    if (order < 0) lo = i + 1;
    else if (order > 0) hi = i - 1;
    else {
      const start = 64 + 12 * blocks + v.getUint32(at + 4, true), length = v.getUint32(at + 8, true);
      const packed = new Blob([new Uint8Array(file, start, length)]).stream();
      const squares = await new Response(packed.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      const row = Math.floor((lat - south) * SIDE), col = Math.floor((lon - west) * SIDE);
      const byte = new Uint8Array(squares)[row * SIDE + col];
      return byte === UNKNOWN ? undefined : byte * step;
    }
  }
}
