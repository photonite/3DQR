// Reads a code of any version one camera channel at a time. Yellow, cyan and magenta each
// carry one layer and each darkens one channel, so once the colors are corrected a channel
// is an ordinary black-and-white QR code, which the decoder reads by its own patterns.

import { readBarcodes } from "zxing-wasm/reader";
import { GRID, STRIP, type Pixels, type Rgb } from "../vision/layout";
import { homography, sampleRect, UNIT_CORNERS, type Corners } from "../vision/sampling";
import { ColorQRError, LAYERS, unframe } from "./format";
import { PALETTE_8 } from "./palette";
import { unpackRead, type Read } from "./payload";

/** The channel of each layer: blue for the yellow one, red for cyan, green for magenta. */
const CHANNEL = [2, 0, 1];
/** Room kept around the strip and the grid when the picture is cut down to the code, as a share of it. */
const AROUND = 0.05;

/** The layers of one code read so far. Kept between frames of a scan. */
export type Layers = (Uint8Array | undefined)[];

export const noLayers = (): Layers => new Array(LAYERS).fill(undefined);

/**
 * For each channel, the weights of seen red, green and blue and a constant that give the
 * printed value: a least squares fit over the swatches of the color strip.
 */
function correction(image: Pixels, corners: Corners): number[][] | undefined {
  const map = homography(UNIT_CORNERS, corners);
  const width = STRIP.width / PALETTE_8.length;
  const seen = PALETTE_8.map((_, i) => [...sampleRect(image, map, STRIP.x + i * width, STRIP.y, width, STRIP.height), 1]);
  // Normal equations, one right-hand side per channel.
  const rows = [0, 1, 2, 3].map((i) => [
    ...[0, 1, 2, 3].map((j) => seen.reduce((sum, s) => sum + s[i] * s[j], 0)),
    ...[0, 1, 2].map((c) => seen.reduce((sum, s, k) => sum + s[i] * PALETTE_8[k][c], 0)),
  ]);
  for (let col = 0; col < 4; col++) {
    // Swatches that all look alike say nothing about the colors.
    if (Math.abs(rows[col][col]) < 1e-6) return undefined;
    for (let r = 0; r < 4; r++) {
      if (r === col) continue;
      const factor = rows[r][col] / rows[col][col];
      for (let k = col; k < 7; k++) rows[r][k] -= factor * rows[col][k];
    }
  }
  return [0, 1, 2].map((c) => rows.map((row, i) => row[4 + c] / row[i]));
}

/** The part of the picture that holds the strip and the grid, with room around it. */
function around(image: Pixels, corners: Corners) {
  const map = homography(UNIT_CORNERS, corners);
  const top = STRIP.y;
  const bottom = GRID.y + GRID.side;
  const edge = [
    { x: GRID.x, y: top },
    { x: GRID.x + GRID.side, y: top },
    { x: GRID.x + GRID.side, y: bottom },
    { x: GRID.x, y: bottom },
  ].map(map);
  const xs = edge.map((p) => p.x);
  const ys = edge.map((p) => p.y);
  const margin = AROUND * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const left = Math.max(0, Math.floor(Math.min(...xs) - margin));
  const upper = Math.max(0, Math.floor(Math.min(...ys) - margin));
  return {
    left,
    top: upper,
    width: Math.min(image.width, Math.ceil(Math.max(...xs) + margin)) - left,
    height: Math.min(image.height, Math.ceil(Math.max(...ys) + margin)) - upper,
  };
}

/** One corrected channel as a gray picture. */
function layerPicture(image: Pixels, { left, top, width, height }: ReturnType<typeof around>, weights: number[]): Pixels {
  const [r, g, b, add] = weights;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    let from = ((top + y) * image.width + left) * 4;
    for (let x = 0, to = y * width * 4; x < width; x++, from += 4, to += 4) {
      data[to] = data[to + 1] = data[to + 2] = r * image.data[from] + g * image.data[from + 1] + b * image.data[from + 2] + add;
      data[to + 3] = 255;
    }
  }
  return { data, width, height };
}

async function decodeLayer(picture: Pixels): Promise<Uint8Array | undefined> {
  const [result] = await readBarcodes(picture as ImageData, {
    formats: ["QRCode"],
    maxNumberOfSymbols: 1,
    tryHarder: true,
    tryInvert: false,
  });
  return result?.isValid ? result.bytes : undefined;
}

export interface ChannelRead {
  /** Set once all layers are in and agree. */
  content?: Read;
  /** How many layers this picture gave. */
  read: number;
}

/**
 * Adds what this picture shows to `held`, and returns the content when that completes the
 * code. Stops at the first layer that cannot be read: the rest of such a picture is
 * unlikely to be better, and the next frame is worth more.
 */
export async function readChannels(image: Pixels, corners: Corners, held: Layers = noLayers()): Promise<ChannelRead> {
  const weights = correction(image, corners);
  if (!weights) return { read: 0 };
  const box = around(image, corners);
  if (box.width <= 0 || box.height <= 0) return { read: 0 };

  // Missing layers first.
  const order = CHANNEL.map((_, layer) => layer).sort((a, b) => Number(!!held[a]) - Number(!!held[b]));
  const fresh = new Set<number>();
  for (const layer of order) {
    const bytes = await decodeLayer(layerPicture(image, box, weights[CHANNEL[layer]]));
    if (!bytes) break;
    held[layer] = bytes;
    fresh.add(layer);
    if (!held.every(Boolean)) continue;

    let framed;
    try {
      framed = unframe(held as Uint8Array[]);
    } catch (e) {
      if (!(e instanceof ColorQRError)) throw e;
      // Layers from an earlier frame may belong to another code: keep only this frame's.
      if (fresh.size < held.length) {
        held.forEach((_, i) => !fresh.has(i) && (held[i] = undefined));
        continue;
      }
      held.fill(undefined);
      if (e.code === "UNSUPPORTED_VERSION") throw e;
      break;
    }
    held.fill(undefined);
    return { content: await unpackRead(framed), read: fresh.size };
  }
  return { read: fresh.size };
}
