// All reading happens here, so that the page stays responsive.

import "./decoder";
import { noLayers, readChannels } from "../lib/color-qr/channels";
import { decode } from "../lib/color-qr/decode";
import { detectMarkers } from "../lib/color-qr/detect";
import { ColorQRError } from "../lib/color-qr/format";
import { readFromCorners } from "../lib/color-qr/read";
import type { Pixels } from "../lib/vision/layout";
import type { Frame, Measured, Reader, Reply, Request } from "./reader";

/** After this many frames in a row without markers, the layers read so far are forgotten. */
const LOST_FRAMES = 10;
/** Every so often a frame the channels could not read is given to the older reader, which copes with other cases. */
const FALLBACK_EVERY = 8;
/** The code sizes that reader tries: it is slow when it fails. */
const FALLBACK_SIZES = 2;

let scanning = { session: 0, held: noLayers(), lost: 0, tried: 0 };

/** Looks for a code in a camera frame. Not reading it is normal. */
async function scan(image: Pixels, session: number): Promise<Frame> {
  if (scanning.session !== session) scanning = { session, held: noLayers(), lost: 0, tried: 0 };
  const corners = detectMarkers(image);
  if (!corners) {
    if (++scanning.lost >= LOST_FRAMES) scanning.held.fill(undefined);
    return {};
  }
  scanning.lost = 0;
  try {
    const { content } = await readChannels(image, corners, scanning.held);
    if (content) return { corners, content };
    if (++scanning.tried % FALLBACK_EVERY !== 0) return { corners };
    return { corners, content: await readFromCorners(image, corners, { sizes: FALLBACK_SIZES }) };
  } catch (e) {
    if (!(e instanceof ColorQRError)) throw e;
    return { corners };
  }
}

/** What a scan test run carries from frame to frame, as a scan would. */
let testing = { run: 0, marked: 0, held: noLayers() };

/** Reads a frame as the scanner would with this reader, and times it. */
async function measure(image: Pixels, reader: Reader, run: number): Promise<Measured> {
  if (testing.run !== run) testing = { run, marked: 0, held: noLayers() };
  let start = performance.now();
  const corners = detectMarkers(image);
  const findTime = performance.now() - start;
  const result = { markers: !!corners, read: false, layers: 0, findTime, readTime: 0 };
  if (!corners) return result;

  start = performance.now();
  try {
    if (reader === "channels") {
      const { content, read } = await readChannels(image, corners, testing.held);
      result.read = !!content;
      result.layers = read;
    } else {
      // The scanner's own choice of effort: all sizes on every fifth frame with markers.
      await readFromCorners(image, corners, { sizes: testing.marked++ % 5 === 4 ? undefined : 2 });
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
  if (task.name === "detect") return detectMarkers(task.image);
  return readFromCorners(task.image, task.corners);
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
