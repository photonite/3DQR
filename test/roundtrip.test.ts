import { readFileSync } from "node:fs";
import QRCode from "qrcode";
import { PNG } from "pngjs";
import { describe, expect, test } from "vitest";
import { decode, encode, frame, LEVELS, maxDataSize, MAX_CONTENT_SIZE, pack, renderFrame, unpack } from "../lib/color-qr";
import { locateByFinders, readFromCorners } from "../lib/color-qr";
import { plain, randomBytes, throughPNG } from "./helpers";
import { photograph } from "./photo";

const make = async (data: Uint8Array, level?: (typeof LEVELS)[number], name?: string) => encode(await pack({ data, name }), level);
const roundTrip = async (data: Uint8Array, level?: (typeof LEVELS)[number]) =>
  plain(await decode(throughPNG(await make(data, level)))).data;
const fixture = (name: string) => {
  const png = PNG.sync.read(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
  return { data: new Uint8ClampedArray(png.data), width: png.width, height: png.height };
};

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

  test("level M is the default", async () => {
    const packed = await pack({ data: randomBytes(700) });
    expect(encode(packed)).toEqual(encode(packed, "M"));
  });

  test.each(LEVELS)("maximum capacity at level %s", async (level) => {
    const data = randomBytes(maxDataSize(level));
    expect(await roundTrip(data, level)).toEqual(data);
  }, 30_000);
});

describe("content", () => {
  const text = new TextEncoder().encode("The same line again and again. ".repeat(300));

  test("compressible content larger than the capacity", async () => {
    expect(text.length).toBeGreaterThan(maxDataSize("M"));
    const packed = await pack({ data: text });
    expect(packed.stored.length).toBeLessThan(text.length / 10);
    expect(await decode(encode(packed))).toEqual({ data: text });
  });

  test.each([randomBytes(500), new TextEncoder().encode("Hi")])("content that does not shrink", async (data) => {
    const packed = await pack({ data });
    expect(packed).toMatchObject({ flags: 0, size: data.length });
    expect(packed.stored).toEqual(data);
  });

  test("a file keeps its bytes and its non-Latin name", async () => {
    const data = randomBytes(300);
    expect(await decode(throughPNG(await make(data, "M", "صورة 写真.bin")))).toEqual({ data, name: "صورة 写真.bin" });
  });

  test("a compressed file", async () => {
    expect(await unpack(await pack({ data: text, name: "notes.txt" }))).toEqual({ data: text, name: "notes.txt" });
  });

  test.each([
    ["../../etc/passwd", "etcpasswd"],
    ["C:\\temp\\a.txt", "C:tempa.txt"],
    ["a\u0000b\n.txt", "ab.txt"],
    ["invoice\u202Efdp.exe", "invoicefdp.exe"],
    ["..", "file"],
    [".hidden", "hidden"],
  ])("unsafe name %j", async (name, clean) => {
    expect(plain(await unpack(await pack({ data: randomBytes(9), name }))).name).toBe(clean);
  });

  test("a long name is shortened and keeps its extension", async () => {
    const { name = "" } = plain(await unpack(await pack({ data: randomBytes(9), name: `${"写".repeat(200)}.pdf` })));
    expect(new TextEncoder().encode(name).length).toBeLessThanOrEqual(255);
    expect(name).toMatch(/^写+\.pdf$/);
  });

  test("a name from a code is cleaned too", async () => {
    const name = new TextEncoder().encode("../x");
    const stored = new Uint8Array([name.length, ...name, 1, 2]);
    expect(plain(await unpack({ flags: 2, stored })).name).toBe("x");
  });

  test("more than the content limit is refused", async () => {
    await expect(pack({ data: new Uint8Array(MAX_CONTENT_SIZE + 1) })).rejects.toThrow(`${MAX_CONTENT_SIZE} bytes`);
  });

  test("content that expands past the limit gives no data", async () => {
    const bomb = new Uint8Array(await new Response(
      new Blob([new Uint8Array(MAX_CONTENT_SIZE + 1000)]).stream().pipeThrough(new CompressionStream("deflate-raw")),
    ).arrayBuffer());
    await expect(unpack({ flags: 1, stored: bomb })).rejects.toMatchObject({ code: "CORRUPTED" });
  });

  test.each([
    [1, [9, 9, 9, 9]],
    [2, [200, 97]],
    [2, [1, 97]],
  ])("damaged content with flags %i", async (flags, stored) => {
    await expect(unpack({ flags, stored: new Uint8Array(stored) })).rejects.toMatchObject({ code: "CORRUPTED" });
  });
});

describe("earlier formats", () => {
  test("a version 1 (16-color) image still decodes", async () => {
    expect(await decode(fixture("version1.png"))).toEqual({ data: randomBytes(200, 42) });
  });

  test("a version 2 image still decodes", async () => {
    expect(await decode(fixture("version2.png"))).toEqual({ data: randomBytes(200, 43) });
  });

  test("a photo of a version 2 code still reads", async () => {
    const { image } = photograph(fixture("version2.png"), { blur: 1, noise: 8 });
    const corners = (await locateByFinders(image))!;
    expect(await readFromCorners(image, corners, { refine: false })).toEqual({ data: randomBytes(200, 43) });
  }, 30_000);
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
    const framed = frame({ flags: 0, stored: randomBytes(100) }, "M");
    framed[20] ^= 1;
    await expect(decode(renderFrame(framed, "M"))).rejects.toMatchObject({ code: "CORRUPTED" });
  });

  test("unknown format version", async () => {
    const framed = frame({ flags: 0, stored: randomBytes(100) }, "M");
    framed[2] = 5;
    await expect(decode(renderFrame(framed, "M"))).rejects.toMatchObject({ code: "UNSUPPORTED_VERSION" });
  });

  test("unknown content option", async () => {
    const image = renderFrame(frame({ flags: 8, stored: randomBytes(100) }, "M"), "M");
    await expect(decode(image)).rejects.toMatchObject({ code: "UNSUPPORTED_VERSION" });
  });
});
