import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GET, POST } from "../app/api/test-runs/route";
import { checkRun } from "../lib/test-runs";

const run = {
  kind: "scan",
  agent: "test agent",
  settings: { reader: "channels", code: "121 squares" },
  summary: { Frames: "10 in 3.0 s" },
  frames: [{ located: true, read: false, findTime: 70.5 }],
};
const post = (body: unknown) => POST(new Request("http://localhost/api/test-runs", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

let file: string;
beforeEach(() => {
  file = path.join(mkdtempSync(path.join(tmpdir(), "runs-")), "logs", "test-runs.jsonl");
  vi.stubEnv("TEST_RUNS_LOG", file);
  vi.stubEnv("NODE_ENV", "development");
});
afterEach(() => vi.unstubAllEnvs());

describe("checking a run", () => {
  test("keeps the fields of a run", () => {
    expect(checkRun(run)).toEqual({ ...run, partial: false });
  });

  test("drops fields that are not kept, and values that are not plain", () => {
    const checked = checkRun({ ...run, content: "secret", picture: [1, 2], settings: { ...run.settings, nested: { a: 1 }, list: [1] } });
    expect(checked).not.toHaveProperty("content");
    expect(checked).not.toHaveProperty("picture");
    expect(checked!.settings).toEqual(run.settings);
  });

  test("refuses what is not a run", () => {
    for (const bad of [null, "run", [], {}, { ...run, kind: "" }, { ...run, frames: "x" }, { ...run, frames: [1] }]) {
      expect(checkRun(bad)).toBeUndefined();
    }
  });

  test("refuses a very long run", () => {
    expect(checkRun({ ...run, frames: new Array(20_001).fill({ read: true }) })).toBeUndefined();
  });
});

describe("the route", () => {
  test("stores a run as one line, with the time", async () => {
    expect((await post(run)).status).toBe(204);
    expect((await post(run)).status).toBe(204);
    const lines = readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ kind: "scan", frames: run.frames });
    expect(Date.parse(lines[0].at)).not.toBeNaN();
  });

  test("keeps only the known fields", async () => {
    await post({ ...run, content: "secret" });
    expect(readFileSync(file, "utf8")).not.toContain("secret");
  });

  test("refuses a bad body and a body that is too large", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post({ nothing: 1 })).status).toBe(400);
    expect((await post("x".repeat(2_000_001))).status).toBe(413);
    expect(existsSync(file)).toBe(false);
  });

  test("answers that logging is on in development", async () => {
    expect((await GET()).status).toBe(200);
  });

  test("does nothing in a production build", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect((await GET()).status).toBe(404);
    expect((await post(run)).status).toBe(404);
    expect(existsSync(file)).toBe(false);
  });
});
