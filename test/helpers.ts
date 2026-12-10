import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { PNG } from "pngjs";
import { prepareZXingModule } from "zxing-wasm/reader";
import type { Content, Outcome, RGBAImage } from "../lib/color-qr";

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
export function plain(outcome: Outcome): Content {
  if ("locked" in outcome) throw new Error("The code is encrypted.");
  return outcome;
}
