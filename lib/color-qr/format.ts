// Payload framing, layer splitting and capacity.
// Version 2 (written): 8 colors, 3 layers. Version 1 (still read): 16 colors, 4 layers.

export type Level = "L" | "M" | "Q" | "H";
export const LEVELS: readonly Level[] = ["L", "M", "Q", "H"];
export const DEFAULT_LEVEL: Level = "M";

export const LAYERS = 3;
export const V1_LAYERS = 4;
const MAGIC = [0x43, 0x51]; // "CQ"
const FORMAT_VERSION = 2;
export const HEADER_SIZE = 9;

/** Byte-mode capacity of a version 40 QR code. */
const QR_CAPACITY: Record<Level, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

export const maxDataSize = (level: Level): number => QR_CAPACITY[level] * LAYERS - HEADER_SIZE;

export type ColorQRErrorCode =
  | "EMPTY"
  | "TOO_LARGE"
  | "UNREADABLE"
  | "NOT_COLOR_QR"
  | "UNSUPPORTED_VERSION"
  | "CORRUPTED";

export class ColorQRError extends Error {
  constructor(readonly code: ColorQRErrorCode, message: string) {
    super(message);
    this.name = "ColorQRError";
  }
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of data) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Adds the header and zero-pads to a multiple of the layer count. */
export function frame(data: Uint8Array, level: Level): Uint8Array {
  if (data.length === 0) throw new ColorQRError("EMPTY", "There is no data to encode.");
  const max = maxDataSize(level);
  if (data.length > max) {
    throw new ColorQRError(
      "TOO_LARGE",
      `Data is ${data.length} bytes; the maximum at level ${level} is ${max} bytes.`,
    );
  }
  const out = new Uint8Array(Math.ceil((HEADER_SIZE + data.length) / LAYERS) * LAYERS);
  const view = new DataView(out.buffer);
  out.set(MAGIC, 0);
  view.setUint8(2, FORMAT_VERSION);
  view.setUint16(3, data.length);
  view.setUint32(5, crc32(data));
  out.set(data, HEADER_SIZE);
  return out;
}

/** Cuts a framed payload into equal consecutive parts, layer 0 first. */
export function split(framed: Uint8Array): Uint8Array[] {
  const size = framed.length / LAYERS;
  return Array.from({ length: LAYERS }, (_, i) => framed.slice(i * size, (i + 1) * size));
}

export function unframe(parts: Uint8Array[]): Uint8Array {
  const size = parts[0].length;
  const joined = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((offset, p) => (joined.set(p, offset), offset + p.length), 0);

  const notColor = () => new ColorQRError("NOT_COLOR_QR", "This is not a color QR code.");
  if (parts.some((p) => p.length !== size) || joined.length < HEADER_SIZE) throw notColor();
  if (joined[0] !== MAGIC[0] || joined[1] !== MAGIC[1]) throw notColor();
  // The number of layers says which version the header must name.
  if (joined[2] !== (parts.length === V1_LAYERS ? 1 : FORMAT_VERSION)) {
    throw new ColorQRError("UNSUPPORTED_VERSION", `Unsupported color QR format version ${joined[2]}.`);
  }
  const view = new DataView(joined.buffer);
  const length = view.getUint16(3);
  const data = joined.slice(HEADER_SIZE, HEADER_SIZE + length);
  if (length === 0 || data.length !== length || crc32(data) !== view.getUint32(5)) {
    throw new ColorQRError("CORRUPTED", "The data is damaged: checksum or length does not match.");
  }
  return data;
}
