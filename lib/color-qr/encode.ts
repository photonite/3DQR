import QRCode from "qrcode";
import { GRID, renderBox, STRIP, type Box, type Pixels } from "../vision/layout";
import { DEFAULT_LEVEL, frame, split, type Level } from "./format";
import { PALETTE_8 } from "./palette";
import { FLAG_PART, type Packed } from "./payload";

export const MIN_MODULE_PIXELS = 8;
/** The white kept around the grid, in squares: half of the four the QR standard names, for a larger grid on the screen. */
const QUIET_ZONE = 2;

export type RGBAImage = Pixels;

export interface Code extends RGBAImage {
  /** Squares per side. */
  modules: number;
  /** The part of the chart the image shows, and its pixels per chart unit. */
  box: Box;
  unit: number;
}

/**
 * Only the strip, the grid and a margin: no corner markers, and nothing beyond that. With
 * `unit` set so that a square is a whole number of pixels, the edges of the grid fall on pixel
 * edges, so that every square, and every line of a finder pattern, has the same width.
 */
export function codeBox(modules: number, unit: number): Box {
  const quiet = (QUIET_ZONE * GRID.side) / modules;
  // The grid's top edge, in whole pixels from the top of the image.
  const above = Math.round((GRID.y - STRIP.y + quiet) * unit);
  return { left: GRID.x - quiet, right: GRID.x + GRID.side + quiet, top: GRID.y - above / unit, bottom: GRID.y + GRID.side + quiet };
}

/** The part of the chart an image of this many squares shows, and its pixels per chart unit. */
function codeLayout(modules: number) {
  // About 1000 pixels across, but a square of at least 8 pixels, and of a whole number of them.
  const pixels = Math.max(MIN_MODULE_PIXELS, Math.round((1000 * GRID.side) / modules));
  const unit = (pixels * modules) / GRID.side;
  return { box: codeBox(modules, unit), unit };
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
  const { box, unit } = codeLayout(modules);
  return { ...renderBox(PALETTE_8, modules, cells, box, unit), modules, box, unit };
}

/** The image of one code of a series, from the stored bytes `makeSeries` gives. */
export function renderPart(part: Uint8Array): Code {
  return renderFrame(frame({ flags: FLAG_PART, stored: part }, "M"), "M");
}
