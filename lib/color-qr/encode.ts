import QRCode from "qrcode";
import { DEFAULT_LEVEL, frame, split, type Level } from "./format";
import { PALETTE } from "./palette";

export const QUIET_ZONE = 4;
export const MODULE_PIXELS = 8;

export interface RGBAImage {
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
}

export function encode(data: Uint8Array, level: Level = DEFAULT_LEVEL): RGBAImage {
  return renderFrame(frame(data, level), level);
}

/** Renders an already framed payload. */
export function renderFrame(framed: Uint8Array, level: Level): RGBAImage {
  // Equal part lengths give all layers the same QR version.
  const layers = split(framed).map(
    (part) => QRCode.create([{ data: part, mode: "byte" }], { errorCorrectionLevel: level }).modules,
  );
  const modules = layers[0].size;
  const width = (modules + 2 * QUIET_ZONE) * MODULE_PIXELS;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);

  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      const value = layers.reduce((v, layer, bit) => v | (layer.get(row, col) ? 1 << bit : 0), 0);
      if (value === 0) continue; // already white
      const [r, g, b] = PALETTE[value];
      for (let y = 0; y < MODULE_PIXELS; y++) {
        let i = (((row + QUIET_ZONE) * MODULE_PIXELS + y) * width + (col + QUIET_ZONE) * MODULE_PIXELS) * 4;
        for (let x = 0; x < MODULE_PIXELS; x++, i += 4) {
          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
        }
      }
    }
  }
  return { data, width, height: width };
}
