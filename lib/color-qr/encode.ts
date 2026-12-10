import QRCode from "qrcode";
import { GRID, renderLayout, type Pixels } from "../vision/layout";
import { DEFAULT_LEVEL, frame, split, type Level } from "./format";
import { PALETTE_8 } from "./palette";
import type { Packed } from "./payload";

export const MIN_MODULE_PIXELS = 8;

export type RGBAImage = Pixels;

export interface Code extends RGBAImage {
  /** Squares per side. */
  modules: number;
}

/** Makes the image of a code from content packed by `pack`. */
export function encode(packed: Packed, level: Level = DEFAULT_LEVEL): Code {
  return renderFrame(frame(packed, level), level);
}

/** Renders an already framed payload. */
export function renderFrame(framed: Uint8Array, level: Level): Code {
  // Equal part lengths give all layers the same QR version.
  const layers = split(framed).map(
    (part) => QRCode.create([{ data: part, mode: "byte" }], { errorCorrectionLevel: level }).modules,
  );
  const modules = layers[0].size;
  const cells = new Uint8Array(modules * modules);
  for (let i = 0; i < cells.length; i++) {
    cells[i] = layers.reduce((v, layer, bit) => v | (layer.get(Math.floor(i / modules), i % modules) ? 1 << bit : 0), 0);
  }
  // Large codes get a larger image, so that a module stays at least 8 pixels.
  const unit = 25 * Math.ceil(Math.max(1000, (modules * MIN_MODULE_PIXELS) / GRID.side) / 25);
  return { ...renderLayout(PALETTE_8, modules, cells, unit), modules };
}
