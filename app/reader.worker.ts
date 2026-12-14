// All reading happens here, so that the page stays responsive.

import "./decoder";
import { noLayers, readChannels } from "../lib/color-qr/channels";
import { decode } from "../lib/color-qr/decode";
import { ColorQRError } from "../lib/color-qr/format";
import { locateByFinders } from "../lib/color-qr/locate";
import { readFromCorners } from "../lib/color-qr/read";
import { scan } from "../lib/color-qr/scan";
import type { Pixels } from "../lib/vision/layout";
import type { Measured, Reader, Reply, Request } from "./reader";

/** What a scan test run carries from frame to frame, as a scan would. */
let testing = { run: 0, marked: 0, held: noLayers() };

/** Reads a frame as the scanner would with this reader, and times it. */
async function measure(image: Pixels, reader: Reader, run: number): Promise<Measured> {
  if (testing.run !== run) testing = { run, marked: 0, held: noLayers() };
  let start = performance.now();
  const corners = await locateByFinders(image);
  const findTime = performance.now() - start;
  const result = { located: !!corners, read: false, layers: 0, findTime, readTime: 0 };
  if (!corners) return result;

  start = performance.now();
  try {
    if (reader === "channels") {
      const { content, read } = await readChannels(image, corners, testing.held);
      result.read = !!content;
      result.layers = read;
    } else {
      // The scanner's own choice of effort: all sizes on every fifth frame with a code.
      await readFromCorners(image, corners, { sizes: testing.marked++ % 5 === 4 ? undefined : 2, refine: false });
      result.read = true;
    }
  } catch (e) {
    if (!(e instanceof ColorQRError)) throw e;
  }
  result.readTime = performance.now() - start;
  return result;
}

function work({ task }: Request): Promise<unknown> | unknown {
  if (task.name === "measure") return measure(task.image, task.reader, task.run);
  if (task.name === "scan") return scan(task.image, task.session);
  if (task.name === "decode") return decode(task.image);
  return locateByFinders(task.image);
}

self.onmessage = async ({ data: request }: MessageEvent<Request>) => {
  let reply: Reply;
  try {
    reply = { id: request.id, value: await work(request) };
  } catch (e) {
    reply = {
      id: request.id,
      error: e instanceof ColorQRError ? { code: e.code, message: e.message } : { message: "Could not read this image." },
    };
  }
  self.postMessage(reply);
};
