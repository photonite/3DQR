// All reading happens here, so that the page stays responsive.

import "./decoder";
import { decode } from "../lib/color-qr/decode";
import { detectMarkers } from "../lib/color-qr/detect";
import { ColorQRError } from "../lib/color-qr/format";
import { readFromCorners } from "../lib/color-qr/read";
import type { Pixels } from "../lib/vision/layout";
import type { Frame, Reply, Request } from "./reader";

/** Looks for a code in a camera frame. Not reading it is normal. */
async function scan(image: Pixels, sizes?: number): Promise<Frame> {
  const corners = detectMarkers(image);
  if (!corners) return {};
  try {
    return { corners, content: await readFromCorners(image, corners, { sizes }) };
  } catch (e) {
    if (!(e instanceof ColorQRError)) throw e;
    return { corners };
  }
}

function work({ task }: Request): Promise<unknown> | unknown {
  if (task.name === "scan") return scan(task.image, task.sizes);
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
