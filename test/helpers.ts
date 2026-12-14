import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { PNG } from "pngjs";
import QRCode from "qrcode";
import { prepareZXingModule } from "zxing-wasm/reader";
import { frame, PALETTE_8, split, type Content, type Level, type Read, type RGBAImage } from "../lib/color-qr";
import { GRID, renderLayout } from "../lib/vision/layout";

// Load the decoder from disk, so tests never fetch it from a CDN.
const wasm = readFileSync(createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm"));
prepareZXingModule({ overrides: { wasmBinary: new Uint8Array(wasm).buffer } });

/** Writes the image as a real PNG and reads it back. */
export function throughPNG({ data, width, height }: RGBAImage): RGBAImage {
  const png = new PNG({ width, height });
  png.data = Buffer.from(data);
  const read = PNG.sync.read(PNG.sync.write(png));
  return { data: new Uint8ClampedArray(read.data), width: read.width, height: read.height };
}

/** Deterministic pseudo-random bytes. */
export function randomBytes(length: number, seed = 1): Uint8Array {
  let x = seed;
  return Uint8Array.from({ length }, () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return x & 0xff;
  });
}

/** The content of a code that is not encrypted. */
export function plain(outcome: Read): Content {
  if ("locked" in outcome) throw new Error("The code is encrypted.");
  if ("part" in outcome) throw new Error("The code is a part of an animation.");
  return outcome;
}

/** A code in the layout of versions 2 and 3, with its four corner markers and its margin. */
export function legacyCode(stored: Uint8Array, level: Level = "M") {
  const layers = split(frame({ flags: 0, stored }, level)).map(
    (part) => QRCode.create([{ data: part, mode: "byte" }], { errorCorrectionLevel: level }).modules,
  );
  const modules = layers[0].size;
  const cells = new Uint8Array(modules * modules);
  for (let i = 0; i < cells.length; i++) {
    cells[i] = layers.reduce((v, layer, bit) => v | (layer.get(Math.floor(i / modules), i % modules) ? 1 << bit : 0), 0);
  }
  const unit = 25 * Math.ceil(Math.max(1000, (modules * 8) / GRID.side) / 25);
  return { ...renderLayout(PALETTE_8, modules, cells, unit), modules };
}
