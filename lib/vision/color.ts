// Naming a sampled color by the nearest reference color.

import type { Rgb } from "./layout";

type Distance = (a: Rgb, b: Rgb) => number;

export const rgbDistance: Distance = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

export function toLab([r, g, b]: Rgb): Rgb {
  const [R, G, B] = [r, g, b].map((value) => {
    const v = Math.min(1, Math.max(0, value / 255));
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function nearestOf(references: readonly (readonly number[])[], color: Rgb, distance = rgbDistance): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < references.length; i++) {
    const d = distance(color, references[i] as Rgb);
    if (d < bestDistance) {
      best = i;
      bestDistance = d;
    }
  }
  return best;
}
