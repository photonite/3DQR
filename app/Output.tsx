"use client";

import { useEffect, useState } from "react";
import type { Content } from "../lib/color-qr/payload";
import { previewable, type ImageInfo } from "../lib/image";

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

/** A blob URL for the data, for as long as it is on screen. */
export function useBlobUrl(data: Uint8Array | undefined, type: string): string | undefined {
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    if (!data) return;
    const made = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type }));
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
      setUrl(undefined);
    };
  }, [data, type]);

  return url;
}

/** What a picture without a name is saved as. */
export const unnamed = (image?: ImageInfo) => `color-qr.${image ? image.type.slice("image/".length) : "bin"}`;

/**
 * A link that saves the data. Typed as unknown binary data, so that the browser
 * downloads it and never opens it: a code can carry anything.
 */
export function Download({ data, name, onClick }: { data: Uint8Array; name: string; onClick?: () => void }) {
  const url = useBlobUrl(data, "application/octet-stream");

  return (
    // Focusable from the start: the address arrives a moment after the link.
    <a className="button primary" href={url} download={name} tabIndex={0} onClick={onClick}>
      Download
    </a>
  );
}

/** A picture, shown by its bytes. An image element runs nothing that a file might carry. */
function Preview({ data, type, name }: { data: Uint8Array; type: string; name: string }) {
  const url = useBlobUrl(data, type);
  return <img className="received" src={url} alt={name} />;
}

/** What was read: text, a picture, or a file to save. */
export default function Output({ id, content: { data, name } }: { id: string; content: Content }) {
  const image = previewable(data);
  const text = image ? undefined : asText(data);
  if (name === undefined) {
    if (image) {
      return (
        <div className="file">
          <p id={id}>The content is an image, {bytes(data.length)}.</p>
          <Preview data={data} type={image.type} name="Received image" />
          <Download data={data} name={unnamed(image)} />
        </div>
      );
    }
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
      {image && <Preview data={data} type={image.type} name={name} />}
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
