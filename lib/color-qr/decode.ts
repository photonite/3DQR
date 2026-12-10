import { readBarcodes } from "zxing-wasm/reader";
import type { RGBAImage } from "./encode";
import { ColorQRError, LAYERS, unframe } from "./format";
import { nearestIndex } from "./palette";

/** Splits a color image into one black and white image per bit. */
function separate({ data, width, height }: RGBAImage): RGBAImage[] {
  const layers = Array.from({ length: LAYERS }, () => ({
    data: new Uint8ClampedArray(data.length).fill(255),
    width,
    height,
  }));
  const cache = new Map<number, number>();
  for (let i = 0; i < data.length; i += 4) {
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let value = cache.get(key);
    if (value === undefined) {
      value = nearestIndex(data[i], data[i + 1], data[i + 2]);
      cache.set(key, value);
    }
    for (let bit = 0; bit < LAYERS; bit++) {
      if (value & (1 << bit)) layers[bit].data.fill(0, i, i + 3);
    }
  }
  return layers;
}

async function readLayer(image: RGBAImage): Promise<Uint8Array> {
  const options = { formats: ["QRCode" as const], maxNumberOfSymbols: 1, tryHarder: true };
  // "isPure" suits generated images; the general detector is the fallback.
  for (const isPure of [true, false]) {
    const [result] = await readBarcodes(image as ImageData, { ...options, isPure });
    if (result?.isValid) return result.bytes;
  }
  throw new ColorQRError("UNREADABLE", "No readable color QR code was found in this image.");
}

export async function decode(image: RGBAImage): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  for (const layer of separate(image)) parts.push(await readLayer(layer));
  return unframe(parts);
}
