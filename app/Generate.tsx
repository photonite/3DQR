"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ENCRYPTION_OVERHEAD } from "../lib/color-qr/crypto";
import { encode } from "../lib/color-qr/encode";
import { ColorQRError, DEFAULT_LEVEL, LEVELS, maxDataSize, type Level } from "../lib/color-qr/format";
import { MAX_CONTENT_SIZE, pack, type Content, type Packed } from "../lib/color-qr/payload";
import PasswordField from "./PasswordField";
import Strength from "./Strength";

/** The largest code that a phone has been seen to scan. */
const SCANNABLE_MODULES = 89;

function toPNG({ data, width, height }: ReturnType<typeof encode>): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.putImageData(new ImageData(data, width, height), 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the PNG."))), "image/png"),
  );
}

const number = (n: number) => n.toLocaleString("en-US");

export default function Generate() {
  const [source, setSource] = useState<"text" | "file">("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<Content>();
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);
  /** Content as it would be stored, and which input that was worked out for. */
  const [measured, setMeasured] = useState<{ of: string | Content; packed: Packed }>();
  const [code, setCode] = useState<{ url: string; modules: number }>();
  const [error, setError] = useState<string>();
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState("");
  const [insecure, setInsecure] = useState(false);
  const [busy, setBusy] = useState(false);
  const full = useRef<HTMLDialogElement>(null);
  /** Counts changes of the input, so that work for earlier input is dropped. */
  const latest = useRef(0);
  const chosen = useRef(0);

  const max = maxDataSize(level);
  const size = source === "text" ? new TextEncoder().encode(text).length : (file?.data.length ?? 0);

  const input = source === "text" ? text : file;
  // Never the size of an earlier input.
  const packed = measured && measured.of === input ? measured.packed : undefined;
  const stored = packed && packed.stored.length + (protect ? ENCRYPTION_OVERHEAD : 0);

  const content = (): Content | undefined =>
    source === "text" ? { data: new TextEncoder().encode(text) } : file;

  useEffect(() => {
    let stale = false;
    const current = content();
    if (current && current.data.length > 0 && current.data.length <= MAX_CONTENT_SIZE) {
      pack(current).then(
        (result) => !stale && setMeasured({ of: input!, packed: result }),
        () => {}, // "Generate" states what is wrong.
      );
    }
    return () => {
      stale = true;
    };
  }, [source, text, file]);

  useEffect(() => setInsecure(!window.isSecureContext), []);

  useEffect(() => () => void (code && URL.revokeObjectURL(code.url)), [code]);

  // A code for earlier input must not stay on offer.
  const clear = () => {
    latest.current++;
    setCode(undefined);
    setError(undefined);
  };

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!picked) return;
    clear();
    setFile(undefined);
    const mine = ++chosen.current;
    // Before reading it: a huge file would fill the memory.
    if (picked.size > MAX_CONTENT_SIZE) {
      setError(`The file is ${number(picked.size)} bytes; the most that can be packed is ${number(MAX_CONTENT_SIZE)} bytes.`);
      return;
    }
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      if (mine === chosen.current) setFile({ data, name: picked.name });
    } catch {
      if (mine === chosen.current) setError("Could not read this file.");
    }
  }

  async function generate() {
    clear();
    const mine = latest.current;
    const current = content();
    if (!current) {
      setError("Choose a file first.");
      return;
    }
    if (protect && !password) {
      setError("Enter a password, or untick “Protect with a password”.");
      return;
    }
    setBusy(true);
    try {
      const image = encode(await pack(current, protect ? password : undefined), level);
      const blob = await toPNG(image);
      if (mine === latest.current) setCode({ url: URL.createObjectURL(blob), modules: image.modules });
    } catch (e) {
      if (mine === latest.current) setError(e instanceof ColorQRError ? e.message : "Could not generate the code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <fieldset className="sources">
        <legend>What to put in the code</legend>
        {(["text", "file"] as const).map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="source"
              checked={source === value}
              onChange={() => (setSource(value), clear())}
            />
            {value === "text" ? "Text" : "File"}
          </label>
        ))}
      </fieldset>
      {source === "text" ? (
        <>
          <label htmlFor="text">Text</label>
          <textarea id="text" rows={6} value={text} onChange={(e) => (setText(e.target.value), clear())} />
        </>
      ) : (
        <>
          {/* The browser's own picker would say "No file chosen" for a file already chosen. */}
          <div className="picker">
            <input id="source" type="file" onChange={chooseFile} />
            <label htmlFor="source" className="button">
              {file ? "Choose another file" : "Choose a file"}
            </label>
          </div>
          {file && (
            <p id="chosen">
              <strong>{file.name}</strong> · {number(file.data.length)} bytes
            </p>
          )}
        </>
      )}
      <div className="protect">
        <label className="check">
          <input type="checkbox" checked={protect} onChange={(e) => (setProtect(e.target.checked), clear())} />
          Protect with a password
        </label>
        {protect && (
          <>
            <PasswordField id="password" label="Password" value={password} onChange={(v) => (setPassword(v), clear())} />
            <Strength password={password} />
            <p className="note">A lost password cannot be recovered, and neither can the content.</p>
            {insecure && <p className="warning">Passwords need a secure address: open this page over HTTPS.</p>}
          </>
        )}
      </div>
      <div className="row">
        <label>
          Error correction{" "}
          <select value={level} onChange={(e) => (setLevel(e.target.value as Level), clear())}>
            {LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        {/* The limit applies to what is stored, which compression can make smaller than the content. */}
        <span id="count" className={stored !== undefined && stored > max ? "error" : undefined}>
          {stored !== undefined && stored !== size
            ? `${number(size)} bytes, stored in ${number(stored)} / ${number(max)} bytes`
            : `${number(size)} / ${number(max)} bytes`}
        </span>
        <button className="primary" onClick={generate} disabled={busy}>
          {busy ? "Generating…" : "Generate"}
        </button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {code && (
        <figure>
          {code.modules > SCANNABLE_MODULES && (
            <p id="hard" className="warning">
              This code has {code.modules} squares per side and may be hard to scan with a camera. Uploading the
              downloaded PNG still works.
            </p>
          )}
          {/* On white in every theme. A blob URL: next/image has nothing to optimize here. */}
          <img className="code" src={code.url} alt="Generated color QR code" />
          <figcaption className="row">
            <button onClick={() => full.current!.showModal()}>Full screen</button>
            <a className="button" href={code.url} download="color-qr.png">
              Download PNG
            </a>
          </figcaption>
          {/* A modal dialog also closes with Escape and with Android's back action. */}
          <dialog ref={full} className="code-full" aria-label="Code on the full screen">
            <img className="code" src={code.url} alt="Generated color QR code, full screen" />
            <button onClick={() => full.current!.close()}>Close</button>
          </dialog>
        </figure>
      )}
    </section>
  );
}
