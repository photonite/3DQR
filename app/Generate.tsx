"use client";

import { useEffect, useState } from "react";
import { encode } from "../lib/color-qr/encode";
import { ColorQRError, DEFAULT_LEVEL, LEVELS, maxDataSize, type Level } from "../lib/color-qr/format";

function toPNG({ data, width, height }: ReturnType<typeof encode>): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.putImageData(new ImageData(data, width, height), 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the PNG."))), "image/png"),
  );
}

export default function Generate() {
  const [text, setText] = useState("");
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState<string>();

  const size = new TextEncoder().encode(text).length;
  const max = maxDataSize(level);

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  // A code for earlier input must not stay on offer.
  const clear = () => {
    setUrl(undefined);
    setError(undefined);
  };

  async function generate() {
    clear();
    try {
      const blob = await toPNG(encode(new TextEncoder().encode(text), level));
      setUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof ColorQRError ? e.message : "Could not generate the code.");
    }
  }

  return (
    <section>
      <h2>Generate</h2>
      <label htmlFor="text">Text</label>
      <textarea id="text" rows={6} value={text} onChange={(e) => (setText(e.target.value), clear())} />
      <div className="row">
        <label>
          Error correction{" "}
          <select value={level} onChange={(e) => (setLevel(e.target.value as Level), clear())}>
            {LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <span id="count" className={size > max ? "error" : undefined}>
          {size.toLocaleString("en-US")} / {max.toLocaleString("en-US")} bytes
        </span>
        <button onClick={generate}>Generate</button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {url && (
        <figure>
          {/* A blob URL: next/image has nothing to optimize here. */}
          <img src={url} alt="Generated color QR code" />
          <a href={url} download="color-qr.png">
            Download PNG
          </a>
        </figure>
      )}
    </section>
  );
}
