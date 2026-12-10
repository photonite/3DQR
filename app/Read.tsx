"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import "./decoder";
import { decode } from "../lib/color-qr/decode";
import { detectMarkers } from "../lib/color-qr/detect";
import { ColorQRError } from "../lib/color-qr/format";
import { readFromCorners } from "../lib/color-qr/read";
import type { Point } from "../lib/vision/layout";
import type { Corners } from "../lib/vision/sampling";
import { CornerPicker, loadPhoto, type Photo } from "./photo";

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

type Result = { text: string } | { binarySize: number } | { error: string } | { busy: true };

function show(data: Uint8Array): Result {
  try {
    return { text: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data) };
  } catch {
    return { binarySize: data.length };
  }
}

const message = (e: unknown) => (e instanceof ColorQRError ? e.message : "Could not read this image.");

export default function Read() {
  const [result, setResult] = useState<Result>();
  /** Set when the file could not be read directly and is read as a photo. */
  const [photo, setPhoto] = useState<Photo>();
  const [corners, setCorners] = useState<Point[]>([]);
  const [hint, setHint] = useState<string>();
  const latest = useRef(0);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;
    const request = ++latest.current;
    setPhoto(undefined);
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
    try {
      const data = await decode(await exactPixels(file));
      if (request === latest.current) setResult(show(data));
    } catch (e) {
      // Let the browser show that work continues.
      await new Promise((resolve) => setTimeout(resolve, 50));
      if (request !== latest.current) return;
      const found = detectMarkers(loaded.pixels);
      setPhoto(loaded);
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
    // Let the browser show that work started.
    const timer = setTimeout(async () => {
      let next: Result;
      try {
        next = show(await readFromCorners(photo.pixels, corners as unknown as Corners));
      } catch (e) {
        next = { error: message(e) };
      }
      if (stale) return;
      setResult(next);
      // After a failure the corners can be marked again straight away.
      if ("error" in next) setCorners([]);
    }, 50);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [photo, corners]);

  return (
    <section>
      <h2>Read</h2>
      <label htmlFor="file">Color QR code: the PNG, or a photo (JPEG or PNG)</label>
      <input id="file" type="file" accept="image/png,image/jpeg" onChange={choose} />
      {photo && (
        <>
          <p id="hint">{hint}</p>
          <CornerPicker photo={photo} corners={corners} onChange={mark} done="All corners marked." />
        </>
      )}
      {result && "busy" in result && <p id="busy">Reading…</p>}
      {result && "error" in result && (
        <p role="alert" className="error">
          {result.error}
        </p>
      )}
      {result && "binarySize" in result && (
        <p id="output">The content is binary data, {result.binarySize.toLocaleString("en-US")} bytes.</p>
      )}
      {result && "text" in result && (
        <>
          <label htmlFor="output">Decoded text</label>
          <textarea id="output" rows={6} readOnly value={result.text} />
        </>
      )}
    </section>
  );
}
