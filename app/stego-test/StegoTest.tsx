"use client";

import { useEffect, useRef, useState } from "react";
import { ColorQRError } from "../../lib/color-qr/format";
import type { KeyCache } from "../../lib/color-qr/crypto";
import { encodeHidden } from "../../lib/color-qr/fill";
import { openEither, spread, type Spread } from "../../lib/color-qr/hidden";
import { pack, type Content, type Locked } from "../../lib/color-qr/payload";
import PasswordField from "../PasswordField";
import { loadPhoto } from "../photo";
import { decodeImage, scanFrame, type Job, type Frame } from "../reader";

const ROOMS = [0, 100, 300, 1000, 3000];
const encoder = new TextEncoder();

const shown = (content: Content) => {
  const text = new TextDecoder("utf-8", { fatal: false }).decode(content.data);
  return content.name !== undefined ? `File ${content.name}, ${content.data.length} bytes` : text;
};

const say = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Made {
  modules: number;
  room: number;
  used: number;
  tail: number;
  decoy: boolean;
}

interface Comparison {
  secret: Spread;
  decoy: Spread;
}

export default function StegoTest() {
  const [publicText, setPublicText] = useState("A public note");
  const [first, setFirst] = useState("");
  const [hiddenText, setHiddenText] = useState("");
  const [second, setSecond] = useState("");
  const [room, setRoom] = useState(300);
  const [made, setMade] = useState<Made>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [comparison, setComparison] = useState<Comparison>();
  const canvas = useRef<HTMLCanvasElement>(null);

  const [password, setPassword] = useState("");
  const [result, setResult] = useState<{ kind: string; text: string }>();
  const [camera, setCamera] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef(0);
  const stream = useRef<MediaStream>(undefined);
  const job = useRef<Job<Frame>>(undefined);
  const secret = useRef(password);
  const keys = useRef<KeyCache>(new Map());
  secret.current = password;

  function release() {
    session.current++;
    job.current?.cancel();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = undefined;
    if (video.current) video.current.srcObject = null;
    setCamera(false);
  }
  useEffect(() => release, []);

  async function build(withHidden: boolean) {
    const packed = await pack({ data: encoder.encode(publicText) }, first);
    return encodeHidden(packed, "M", {
      hidden: withHidden ? { data: encoder.encode(hiddenText || "hidden") } : undefined,
      password: second,
      room,
      // The room is the user's choice here: a larger message is refused, not made room for.
      grow: false,
    });
  }

  async function make() {
    setError(undefined);
    setComparison(undefined);
    if (!publicText) return setError("Enter the public text.");
    if (!first) return setError("Enter the password of the public text.");
    if (hiddenText && !second) return setError("Enter the password of the hidden message.");
    setBusy(true);
    try {
      const hidden = await build(!!hiddenText);
      const { code } = hidden;
      const c = canvas.current!;
      c.width = code.width;
      c.height = code.height;
      c.getContext("2d")!.putImageData(new ImageData(code.data, code.width, code.height), 0, 0);
      setMade({ modules: code.modules, room: hidden.room, used: hidden.used, tail: hidden.tail.length, decoy: !hiddenText });
    } catch (e) {
      setMade(undefined);
      setError(say(e));
    } finally {
      setBusy(false);
    }
  }

  async function compare() {
    setError(undefined);
    if (!first || !second) return setError("Enter both passwords.");
    setBusy(true);
    try {
      const [a, b] = [await build(true), await build(false)];
      setComparison({ secret: spread(a.tail), decoy: spread(b.tail) });
    } catch (e) {
      setError(say(e));
    } finally {
      setBusy(false);
    }
  }

  /** What a read code gives with the password typed. */
  async function opened(locked: Locked) {
    try {
      const { content, hidden } = await openEither(locked, secret.current, keys.current);
      setResult({ kind: hidden ? "Hidden message" : "Public content", text: shown(content) });
    } catch (e) {
      setResult({ kind: e instanceof ColorQRError && e.code === "WRONG_PASSWORD" ? "Wrong password" : "Error", text: say(e) });
    }
  }

  async function take(outcome: Awaited<ReturnType<typeof decodeImage>["result"]>) {
    if ("locked" in outcome) return opened(outcome.locked);
    setResult({ kind: "Not locked", text: shown(outcome) });
  }

  async function photo(file: File | undefined) {
    if (!file) return;
    setResult(undefined);
    if (!password) return setResult({ kind: "Password", text: "Enter the password first." });
    try {
      const { pixels } = await loadPhoto(file);
      await take(await decodeImage(pixels).result);
    } catch (e) {
      setResult({ kind: "Could not read", text: say(e) });
    }
  }

  async function start() {
    setResult(undefined);
    if (!password) return setResult({ kind: "Password", text: "Enter the password first." });
    keys.current = new Map();
    const mine = ++session.current;
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } },
      });
      if (mine !== session.current) return media.getTracks().forEach((t) => t.stop());
      stream.current = media;
      video.current!.srcObject = media;
      await video.current!.play();
      setCamera(true);
      const grab = document.createElement("canvas");
      const context = grab.getContext("2d", { willReadFrequently: true })!;
      while (mine === session.current) {
        const source = video.current!;
        if (!source.videoWidth) {
          await pause(100);
          continue;
        }
        grab.width = source.videoWidth;
        grab.height = source.videoHeight;
        context.drawImage(source, 0, 0);
        job.current = scanFrame(context.getImageData(0, 0, grab.width, grab.height), mine);
        const frame = await job.current.result;
        if (mine !== session.current) return;
        if (frame.content) {
          release();
          return take(frame.content);
        }
      }
    } catch (e) {
      if (mine === session.current) {
        release();
        setResult({ kind: "Camera", text: say(e) });
      }
    }
  }

  return (
    <section className="card">
      <h2>Make</h2>
      <div className="stego-form">
        <label htmlFor="public-text">Public text</label>
        <input id="public-text" value={publicText} onChange={(e) => setPublicText(e.target.value)} />
        <PasswordField id="first-password" label="Password of the public text" value={first} onChange={setFirst} />
        <label htmlFor="hidden-text">Hidden text (leave empty for a decoy)</label>
        <input id="hidden-text" value={hiddenText} onChange={(e) => setHiddenText(e.target.value)} />
        <PasswordField id="second-password" label="Password of the hidden text" value={second} onChange={setSecond} />
        <label htmlFor="room">Room to keep for the hidden text</label>
        <select id="room" value={room} onChange={(e) => setRoom(Number(e.target.value))}>
          {ROOMS.map((r) => (
            <option key={r} value={r}>
              {r} bytes
            </option>
          ))}
        </select>
      </div>
      <p>
        <button className="primary" onClick={make} disabled={busy}>
          {busy ? "Working…" : "Make the code"}
        </button>{" "}
        <button onClick={compare} disabled={busy}>
          Compare a secret and a decoy
        </button>
      </p>
      {error && (
        <p id="stego-error" className="error" role="alert">
          {error}
        </p>
      )}
      {made && (
        <p id="stego-made" className="hint">
          {made.decoy ? "A decoy: nothing is hidden. " : "A hidden message. "}
          {made.modules} squares per side. The code holds {made.tail} bytes of free space: room for {made.room} bytes of
          hidden message{made.decoy ? "" : `, of which ${made.used} are used`}.
        </p>
      )}
      <canvas ref={canvas} className="code test-code" hidden={!made} aria-label="Code with a hidden message" />
      {comparison && (
        <table id="stego-compare">
          <thead>
            <tr>
              <th />
              <th>Secret</th>
              <th>Decoy</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Bytes</td>
              <td>{comparison.secret.length}</td>
              <td>{comparison.decoy.length}</td>
            </tr>
            <tr>
              <td>Mean byte (127.5 if random)</td>
              <td>{comparison.secret.mean.toFixed(1)}</td>
              <td>{comparison.decoy.mean.toFixed(1)}</td>
            </tr>
            <tr>
              <td>Chi-square (15 if random)</td>
              <td>{comparison.secret.chiSquare.toFixed(1)}</td>
              <td>{comparison.decoy.chiSquare.toFixed(1)}</td>
            </tr>
            <tr>
              <td>Share of set bits (0.5 if random)</td>
              <td>{comparison.secret.ones.toFixed(3)}</td>
              <td>{comparison.decoy.ones.toFixed(3)}</td>
            </tr>
            <tr>
              <td>Looks random</td>
              <td>{comparison.secret.random ? "yes" : "no"}</td>
              <td>{comparison.decoy.random ? "yes" : "no"}</td>
            </tr>
          </tbody>
        </table>
      )}
      {comparison && (
        <p id="stego-verdict" className="hint">
          {comparison.secret.random && comparison.decoy.random && comparison.secret.length === comparison.decoy.length
            ? "They cannot be told apart by these figures."
            : "These figures tell them apart."}
        </p>
      )}

      <h2>Read</h2>
      <PasswordField id="read-password" label="Password" value={password} onChange={setPassword} />
      <p>
        <button onClick={camera ? release : start}>{camera ? "Stop the camera" : "Read with the camera"}</button>{" "}
        <label className="button" htmlFor="stego-photo">
          Read a photo
        </label>
        <input id="stego-photo" type="file" accept="image/png,image/jpeg" hidden onChange={(e) => (photo(e.target.files?.[0]), (e.target.value = ""))} />
      </p>
      <video ref={video} muted playsInline hidden={!camera} className="code" />
      {result && (
        <p id="stego-result" role="status">
          <strong>{result.kind}:</strong> {result.text}
        </p>
      )}
    </section>
  );
}
