"use client";

import { useRef, useState, type ChangeEvent } from "react";
import "./decoder";
import { decode } from "../lib/color-qr/decode";
import { ColorQRError } from "../lib/color-qr/format";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

async function pixels(file: File) {
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (!PNG_SIGNATURE.every((byte, i) => head[i] === byte)) throw new Error("Please choose a PNG image.");
  // Keep the file's exact colors: no color management, no alpha premultiplying.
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

export default function Read() {
  const [result, setResult] = useState<Result>();
  const latest = useRef(0);

  async function read(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;
    const request = ++latest.current;
    setResult({ busy: true });
    let next: Result;
    try {
      const data = await decode(await pixels(file));
      try {
        next = { text: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data) };
      } catch {
        next = { binarySize: data.length };
      }
    } catch (e) {
      const known = e instanceof ColorQRError || (e instanceof Error && e.message.startsWith("Please"));
      next = { error: known ? (e as Error).message : "Could not read this image." };
    }
    if (request === latest.current) setResult(next);
  }

  return (
    <section>
      <h2>Read</h2>
      <label htmlFor="file">Color QR code (PNG)</label>
      <input id="file" type="file" accept="image/png" onChange={read} />
      {result && "busy" in result && <p>Reading…</p>}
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
