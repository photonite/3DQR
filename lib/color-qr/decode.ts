import { pixelOffset } from "../vision/sampling";
import { MARGIN_PIXELS, UNIT_PIXELS, type Pixels } from "../vision/layout";
import { ColorQRError, V1_LAYERS, unframe } from "./format";
import { readLayer } from "./layers";
import { nearestIndex } from "./palette";
import { unpack, type Content } from "./payload";
import { readFromCorners } from "./read";
import type { Corners } from "../vision/sampling";

/**
 * Version 1 images are 8 pixels per module with a quiet zone of 4. No version 2
 * image has such a width, and a large version 1 image has dark pixels where
 * version 2 has its markers.
 */
const isVersion1Width = (width: number) => width >= 232 && width <= 1480 && (width - 232) % 32 === 0;

/** Where the markers are in an unmodified version 2 image, if they are there. */
function exactCorners(image: Pixels): Corners | undefined {
  const { width, height, data } = image;
  if (width !== height || isVersion1Width(width)) return undefined;
  const near = (width * MARGIN_PIXELS) / (UNIT_PIXELS + 2 * MARGIN_PIXELS);
  const far = width - near;
  const corners: Corners = [{ x: near, y: near }, { x: far, y: near }, { x: far, y: far }, { x: near, y: far }];
  const dark = corners.every((p) => {
    const i = pixelOffset(image, p);
    return data[i] + data[i + 1] + data[i + 2] < 384;
  });
  return dark ? corners : undefined;
}

/** Decodes a 16-color version 1 image by separating its colors into 4 layers. */
async function decodeVersion1({ data, width, height }: Pixels): Promise<Content> {
  const layers = Array.from({ length: V1_LAYERS }, () => ({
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
    for (let bit = 0; bit < V1_LAYERS; bit++) {
      if (value & (1 << bit)) layers[bit].data.fill(0, i, i + 3);
    }
  }
  const parts: Uint8Array[] = [];
  for (const layer of layers) parts.push(await readLayer(layer));
  return unpack(unframe(parts));
}

/** Decodes an image as it was generated, in any format version. */
export async function decode(image: Pixels): Promise<Content> {
  const corners = exactCorners(image);
  if (corners) {
    try {
      return await readFromCorners(image, corners);
    } catch (e) {
      if (!(e instanceof ColorQRError) || e.code !== "UNREADABLE") throw e;
    }
  }
  return decodeVersion1(image);
}

