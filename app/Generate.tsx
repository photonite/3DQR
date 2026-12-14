"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { ENCRYPTION_OVERHEAD } from "../lib/color-qr/crypto";
import { encode, renderPart } from "../lib/color-qr/encode";
import { encodeHidden } from "../lib/color-qr/fill";
import { HIDDEN_OVERHEAD } from "../lib/color-qr/hidden";
import { writeGif } from "../lib/color-qr/gif";
import { makeSeries, SERIES_MODULES } from "../lib/color-qr/series";
import {
  ColorQRError,
  DEFAULT_LEVEL,
  LEVELS,
  maxDataSize,
  type Level,
} from "../lib/color-qr/format";
import {
  MAX_CONTENT_SIZE,
  MAX_SERIES_SIZE,
  pack,
  type Content,
  type Packed,
} from "../lib/color-qr/payload";
import Help from "./Help";
import Icon from "./Icon";
import PasswordField from "./PasswordField";
import Strength, { isWeak, useStrength } from "./Strength";
import { useDrop } from "./useDrop";

/** The largest code that a phone has been seen to scan. */
const SCANNABLE_MODULES = 89;
/** How long a code of an animation stays, in hundredths of a second. */
const SPEEDS = [
  { delay: 100, label: "Slow: 1 code a second" },
  { delay: 50, label: "Normal: 2 codes a second" },
  { delay: 25, label: "Fast: 4 codes a second" },
];
const DEFAULT_DELAY = 50;

function toPNG({
  data,
  width,
  height,
}: ReturnType<typeof encode>): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas
    .getContext("2d")!
    .putImageData(new ImageData(data, width, height), 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not create the PNG.")),
      "image/png",
    ),
  );
}

const number = (n: number) => n.toLocaleString("en-US");

/** Characters as a reader counts them: an emoji or an accented letter is one. */
const characters = (text: string) =>
  Array.from(new Intl.Segmenter().segment(text)).length;

export default function Generate() {
  const [text, setText] = useState("");
  /** A chosen file takes the text's place; the text is kept for when it is removed. */
  const [file, setFile] = useState<Content>();
  const [loading, setLoading] = useState(false);
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);
  /** Content as it would be stored, and which input that was worked out for. */
  const [measured, setMeasured] = useState<{
    of: string | Content;
    packed: Packed;
  }>();
  const [code, setCode] = useState<{ url: string; modules: number; frames?: number; delay?: number }>();
  /** Content as an animation of codes, which takes more. */
  const [animate, setAnimate] = useState(false);
  const [delay, setDelay] = useState(DEFAULT_DELAY);
  const [making, setMaking] = useState<string>();
  const [error, setError] = useState<string>();
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState("");
  /** A message hidden in a protected code, and its own password. */
  const [hide, setHide] = useState(false);
  const [message, setMessage] = useState("");
  const [secret, setSecret] = useState("");
  /** Bytes the hidden message takes once packed. */
  const [hiddenSize, setHiddenSize] = useState(0);
  const [insecure, setInsecure] = useState(false);
  const rating = useStrength(password, protect);
  const secretRating = useStrength(secret, protect && hide);
  const [busy, setBusy] = useState(false);
  const full = useRef<HTMLDialogElement>(null);
  /** Counts changes of the input, so that work for earlier input is dropped. */
  const latest = useRef(0);
  const chosen = useRef(0);

  const size = file ? file.data.length : new TextEncoder().encode(text).length;
  /** Only content too large for one code can be an animation. */
  const large = size > maxDataSize(level);
  const animating = animate && large;
  /** The most the content may be: of one code, or of an animation. */
  /** A protected single code is filled to its end, and may hold a hidden message. */
  const filled = protect && !animating;
  const hiding = filled && hide;
  const limit = animating ? MAX_SERIES_SIZE : MAX_CONTENT_SIZE;
  const max = animating ? MAX_SERIES_SIZE : maxDataSize(level);

  const input = file ?? text;
  // Never the size of an earlier input.
  const packed =
    measured && measured.of === input ? measured.packed : undefined;
  const stored =
    packed &&
    packed.stored.length +
      (protect ? ENCRYPTION_OVERHEAD : 0) +
      // The smallest block of the fill, and the message in it.
      (filled ? HIDDEN_OVERHEAD + (hiding ? hiddenSize : 0) : 0);

  const content = (): Content =>
    file ?? { data: new TextEncoder().encode(text) };

  useEffect(() => {
    let stale = false;
    const current = content();
    if (current.data.length > 0 && current.data.length <= MAX_SERIES_SIZE) {
      pack(current, undefined, MAX_SERIES_SIZE).then(
        (result) => !stale && setMeasured({ of: input!, packed: result }),
        () => {}, // "Generate" states what is wrong.
      );
    }
    return () => {
      stale = true;
    };
  }, [text, file]);

  useEffect(() => {
    let stale = false;
    const data = new TextEncoder().encode(message);
    if (!data.length || data.length > MAX_CONTENT_SIZE) return setHiddenSize(data.length);
    pack({ data }).then(
      (result) => !stale && setHiddenSize(result.stored.length),
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [message]);

  useEffect(() => setInsecure(!window.isSecureContext), []);

  useEffect(() => () => void (code && URL.revokeObjectURL(code.url)), [code]);

  // A code for earlier input must not stay on offer.
  const clear = () => {
    latest.current++;
    setCode(undefined);
    setError(undefined);
  };

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (picked) takeFile(picked);
  }

  /** Back to the text. */
  function removeFile() {
    clear();
    chosen.current++;
    setLoading(false);
    setFile(undefined);
  }

  async function takeFile(picked: File) {
    removeFile();
    const mine = chosen.current;
    // Before reading it: a huge file would fill the memory.
    if (picked.size > MAX_SERIES_SIZE) {
      setError(
        `The file is ${number(picked.size)} bytes; the most that can be packed is ${number(MAX_SERIES_SIZE)} bytes, as an animation.`,
      );
      return;
    }
    setLoading(true);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      if (mine === chosen.current) setFile({ data, name: picked.name });
    } catch {
      if (mine === chosen.current) setError("Could not read this file.");
    }
    if (mine === chosen.current) setLoading(false);
  }

  async function generate() {
    clear();
    const mine = latest.current;
    const current = content();
    if (protect && !password) {
      setError("Enter a password, or untick “Protect with a password”.");
      return;
    }
    if (hiding && !message) {
      setError("Enter the message to hide, or untick “Hide a message in the code”.");
      return;
    }
    if (hiding && !secret) {
      setError("Enter a password for the hidden message.");
      return;
    }
    setBusy(true);
    try {
      if (animating) {
        const parts = makeSeries(
          await pack(current, protect ? password : undefined, MAX_SERIES_SIZE),
        );
        const gif = await writeGif(
          parts.length,
          (i) => renderPart(parts[i]),
          delay,
          (done) => mine === latest.current && setMaking(`Making frame ${done} of ${parts.length}…`),
        );
        if (mine === latest.current)
          setCode({
            url: URL.createObjectURL(new Blob([gif as Uint8Array<ArrayBuffer>], { type: "image/gif" })),
            modules: SERIES_MODULES,
            frames: parts.length,
            delay,
          });
      } else {
        const packed = await pack(current, protect ? password : undefined);
        const image = filled
          ? (
              await encodeHidden(packed, level, {
                hidden: hiding ? { data: new TextEncoder().encode(message) } : undefined,
                password: secret,
                room: 0,
              })
            ).code
          : encode(packed, level);
        const blob = await toPNG(image);
        if (mine === latest.current)
          setCode({ url: URL.createObjectURL(blob), modules: image.modules });
      }
    } catch (e) {
      if (mine === latest.current)
        setError(
          e instanceof ColorQRError
            ? e.message
            : "Could not generate the code.",
        );
    } finally {
      setBusy(false);
      setMaking(undefined);
    }
  }

  // The whole panel takes a dropped file.
  const drop = useDrop(takeFile);
  const typed = useMemo(() => characters(text), [text]);
  /** Bytes the bar and the numbers beside it show: as stored, once that is known. */
  const taken = stored ?? size;

  return (
    <section className="card create droppable" {...drop}>
      {/* Covers the panel while a file is held over it. */}
      <p className="drop-notice" aria-hidden="true">
        <Icon path="M12 3v12M7 10l5 5 5-5M4 20h16" />
        Drop the file to put it in a code
      </p>
      <div className="form">
        {file ? (
          <p id="chosen">
            <strong>{file.name}</strong> · {number(file.data.length)} bytes
          </p>
        ) : (
          <div className="textbox">
            <textarea
              id="text"
              aria-label="Text"
              placeholder="Type or paste your text here"
              rows={4}
              value={text}
              onChange={(e) => (setText(e.target.value), clear())}
            />
            <p id="characters" className="counter">
              {number(typed)} {typed === 1 ? "character" : "characters"}
            </p>
          </div>
        )}
        <div className="file-area">
          {!file && <p className="or">or</p>}
          <div className="file-actions">
            {/* The browser's own picker would say "No file chosen" for a file already chosen. */}
            <div className="picker">
              <input
                id="source"
                type="file"
                onChange={chooseFile}
                aria-labelledby="source-title"
                aria-describedby="limits"
              />
              <label htmlFor="source" className="button">
                <span id="source-title">
                  {file ? "Choose another file" : "Upload or drop a file"}
                </span>
                <span id="limits" className="hint">
                  Up to {number(MAX_CONTENT_SIZE / 1_000)} KB, or {number(MAX_SERIES_SIZE / 1_000)} KB as an animation
                </span>
              </label>
            </div>
            {file && <button onClick={removeFile}>Remove file</button>}
          </div>
        </div>
        <div className="protect">
          {/* Ticking puts the field where the words were, so nothing below moves. */}
          <div className="protect-row">
            <label className="check">
              <input
                type="checkbox"
                aria-label="Protect with a password"
                checked={protect}
                onChange={(e) => (setProtect(e.target.checked), clear())}
              />
              {!protect && "Protect with a password"}
            </label>
            {protect && (
              <PasswordField
                id="code-key"
                label="Password"
                inline
                value={password}
                onChange={(v) => (setPassword(v), clear())}
              >
                {rating && <Strength rating={rating} />}
              </PasswordField>
            )}
            <Help id="help-protect" label="About password protection">
              The content is encrypted, so that only someone with the password
              can read it. The password is not saved anywhere. A lost password
              cannot be recovered, and neither can the content.
              {protect &&
                " The line in the field shows how hard the password is to guess. Anyone with a picture of the code can keep trying, so a longer and less common one is better."}
              {rating && !rating.failed && isWeak(rating.score) && rating.advice && ` ${rating.advice}`}
            </Help>
          </div>
          {protect && insecure && (
            <p className="warning">
              Passwords need a secure address: open this page over HTTPS.
            </p>
          )}
          {filled && (
            <>
              <div className="protect-row">
                <label className="check">
                  <input
                    id="hide"
                    type="checkbox"
                    checked={hide}
                    onChange={(e) => (setHide(e.target.checked), clear())}
                  />
                  Hide a message in the code
                </label>
                <Help id="help-hide" label="About hiding a message">
                  A second message is hidden in the free space of the code, locked with its own password. Scanning the
                  code with that password shows it instead of the content. A code with a password always has its free
                  space filled, so one with a message looks like one without. This hides the message, not that the code
                  is locked, and the code is larger by what the message takes.
                </Help>
              </div>
              {hiding && (
                <div className="hide-fields">
                  <label htmlFor="hidden-message">Message to hide</label>
                  <input
                    id="hidden-message"
                    value={message}
                    onChange={(e) => (setMessage(e.target.value), clear())}
                  />
                  <PasswordField
                    id="hidden-key"
                    label="Password of the hidden message"
                    value={secret}
                    onChange={(v) => (setSecret(v), clear())}
                  >
                    {secretRating && <Strength rating={secretRating} />}
                  </PasswordField>
                </div>
              )}
            </>
          )}
        </div>
        {(large || animating) && <div className="animate">
          <div className="protect-row">
            <label className="check">
              <input
                id="animate"
                type="checkbox"
                checked={animating}
                onChange={(e) => (setAnimate(e.target.checked), clear())}
              />
              Animation of codes, for more data
            </label>
            <Help id="help-animate" label="About animations">
              The content is split over many codes that play one after another, as a GIF you can download. Scan it
              with the camera and keep it pointed at the screen: the scan collects the codes it can read, in any
              order, and stops when it has the whole. It takes longer than one code, and holds up to{" "}
              {number(MAX_SERIES_SIZE / 1_000)} KB.
            </Help>
          </div>
          {animating && (
            <label className="field">
              <span>Speed</span>
              <select id="speed" value={delay} onChange={(e) => (setDelay(Number(e.target.value)), clear())}>
                {SPEEDS.map((s) => (
                  <option key={s.delay} value={s.delay}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>}
        <div className="levels">
          <div className="field-title">
            <span id="level-title">Error correction</span>
            <Help id="help-level" label="About error correction">
              Higher levels cope better with glare and damage but hold less. M
              suits most codes.
            </Help>
          </div>
          <div
            className="choices"
            role="radiogroup"
            aria-labelledby="level-title"
          >
            {LEVELS.map((l) => (
              <label key={l}>
                <input
                  type="radio"
                  name="level"
                  value={l}
                  checked={level === l}
                  disabled={animating}
                  onChange={() => (setLevel(l), clear())}
                />
                {l}
              </label>
            ))}
          </div>
        </div>
        <div className="size">
          <div className="field-title">
            {/* The limit applies to what is stored, which compression can make smaller than the content. */}
            <span id="count" className={taken > max ? "error" : undefined}>
              {/* Past the content limit, how much room a code has no longer matters. */}
              {size > limit
                ? `${number(size)} bytes, over the limit of ${number(limit)} bytes`
                : (stored !== undefined && stored !== size
                    ? `${number(size)} bytes, stored in ${number(stored)} / ${number(max)} bytes`
                    : `${number(size)} / ${number(max)} bytes`) +
                  (taken > max ? `, ${number(taken - max)} too many` : "")}
            </span>
            <Help id="help-size" label="About the size">
              Content is compressed when that helps. Smaller codes are easier to
              scan.
            </Help>
          </div>
          {/* The numbers above say the same to a screen reader. */}
          <div className={taken > max ? "bar over" : "bar"} aria-hidden="true">
            <span style={{ width: `${Math.min(100, (taken / max) * 100)}%` }} />
          </div>
          {!animating && taken > max && size <= MAX_SERIES_SIZE && (
            <p id="animate-hint" className="hint">
              This is more than one code holds. Tick “Animation of codes” to carry it in many.
            </p>
          )}
        </div>
        <button
          className="primary big"
          onClick={generate}
          disabled={busy || loading}
        >
          {busy ? (making ?? "Generating…") : "Generate"}
        </button>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      <div className={code ? "output" : "output empty"}>
        {code ? (
          <figure>
            {code.frames !== undefined && (
              <p id="frames" className="hint">
                {code.frames} codes, one round takes {Math.round((code.frames * (code.delay ?? DEFAULT_DELAY)) / 100)} s. Keep the
                camera on the screen until the scan is complete.
              </p>
            )}
            {code.modules > SCANNABLE_MODULES && (
              <p id="hard" className="warning">
                This code has {code.modules} squares per side and may be hard to
                scan with a camera. Uploading the downloaded PNG still works.
              </p>
            )}
            {/* On white in every theme. A blob URL: next/image has nothing to optimize here. */}
            <img
              className="code"
              src={code.url}
              alt={code.frames ? "Generated color QR animation" : "Generated color QR code"}
            />
            <figcaption className="row">
              <p className="hint">
                Open it full screen for another device to scan, or download it.
              </p>
              <button
                title="Show the code large for another device to scan"
                onClick={() => full.current!.showModal()}
              >
                Full screen
              </button>
              <a
                className="button"
                href={code.url}
                download={code.frames ? "color-qr.gif" : "color-qr.png"}
                title={code.frames ? "Save the animation as a GIF" : "Save the code as an image"}
              >
                {code.frames ? "Download GIF" : "Download PNG"}
              </a>
            </figcaption>
            {/* A modal dialog also closes with Escape and with Android's back action. */}
            <dialog
              ref={full}
              className="code-full"
              aria-label="Code on the full screen"
            >
              <img
                className="code"
                src={code.url}
                alt="Generated color QR code, full screen"
              />
              <button onClick={() => full.current!.close()}>Close</button>
            </dialog>
          </figure>
        ) : (
          <p className="placeholder">Your code will appear here.</p>
        )}
      </div>
    </section>
  );
}
