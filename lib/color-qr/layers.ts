// Black and white layer images and the standard QR decoder.

import { readBarcodes } from "zxing-wasm/reader";
import type { Pixels } from "../vision/layout";
import { ColorQRError } from "./format";

const QUIET_ZONE = 4;
const SCALE = 4;

/** Draws one bit of every module value as a clean black and white QR image. */
export function layerImage(values: ArrayLike<number>, size: number, bit: number): Pixels {
  const width = (size + 2 * QUIET_ZONE) * SCALE;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    if (!(values[i] & (1 << bit))) continue;
    const left = ((i % size) + QUIET_ZONE) * SCALE;
    const top = (Math.floor(i / size) + QUIET_ZONE) * SCALE;
    for (let y = top; y < top + SCALE; y++) {
      for (let x = left; x < left + SCALE; x++) data.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
    }
  }
  return { data, width, height: width };
}

export async function readLayer(image: Pixels): Promise<Uint8Array> {
  const options = { formats: ["QRCode" as const], maxNumberOfSymbols: 1, tryHarder: true };
  // "isPure" suits generated images; the general detector is the fallback.
  for (const isPure of [true, false]) {
    const [result] = await readBarcodes(image as ImageData, { ...options, isPure });
    if (result?.isValid) return result.bytes;
  }
  throw new ColorQRError("UNREADABLE", "No readable color QR code was found in this image.");
}
