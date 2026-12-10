"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ColorQRError } from "../lib/color-qr/format";
import type { Content } from "../lib/color-qr/payload";
import type { Point } from "../lib/vision/layout";
import type { Corners } from "../lib/vision/sampling";
import { CornerPicker, loadPhoto, PhotoView, type Photo } from "./photo";
import Output from "./Output";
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

type Result = { content: Content } | { error: string } | { busy: true };

const message = (e: unknown) => (e instanceof ColorQRError ? e.message : "Could not read this image.");

export default function Read() {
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

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;
    const request = ++latest.current;
    job.current?.cancel();
    setPhoto(undefined);
    setMarking(false);
    setCorners([]);
    setHint(undefined);
    setResult({ busy: true });

    let loaded: Photo;
    try {
      loaded = await loadPhoto(file);
    } catch (e) {
      if (request === latest.current) setResult({ error: (e as Error).message });
      return;
    }
    if (request !== latest.current) return;
    setPhoto(loaded);
    try {
      const exact = await exactPixels(file);
      if (request !== latest.current) return;
      const decoding = decodeImage(exact);
      job.current = decoding;
      const content = await decoding.result;
      if (request === latest.current) setResult({ content });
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
      (content) => {
        if (!stale) setResult({ content });
      },
      (e) => {
        if (stale) return;
        setResult({ error: message(e) });
        // After a failure the corners can be marked again straight away.
        setCorners([]);
      },
    );
    return () => {
      stale = true;
      reading.cancel();
    };
  }, [photo, corners]);

  const outcome = (
    <>
      {result && "busy" in result && <p id="busy">Reading…</p>}
      {result && "error" in result && (
        <p role="alert" className="error">
          {result.error}
        </p>
      )}
      {result && "content" in result && <Output id="output" content={result.content} />}
    </>
  );

  return (
    <section className="card upload">
      <h2>Upload an image</h2>
      <label htmlFor="file">Color QR code: the PNG, or a photo (JPEG or PNG)</label>
      <input id="file" type="file" accept="image/png,image/jpeg" onChange={choose} />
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
    </section>
  );
}
