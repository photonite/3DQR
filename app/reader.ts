// The page's side of the background reader.

import { ColorQRError, type ColorQRErrorCode } from "../lib/color-qr/format";
import type { Outcome } from "../lib/color-qr/payload";
import type { Pixels } from "../lib/vision/layout";
import type { Corners } from "../lib/vision/sampling";

export type Task =
  | { name: "decode"; image: Pixels }
  | { name: "detect"; image: Pixels }
  | { name: "read"; image: Pixels; corners: Corners }
  | { name: "scan"; image: Pixels; session: number }
  | { name: "measure"; image: Pixels; reader: Reader; run: number };

/** The two ways of reading a frame that the scan test compares. */
export type Reader = "current" | "channels";

/** How one frame went in the scan test. Times are in milliseconds. Nothing of the content. */
export interface Measured {
  markers: boolean;
  read: boolean;
  /** Layers the channel reader got from this frame. */
  layers: number;
  findTime: number;
  readTime: number;
}

/** What one camera frame showed. */
export interface Frame {
  corners?: Corners;
  content?: Outcome;
}

export interface Request {
  id: number;
  task: Task;
}

export type Reply = { id: number; value?: unknown; error?: { code?: ColorQRErrorCode; message: string } };

export interface Job<T> {
  result: Promise<T>;
  /** Abandons the job if it is still running. Its result then never settles. */
  cancel: () => void;
}

/** A background worker of its own: one job's wait does not hold up another reader's. */
function createReader() {
  let worker: Worker | undefined;
  let lastId = 0;
  const waiting = new Map<number, { resolve: (value: never) => void; reject: (error: Error) => void }>();

  /** Stops the worker, and with it whatever it is doing. */
  function discard() {
    worker?.terminate();
    worker = undefined;
    waiting.clear();
  }

  function start(): Worker {
    const started = new Worker(new URL("./reader.worker.ts", import.meta.url), { type: "module" });
    started.onmessage = ({ data: { id, value, error } }: MessageEvent<Reply>) => {
      const job = waiting.get(id);
      waiting.delete(id);
      if (!job) return;
      if (!error) job.resolve(value as never);
      else job.reject(error.code ? new ColorQRError(error.code, error.message) : new Error(error.message));
    };
    started.onerror = () => {
      const failed = [...waiting.values()];
      discard();
      failed.forEach((job) => job.reject(new Error("Reading stopped unexpectedly.")));
    };
    return started;
  }

  return function run<T>(task: Task, transfer: Transferable[] = []): Job<T> {
    worker ??= start();
    const id = ++lastId;
    const result = new Promise<T>((resolve, reject) => waiting.set(id, { resolve, reject }));
    // An uploaded image is copied, as the page needs it again when corners are marked
    // by hand. A camera frame is handed over.
    const { data, width, height } = task.image;
    worker.postMessage({ id, task: { ...task, image: { data, width, height } } } satisfies Request, transfer);
    return {
      result,
      cancel: () => {
        if (waiting.has(id)) discard();
      },
    };
  };
}

const run = createReader();
const track = createReader();

export const decodeImage = (image: Pixels) => run<Outcome>({ name: "decode", image });
export const findMarkers = (image: Pixels) => run<Corners | undefined>({ name: "detect", image });
/** `session` tells the reader which scan the frame belongs to, so that it forgets the layers of an earlier one. */
export const scanFrame = (image: Pixels, session: number) => run<Frame>({ name: "scan", image, session }, [image.data.buffer]);
export const readMarked = (image: Pixels, corners: Corners) => run<Outcome>({ name: "read", image, corners });
export const measureFrame = (image: Pixels, reader: Reader, id: number) =>
  run<Measured>({ name: "measure", image, reader, run: id }, [image.data.buffer]);
/** Only finds the markers, while the other reader may be busy reading. */
export const trackMarkers = (image: Pixels) => track<Corners | undefined>({ name: "detect", image }, [image.data.buffer]);
