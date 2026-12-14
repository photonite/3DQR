// What the scanner does with the frames of a camera, one at a time. Kept apart from the worker
// that runs it, so that it can be tested.

import { noLayers, readChannels } from "./channels";
import { ColorQRError } from "./format";
import { locateByFinders } from "./locate";
import { MAX_SERIES_SIZE, unpack, type Outcome } from "./payload";
import { readFromCorners } from "./read";
import { Collector } from "./series";
import type { Pixels } from "../vision/layout";
import type { Corners } from "../vision/sampling";

/** What one camera frame showed. */
export interface ScanFrame {
  corners?: Corners;
  content?: Outcome;
  /** Set while the frames of an animation are being collected: the independent ones held, and needed. */
  series?: { have: number; need: number };
}

/** After this many frames in a row without a code, the layers read so far are forgotten. */
const LOST_FRAMES = 10;
/** Every so often a frame the channels could not read is given to the older reader, which copes with other cases. */
const FALLBACK_EVERY = 8;
/** The code sizes that reader tries: it is slow when it fails. */
const FALLBACK_SIZES = 2;

let scanning = { session: 0, held: noLayers(), lost: 0, tried: 0, series: false, collector: new Collector() };

/** Looks for a code in a camera frame. Not reading it is normal. */
export async function scan(image: Pixels, session: number): Promise<ScanFrame> {
  if (scanning.session !== session) scanning = { session, held: noLayers(), lost: 0, tried: 0, series: false, collector: new Collector() };
  const corners = await locateByFinders(image);
  if (!corners) {
    if (++scanning.lost >= LOST_FRAMES) {
      scanning.held.fill(undefined);
      scanning.series = false;
    }
    return { series: scanning.collector.progress };
  }
  scanning.lost = 0;
  try {
    // The frames of an animation differ, so a frame is read whole or not at all.
    const { content } = await readChannels(image, corners, scanning.series ? noLayers() : scanning.held);
    if (content && "part" in content) {
      scanning.series = true;
      scanning.held.fill(undefined);
      const progress = scanning.collector.add(content.part);
      if (progress?.done) {
        const whole = await unpack({ ...progress.done, limit: MAX_SERIES_SIZE });
        scanning.collector.reset();
        scanning.series = false;
        return { corners, content: whole };
      }
      return { corners, series: progress && { have: progress.have, need: progress.need } };
    }
    if (content) return { corners, content };
    if (scanning.series || ++scanning.tried % FALLBACK_EVERY !== 0) return { corners, series: scanning.collector.progress };
    return { corners, content: await readFromCorners(image, corners, { sizes: FALLBACK_SIZES, refine: false }) };
  } catch (e) {
    if (!(e instanceof ColorQRError)) throw e;
    return { corners, series: scanning.collector.progress };
  }
}

