import { describe, expect, test } from "vitest";
import { crc32, frame, LEVELS, maxDataSize, split, unframe } from "../lib/color-qr/format";
import { randomBytes } from "./helpers";

describe("framing", () => {
  test("CRC-32 matches the standard check value", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  test.each([1, 2, 3, 4, 5, 1000])("pads %i bytes into three equal parts and restores them", (n) => {
    const data = randomBytes(n);
    const parts = split(frame({ flags: 0, stored: data }, "M"));
    expect(parts).toHaveLength(3);
    expect(new Set(parts.map((p) => p.length)).size).toBe(1);
    expect(parts[0].length).toBe(Math.ceil((10 + n) / 3));
    expect(unframe(parts)).toEqual({ flags: 0, stored: data });
  });

  test("capacity limits per level", () => {
    expect(LEVELS.map(maxDataSize)).toEqual([8849, 6983, 4979, 3809]);
  });

  test.each(LEVELS)("level %s rejects one byte over the maximum and states it", (level) => {
    const max = maxDataSize(level);
    expect(() => frame({ flags: 0, stored: new Uint8Array(max) }, level)).not.toThrow();
    expect(() => frame({ flags: 0, stored: new Uint8Array(max + 1) }, level)).toThrow(`${max} bytes`);
  });

  test("rejects empty input", () => {
    expect(() => frame({ flags: 0, stored: new Uint8Array() }, "M")).toThrow(expect.objectContaining({ code: "EMPTY" }));
  });
});
