// Payload framing, layer splitting and capacity.
// Version 4 (written): as version 3, drawn without corner markers. Version 3 (still read):
// 8 colors, 3 layers, content flags. Version 2 (still read): the same without flags. Version 1 (still read): 16 colors, 4 layers.

export type Level = "L" | "M" | "Q" | "H";
export const LEVELS: readonly Level[] = ["L", "M", "Q", "H"];
export const DEFAULT_LEVEL: Level = "M";

export const LAYERS = 3;
export const V1_LAYERS = 4;
const MAGIC = [0x43, 0x51]; // "CQ"
const FORMAT_VERSION = 4;
export const HEADER_SIZE = 10;
const OLD_HEADER_SIZE = 9;

/** Byte-mode capacity of a version 40 QR code. */
const QR_CAPACITY: Record<Level, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

export const maxDataSize = (level: Level): number => QR_CAPACITY[level] * LAYERS - HEADER_SIZE;

export type ColorQRErrorCode =
  | "EMPTY"
  | "TOO_LARGE"
  | "UNREADABLE"
  | "NOT_COLOR_QR"
  | "UNSUPPORTED_VERSION"
  | "CORRUPTED"
  | "WRONG_PASSWORD"
  | "INSECURE";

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

/**
 * Adds the header to packed content and zero-pads to a multiple of the layer count.
 * Header: "CQ", version, flags, stored length (2 bytes), CRC-32 of the stored bytes. A tail may follow
 * the stored bytes; otherwise only the zeros that make the length a multiple of the layer count do.
 */
export function frame(
  { flags, stored, tail = new Uint8Array(0) }: { flags: number; stored: Uint8Array; tail?: Uint8Array },
  level: Level,
): Uint8Array {
  if (stored.length === 0) throw new ColorQRError("EMPTY", "There is no data to encode.");
  const max = maxDataSize(level);
  if (stored.length + tail.length > max) {
    throw new ColorQRError(
      "TOO_LARGE",
      `The content takes ${stored.length + tail.length} bytes; the maximum at level ${level} is ${max} bytes.`,
    );
  }
  const out = new Uint8Array(Math.ceil((HEADER_SIZE + stored.length + tail.length) / LAYERS) * LAYERS);
  const view = new DataView(out.buffer);
  out.set(MAGIC, 0);
  view.setUint8(2, FORMAT_VERSION);
  view.setUint8(3, flags);
  view.setUint16(4, stored.length);
  view.setUint32(6, crc32(stored));
  out.set(stored, HEADER_SIZE);
  // After the stored bytes, which the length in the header ends: readers leave it alone.
  out.set(tail, HEADER_SIZE + stored.length);
  return out;
}

/** Cuts a framed payload into equal consecutive parts, layer 0 first. */
export function split(framed: Uint8Array): Uint8Array[] {
  const size = framed.length / LAYERS;
  return Array.from({ length: LAYERS }, (_, i) => framed.slice(i * size, (i + 1) * size));
}

/** The stored bytes of a code and how they are packed. */
export function unframe(parts: Uint8Array[]): { flags: number; stored: Uint8Array; tail: Uint8Array } {
  const size = parts[0].length;
  const joined = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((offset, p) => (joined.set(p, offset), offset + p.length), 0);

  const notColor = () => new ColorQRError("NOT_COLOR_QR", "This is not a color QR code.");
  if (parts.some((p) => p.length !== size) || joined.length < OLD_HEADER_SIZE) throw notColor();
  if (joined[0] !== MAGIC[0] || joined[1] !== MAGIC[1]) throw notColor();
  // The number of layers says which versions the header may name.
  const version = joined[2];
  if (parts.length === V1_LAYERS ? version !== 1 : version !== 2 && version !== 3 && version !== FORMAT_VERSION) {
    throw new ColorQRError("UNSUPPORTED_VERSION", `Unsupported color QR format version ${version}.`);
  }
  // Versions 1 and 2 have no flags byte.
  const flagged = version >= 3;
  const header = flagged ? HEADER_SIZE : OLD_HEADER_SIZE;
  const flags = flagged ? joined[3] : 0;
  const view = new DataView(joined.buffer);
  const length = view.getUint16(header - 6);
  const stored = joined.slice(header, header + length);
  if (length === 0 || stored.length !== length || crc32(stored) !== view.getUint32(header - 4)) {
    throw new ColorQRError("CORRUPTED", "The data is damaged: checksum or length does not match.");
  }
  return { flags, stored, tail: joined.slice(header + length) };
}
