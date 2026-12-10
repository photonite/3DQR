"use client";

import { useEffect, useRef, useState } from "react";
import Output, { type Content } from "./Output";

interface Props {
  content: Content;
  onScanAgain: () => void;
  onClose: () => void;
}

/** What was scanned, over the page: a sheet from the bottom on phones. */
export default function ResultSheet({ content, onScanAgain, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<boolean>();

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
    // The first button, not the text above it.
    dialog.current!.querySelector("button")!.focus();
  }, []);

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
      <Output id="scan-output" content={content} />
      <p id="copied" role="status">
        {copied === true && "Copied to the clipboard."}
        {copied === false && "Could not copy. Select the text instead."}
      </p>
      <div className="row">
        {"text" in content && (
          <button className="primary" onClick={() => copy(content.text)}>
            {copied ? "Copied ✓" : "Copy"}
          </button>
        )}
        <button onClick={onScanAgain}>Scan again</button>
        <button onClick={() => dialog.current!.close()}>Close</button>
      </div>
    </dialog>
  );
}
