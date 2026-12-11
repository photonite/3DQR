import { describe, expect, test } from "vitest";
import {
  attempt,
  decode,
  locateByFinders,
  encode,
  ENCRYPTION_OVERHEAD,
  FLAG_COMPRESSED,
  FLAG_ENCRYPTED,
  FLAG_FILE,
  maxDataSize,
  pack,
  readFromCorners,
  unlock,
  unpack,
  type Content,
  type KeyCache,
  type Locked,
  type Outcome,
} from "../lib/color-qr";
import { randomBytes, throughPNG } from "./helpers";
import { photograph } from "./photo";

const encoder = new TextEncoder();
const text: Content = { data: encoder.encode("Secret: مرحبا 🎨") };

const locked = (outcome: Outcome): Locked => {
  if (!("locked" in outcome)) throw new Error("Not encrypted.");
  return outcome.locked;
};
const lock = async (content: Content, password = "correct horse") =>
  locked(await unpack(await pack(content, password)));

describe("password encryption", () => {
  test.each<[string, Content]>([
    ["text", text],
    ["a file", { data: randomBytes(300), name: "صورة 写真.bin" }],
    ["compressible content", { data: encoder.encode("again and again ".repeat(200)) }],
  ])("round trip of %s through an image", async (_, content) => {
    const read = await decode(throughPNG(encode(await pack(content, "pass word"))));
    expect(await unlock(locked(read), "pass word")).toEqual(content);
  });

  test("a photo gives a locked result", async () => {
    const { image } = photograph(encode(await pack(text, "pw")));
    const read = await readFromCorners(image, (await locateByFinders(image))!, { refine: false });
    expect(await unlock(locked(read), "pw")).toEqual(text);
  });

  test("neither content nor name is in the stored bytes", async () => {
    const { stored, flags } = await lock({ data: encoder.encode("hidden words"), name: "private.txt" });
    const seen = new TextDecoder("latin1").decode(stored);
    expect(seen).not.toContain("hidden");
    expect(seen).not.toContain("private");
    expect(flags).toBe(FLAG_ENCRYPTED | FLAG_FILE);
  });

  test("without a password nothing is returned", async () => {
    const read = await unpack(await pack(text, "pw"));
    expect(Object.keys(read)).toEqual(["locked"]);
    expect(await attempt(read, "")).toEqual(read);
  });

  test("a wrong password is reported", async () => {
    const code = await lock(text);
    await expect(unlock(code, "Correct horse")).rejects.toMatchObject({ code: "WRONG_PASSWORD" });
    expect(await attempt({ locked: code }, "no")).toEqual({ locked: code, error: "Wrong password." });
    expect(await attempt({ locked: code }, "correct horse")).toEqual({ content: text });
  });

  test("altered bytes or flags give nothing", async () => {
    const { stored, flags } = await lock(text);
    for (const at of [0, 20, stored.length - 1]) {
      const altered = stored.slice();
      altered[at] ^= 1;
      await expect(unlock({ flags, stored: altered }, "correct horse")).rejects.toMatchObject({ code: "WRONG_PASSWORD" });
    }
    await expect(unlock({ flags: flags ^ FLAG_COMPRESSED, stored }, "correct horse")).rejects.toMatchObject({
      code: "WRONG_PASSWORD",
    });
    await expect(unlock({ flags, stored: stored.slice(0, ENCRYPTION_OVERHEAD) }, "correct horse")).rejects.toMatchObject({
      code: "CORRUPTED",
    });
  });

  test("the same content is stored differently each time", async () => {
    expect((await pack(text, "pw")).stored).not.toEqual((await pack(text, "pw")).stored);
  });

  test("a password composed another way works", async () => {
    const code = await lock(text, "café");
    expect(await unlock(code, "café")).toEqual(text);
  });

  test("a derived key is reused for the same code and password", async () => {
    const keys: KeyCache = new Map();
    const code = await lock(text);
    await unlock(code, "correct horse", keys);
    const key = [...keys.values()][0];
    await unlock(code, "correct horse", keys);
    expect([...keys.values()]).toEqual([key]);
    await unlock(await lock(text), "correct horse", keys);
    expect(keys.size).toBe(2);
  });

  test("encryption takes 44 bytes of the capacity", async () => {
    expect(ENCRYPTION_OVERHEAD).toBe(44);
    const fits = { data: randomBytes(maxDataSize("H") - ENCRYPTION_OVERHEAD) };
    const packed = await pack(fits, "pw");
    expect(packed.stored.length).toBe(maxDataSize("H"));
    const read = await decode(throughPNG(encode(packed, "H")));
    expect(await unlock(locked(read), "pw")).toEqual(fits);
    const over = await pack({ data: randomBytes(fits.data.length + 1) }, "pw");
    expect(() => encode(over, "H")).toThrow(String(maxDataSize("H")));
  }, 30_000);
});
