// The log of test runs, kept by the development server for later evaluation.
// Only plain numbers, flags and short words are kept: nothing a code carries can pass through.

import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

/** The largest body a run may arrive in, in bytes. */
export const MAX_BODY = 2_000_000;
const MAX_FRAMES = 20_000;
const MAX_TEXT = 300;

type Flat = Record<string, string | number | boolean>;

export interface TestRun {
  /** Which test wrote it. */
  kind: string;
  agent: string;
  /** True for a run sent while it was still going on. */
  partial: boolean;
  settings: Flat;
  summary: Flat;
  frames: Flat[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Only short words, finite numbers and flags, under short names. */
function flat(value: unknown): Flat | undefined {
  if (!isObject(value)) return undefined;
  const out: Flat = {};
  for (const [name, item] of Object.entries(value)) {
    if (name.length > 40) continue;
    if (typeof item === "string" && item.length <= MAX_TEXT) out[name] = item;
    else if (typeof item === "number" && Number.isFinite(item)) out[name] = item;
    else if (typeof item === "boolean") out[name] = item;
  }
  return out;
}

/** The run, reduced to what is kept, or nothing when it is not a run. */
export function checkRun(body: unknown): TestRun | undefined {
  if (!isObject(body)) return undefined;
  const { kind, agent, partial, settings, summary, frames } = body;
  if (typeof kind !== "string" || !kind || kind.length > 40) return undefined;
  const flatSettings = flat(settings);
  const flatSummary = flat(summary);
  if (!flatSettings || !flatSummary || !Array.isArray(frames) || frames.length > MAX_FRAMES) return undefined;
  const flatFrames = frames.map(flat);
  if (flatFrames.some((frame) => !frame)) return undefined;
  return {
    kind,
    agent: typeof agent === "string" ? agent.slice(0, MAX_TEXT) : "",
    partial: partial === true,
    settings: flatSettings,
    summary: flatSummary,
    frames: flatFrames as Flat[],
  };
}

/** Where runs are kept. TEST_RUNS_LOG moves it, for tests. */
export const logFile = () => process.env.TEST_RUNS_LOG ?? path.join(process.cwd(), "logs", "test-runs.jsonl");

/** Adds a run as one line at the end of the log. */
export async function appendRun(run: TestRun, at = new Date()): Promise<void> {
  const file = logFile();
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, JSON.stringify({ at: at.toISOString(), ...run }) + "\n");
}
