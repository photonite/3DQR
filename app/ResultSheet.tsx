"use client";

import { useEffect, useRef, useState } from "react";
import type { Content, Opened } from "../lib/color-qr/payload";
import { previewable } from "../lib/image";
import Output, { asText } from "./Output";
import Unlock from "./Unlock";

interface Props {
  read: Opened;
  onUnlock: (content: Content) => void;
  onScanAgain: () => void;
  onClose: () => void;
}

/** What was scanned, over the page: a sheet from the bottom on phones. */
export default function ResultSheet({ read, onUnlock, onScanAgain, onClose }: Props) {
  const content = "content" in read ? read.content : undefined;
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<boolean>();
  // Files and pictures are downloaded; other text is copied.
  const text =
    content && content.name === undefined && !previewable(content.data) ? asText(content.data) : undefined;

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
    // The password if one is needed; otherwise the first action, not the text above it.
    dialog.current!.querySelector<HTMLElement>(content ? "a[download], button:not([aria-pressed])" : "input")!.focus();
  }, [!content]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onClose={onClose}>
      <h2 id="sheet-title">Scanned</h2>
      {content ? (
        <Output id="scan-output" content={content} />
      ) : (
        "locked" in read && <Unlock id="scan-output" locked={read.locked} error={read.error} onUnlock={onUnlock} />
      )}
      <p id="copied" role="status">
        {copied === true && "Copied to the clipboard."}
        {copied === false && "Could not copy. Select the text instead."}
      </p>
      <div className="row">
        {text !== undefined && (
          <button className="primary" onClick={() => copy(text)}>
            {copied ? "Copied ✓" : "Copy"}
          </button>
        )}
        <button onClick={onScanAgain}>Scan again</button>
        <button onClick={() => dialog.current!.close()}>Close</button>
      </div>
    </dialog>
  );
}
