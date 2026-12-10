"use client";

import { useEffect, useState } from "react";
import type { Content } from "../lib/color-qr/payload";

/** How much of a file's text is shown. */
const PREVIEW_LIMIT = 100_000;

export function asText(data: Uint8Array): string | undefined {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
  } catch {
    return undefined;
  }
}

const bytes = (length: number) => `${length.toLocaleString("en-US")} bytes`;

/**
 * A link that saves the data. Typed as unknown binary data, so that the browser
 * downloads it and never opens it: a code can carry anything.
 */
function Download({ data, name }: { data: Uint8Array; name: string }) {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    const made = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type: "application/octet-stream" }));
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [data]);

  return (
    // Focusable from the start: the address arrives a moment after the link.
    <a className="button primary" href={url} download={name} tabIndex={0}>
      Download
    </a>
  );
}

/** What was read: text, or a file to save. */
export default function Output({ id, content: { data, name } }: { id: string; content: Content }) {
  const text = asText(data);
  if (name === undefined) {
    if (text !== undefined) {
      return (
        <>
          <label htmlFor={id}>Decoded text</label>
          <textarea id={id} rows={6} readOnly value={text} />
        </>
      );
    }
    return (
      <div className="file">
        <p id={id}>The content is binary data, {bytes(data.length)}.</p>
        <Download data={data} name="color-qr.bin" />
      </div>
    );
  }
  return (
    <div className="file">
      <p id={`${id}-file`}>
        <strong>{name}</strong> · {bytes(data.length)}
      </p>
      <Download data={data} name={name} />
      {text !== undefined && (
        <>
          <label htmlFor={id}>
            File content{text.length > PREVIEW_LIMIT && " (the beginning; the download has all of it)"}
          </label>
          <textarea id={id} rows={6} readOnly value={text.slice(0, PREVIEW_LIMIT)} />
        </>
      )}
    </div>
  );
}
