"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ChangeEvent, type Ref } from "react";
import { ColorQRError } from "../lib/color-qr/format";
import { attempt, type Opened, type Outcome } from "../lib/color-qr/payload";
import type { Point } from "../lib/vision/layout";
import type { Corners } from "../lib/vision/sampling";
import { CornerPicker, loadPhoto, PhotoView, type Photo } from "./photo";
import Icon from "./Icon";
import Output from "./Output";
import Unlock from "./Unlock";
import { decodeImage, findMarkers, readMarked, type Job } from "./reader";

/** The file's exact colors: no color management, no alpha premultiplying. */
async function exactPixels(file: File) {
  const bitmap = await createImageBitmap(file, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

type Result = Opened | { failed: string } | { busy: true };

const message = (e: unknown) => (e instanceof ColorQRError ? e.message : "Could not read this image.");

/** How the panel around the upload button hands over a file dropped on it. */
export interface Upload {
  read: (file: File) => void;
}

export default function Read({ password, ref }: { password: string; ref?: Ref<Upload> }) {
  const [result, setResult] = useState<Result>();
  /** The chosen image. */
  const [photo, setPhoto] = useState<Photo>();
  /** Set when the file could not be read directly and is read as a photo. */
  const [marking, setMarking] = useState(false);
  const [corners, setCorners] = useState<Point[]>([]);
  const [hint, setHint] = useState<string>();
  const latest = useRef(0);
  /** The reading started for the chosen file, so that choosing another one abandons it. */
  const job = useRef<Job<unknown>>(undefined);
  /** The newest password, for readings already under way. */
  const secret = useRef(password);
  useEffect(() => {
    secret.current = password;
  }, [password]);

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (file) read(file);
  }

  /** Back to the two buttons, abandoning any reading under way. */
  function clear() {
    latest.current++;
    job.current?.cancel();
    setPhoto(undefined);
    setMarking(false);
    setCorners([]);
    setHint(undefined);
    setResult(undefined);
  }

  async function read(file: File) {
    clear();
    const request = latest.current;
    setResult({ busy: true });

    let loaded: Photo;
    try {
      loaded = await loadPhoto(file);
    } catch (e) {
      if (request === latest.current) setResult({ failed: (e as Error).message });
      return;
    }
    if (request !== latest.current) return;
    setPhoto(loaded);
    try {
      const exact = await exactPixels(file);
      if (request !== latest.current) return;
      const decoding = decodeImage(exact);
      job.current = decoding;
      const opened = await attempt(await decoding.result, secret.current);
      if (request === latest.current) setResult(opened);
    } catch (e) {
      if (request !== latest.current) return;
      const finding = findMarkers(loaded.pixels);
      job.current = finding;
      const found = await finding.result.catch(() => undefined);
      if (request !== latest.current) return;
      setMarking(true);
      setResult(undefined);
      if (found) {
        // Placed like clicks, so that reading and starting over work the same way.
        setCorners([...found]);
        setHint("The markers were found automatically. If reading fails, mark them yourself.");
      } else {
        setHint(
          `Could not read the file directly: ${message(e)} The markers were not found: if this is a photo of a code, mark them.`,
        );
      }
    }
  }

  /** The user marked a corner or started over: an earlier outcome no longer applies. */
  function mark(next: Point[]) {
    setCorners(next);
    setResult(undefined);
  }

  useEffect(() => {
    if (!photo || corners.length !== 4) return;
    setResult({ busy: true });
    let stale = false;
    const reading = readMarked(photo.pixels, corners as unknown as Corners);
    reading.result.then(
      async (read: Outcome) => {
        const opened = await attempt(read, secret.current);
        if (!stale) setResult(opened);
      },
      (e) => {
        if (stale) return;
        setResult({ failed: message(e) });
        // After a failure the corners can be marked again straight away.
        setCorners([]);
      },
    );
    return () => {
      stale = true;
      reading.cancel();
    };
  }, [photo, corners]);

  useImperativeHandle(ref, () => ({ read }));
  /** Whether there is something to show, which needs the panel's full width. */
  const used = !!(photo || result);

  const outcome = (
    <>
      {result && "busy" in result && <p id="busy">Reading…</p>}
      {result && "failed" in result && (
        <p role="alert" className="error">
          {result.failed}
        </p>
      )}
      {result && "locked" in result && (
        <Unlock id="output" locked={result.locked} error={result.error} onUnlock={(content) => setResult({ content })} />
      )}
      {result && "content" in result && <Output id="output" content={result.content} />}
    </>
  );

  return (
    <div className={used ? "way upload used" : "way upload"}>
      {used && (
        <button className="clear" title="Remove the image and its result" onClick={clear}>
          <Icon path="M6 6l12 12M18 6L6 18" />
          Clear
        </button>
      )}
      {/* The label is the button; the browser's own picker would say "No file chosen" after one was. */}
      <input id="file" type="file" accept="image/png,image/jpeg" onChange={choose} hidden={used} aria-describedby="upload-hint" />
      {!used && (
        <label htmlFor="file" className="tile">
          <Icon path="M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5h.01" />
          <span className="tile-title">Upload an image</span>
          <span id="upload-hint" className="hint">
            Choose a downloaded code, or a photo of one. You can also drop it here.
          </span>
        </label>
      )}
      {photo ? (
        // Side by side on wide screens.
        <div className="upload-body">
          <div>
            {marking ? (
              <>
                <p id="hint">{hint}</p>
                <CornerPicker photo={photo} corners={corners} onChange={mark} done="All corners marked." fit />
              </>
            ) : (
              <PhotoView photo={photo} />
            )}
          </div>
          <div>{outcome}</div>
        </div>
      ) : (
        outcome
      )}
    </div>
  );
}
