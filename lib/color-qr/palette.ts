/** Color table of format versions 2 to 4. The index is the 3-bit module value: yellow, cyan and magenta act as inks. */
export const PALETTE_8: readonly (readonly [number, number, number])[] = [
  [255, 255, 255], // 0 white
  [255, 255, 0], // 1 yellow
  [0, 255, 255], // 2 cyan
  [0, 255, 0], // 3 lime
  [255, 0, 255], // 4 magenta
  [255, 0, 0], // 5 red
  [0, 0, 255], // 6 blue
  [0, 0, 0], // 7 black
];

/** Color table of format version 1. The index is the 4-bit module value. */
export const PALETTE: readonly (readonly [number, number, number])[] = [
  [255, 255, 255], // 0 white
  [128, 128, 0], // 1 olive
  [0, 255, 255], // 2 cyan
  [0, 128, 0], // 3 green
  [255, 153, 204], // 4 pink
  [255, 128, 0], // 5 orange
  [128, 128, 128], // 6 gray
  [128, 0, 0], // 7 maroon
  [128, 0, 255], // 8 violet
  [255, 255, 0], // 9 yellow
  [0, 0, 255], // 10 blue
  [0, 255, 0], // 11 lime
  [255, 0, 255], // 12 magenta
  [255, 0, 0], // 13 red
  [0, 128, 255], // 14 azure
  [0, 0, 0], // 15 black
];

export function nearestIndex(r: number, g: number, b: number): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < PALETTE.length; i++) {
    const [pr, pg, pb] = PALETTE[i];
    const distance = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  }
  return best;
}
