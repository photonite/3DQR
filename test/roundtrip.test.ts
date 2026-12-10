import { readFileSync } from "node:fs";
import QRCode from "qrcode";
import { PNG } from "pngjs";
import { describe, expect, test } from "vitest";
import { decode, encode, frame, LEVELS, maxDataSize, renderFrame } from "../lib/color-qr";
import { randomBytes, throughPNG } from "./helpers";

const roundTrip = (data: Uint8Array, level?: (typeof LEVELS)[number]) => decode(throughPNG(encode(data, level)));

describe("round trip", () => {
  test("short text with non-Latin characters and emoji", async () => {
    const data = new TextEncoder().encode("Hello, مرحبا, 你好 🎨");
    expect(await roundTrip(data)).toEqual(data);
  });

  test("all 256 byte values", async () => {
    const data = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(await roundTrip(data)).toEqual(data);
  });

  test.each(LEVELS)("level %s", async (level) => {
    const data = randomBytes(700);
    expect(await roundTrip(data, level)).toEqual(data);
  });

  test("level M is the default", () => {
    const data = randomBytes(700);
    expect(encode(data)).toEqual(encode(data, "M"));
  });

  test.each(LEVELS)("maximum capacity at level %s", async (level) => {
    const data = randomBytes(maxDataSize(level));
    expect(await roundTrip(data, level)).toEqual(data);
  }, 30_000);
});

test("a version 1 (16-color) image still decodes", async () => {
  const png = PNG.sync.read(readFileSync(new URL("./fixtures/version1.png", import.meta.url)));
  const image = { data: new Uint8ClampedArray(png.data), width: png.width, height: png.height };
  expect(await decode(image)).toEqual(randomBytes(200, 42));
});

describe("invalid images", () => {
  test("ordinary black and white QR code", async () => {
    const png = PNG.sync.read(await QRCode.toBuffer("just a normal code", { scale: 8 }));
    const image = { data: new Uint8ClampedArray(png.data), width: png.width, height: png.height };
    await expect(decode(image)).rejects.toMatchObject({ code: "NOT_COLOR_QR" });
  });

  test("image without a QR code", async () => {
    const image = { data: new Uint8ClampedArray(randomBytes(200 * 200 * 4)), width: 200, height: 200 };
    await expect(decode(image)).rejects.toMatchObject({ code: "UNREADABLE" });
  });

  test("checksum mismatch", async () => {
    const framed = frame(randomBytes(100), "M");
    framed[20] ^= 1;
    await expect(decode(renderFrame(framed, "M"))).rejects.toMatchObject({ code: "CORRUPTED" });
  });

  test("unknown format version", async () => {
    const framed = frame(randomBytes(100), "M");
    framed[2] = 3;
    await expect(decode(renderFrame(framed, "M"))).rejects.toMatchObject({ code: "UNSUPPORTED_VERSION" });
  });
});
