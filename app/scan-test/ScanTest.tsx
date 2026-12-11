"use client";

import { useEffect, useRef, useState } from "react";
import { encode } from "../../lib/color-qr/encode";
import { pack } from "../../lib/color-qr/payload";
import { measureFrame, type Job, type Measured, type Reader } from "../reader";

/** Bytes of random content that give a code of this many squares per side at level M. */
const CODES = { 53: 500, 85: 1500, 121: 3000, 169: 6000 } as const;
type Squares = keyof typeof CODES;

/** What the short side of a camera picture is reduced to before reading. 0 keeps it. */
const SIDES = [0, 1440, 1080];

/** Sizes to ask of the camera, long side first. The scanner asks for the largest. */
const CAMERAS = { "2160p": [3840, 2160], "1440p": [2560, 1440], "1080p": [1920, 1080] } as const;
type Size = keyof typeof CAMERAS;

const constraints = (size: Size): MediaStreamConstraints => ({
  audio: false,
  video: { facingMode: { ideal: "environment" }, width: { ideal: CAMERAS[size][0] }, height: { ideal: CAMERAS[size][1] } },
});

interface Frame extends Measured {
  /** Time to take the picture from the camera. */
  grabTime: number;
}

interface Run {
  reader: Reader;
  camera: Size;
  side: number;
  code: string;
  picture: string;
  frames: Frame[];
  seconds: number;
  /** Seconds until the first frame that was read. */
  first?: number;
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1];
const ms = (values: number[]) => (values.length ? `${Math.round(median(values))} ms` : "-");

function summary({ reader, camera, side, code, picture, frames, seconds, first }: Run) {
  const marked = frames.filter((f) => f.markers);
  const read = marked.filter((f) => f.read);
  const failed = marked.filter((f) => !f.read);
  return {
    Reader: reader,
    Code: code,
    "Camera asked": camera,
    Picture: `${picture}${side ? `, reduced to ${side}` : ""}`,
    Frames: `${frames.length} in ${seconds.toFixed(1)} s`,
    "With markers": String(marked.length),
    Read: String(read.length),
    "Partly read": reader === "channels" ? String(failed.filter((f) => f.layers > 0).length) : "-",
    "First read after": first === undefined ? "never" : `${first.toFixed(1)} s`,
    "Grab a frame": ms(frames.map((f) => f.grabTime)),
    "Find markers": ms(frames.map((f) => f.findTime)),
    "Read, success": ms(read.map((f) => f.readTime)),
    "Read, failure": ms(failed.map((f) => f.readTime)),
  };
}

const report = (runs: Run[]) =>
  runs
    .map((run, i) => `Run ${i + 1}\n` + Object.entries(summary(run)).map(([k, v]) => `  ${k}: ${v}`).join("\n"))
    .join("\n");

export default function ScanTest() {
  const [reader, setReader] = useState<Reader>("current");
  const [side, setSide] = useState(0);
  const [camera, setCamera] = useState<Size>("2160p");
  const [code, setCode] = useState("121");
  const [shown, setShown] = useState<Squares>();
  const [running, setRunning] = useState(false);
  const [live, setLive] = useState<string>();
  const [runs, setRuns] = useState<Run[]>([]);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState<boolean>();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream>(undefined);
  const session = useRef(0);
  const job = useRef<Job<Measured>>(undefined);
  const current = useRef<{ run: Run; began: number }>(undefined);

  useEffect(() => {
    if (!shown) return;
    let stale = false;
    const content = crypto.getRandomValues(new Uint8Array(CODES[shown]));
    pack({ data: content }).then((packed) => {
      if (stale) return;
      const { data, width, height } = encode(packed, "M");
      canvas.current!.width = width;
      canvas.current!.height = height;
      canvas.current!.getContext("2d")!.putImageData(new ImageData(data, width, height), 0, 0);
    });
    return () => {
      stale = true;
    };
  }, [shown]);

  function release() {
    session.current++;
    job.current?.cancel();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = undefined;
    if (video.current) video.current.srcObject = null;
  }

  useEffect(() => release, []);

  function stop() {
    release();
    setRunning(false);
    setLive(undefined);
    const done = current.current;
    current.current = undefined;
    if (!done || !done.run.frames.length) return;
    done.run.seconds = (performance.now() - done.began) / 1000;
    setRuns((all) => [...all, done.run]);
  }

  async function start() {
    release();
    setError(undefined);
    setCopied(undefined);
    setRunning(true);
    const mine = session.current;
    try {
      const opened = await navigator.mediaDevices.getUserMedia(constraints(camera));
      if (mine !== session.current) return opened.getTracks().forEach((track) => track.stop());
      stream.current = opened;
      video.current!.srcObject = opened;
      await video.current!.play();
      await loop(mine);
    } catch {
      if (mine !== session.current) return;
      stop();
      setError("The camera or the reader failed. The camera needs HTTPS and permission.");
    }
  }

  async function loop(mine: number) {
    const picture = document.createElement("canvas");
    const context = picture.getContext("2d", { willReadFrequently: true })!;
    const run: Run = { reader, camera, side, code: `${code} squares`, picture: "", frames: [], seconds: 0 };
    const began = performance.now();
    current.current = { run, began };
    while (mine === session.current) {
      const source = video.current!;
      if (!source.videoWidth) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        continue;
      }
      const start = performance.now();
      const scale = side ? Math.min(1, side / Math.min(source.videoWidth, source.videoHeight)) : 1;
      picture.width = Math.round(source.videoWidth * scale);
      picture.height = Math.round(source.videoHeight * scale);
      context.drawImage(source, 0, 0, picture.width, picture.height);
      const pixels = context.getImageData(0, 0, picture.width, picture.height);
      const grabTime = performance.now() - start;
      run.picture = `${source.videoWidth} x ${source.videoHeight}`;

      job.current = measureFrame(pixels, reader, mine);
      const measured = await job.current.result;
      if (mine !== session.current) return;
      run.frames.push({ ...measured, grabTime });
      if (measured.read) run.first ??= (performance.now() - began) / 1000;
      const read = run.frames.filter((f) => f.read).length;
      setLive(
        `${run.frames.length} frames, ${read} read. Last: ${measured.markers ? "markers" : "no markers"}, ` +
          `${Math.round(grabTime + measured.findTime + measured.readTime)} ms`,
      );
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(report(runs));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const rows = runs.map(summary);

  return (
    <>
      <section className="card">
        <h2>1. Show a test code</h2>
        <div className="row">
          {(Object.keys(CODES) as unknown as Squares[]).map((squares) => (
            <button key={squares} onClick={() => setShown(squares)}>
              {squares} squares
            </button>
          ))}
        </div>
        {/* On white in every theme. */}
        <canvas ref={canvas} className="code" hidden={!shown} aria-label="Test code" />
      </section>

      <section className="card">
        <h2>2. Read it with the camera</h2>
        <div className="row">
          <label>
            Reader{" "}
            <select value={reader} disabled={running} onChange={(e) => setReader(e.target.value as Reader)}>
              <option value="current">current</option>
              <option value="channels">channels</option>
            </select>
          </label>
          <label>
            Camera{" "}
            <select value={camera} disabled={running} onChange={(e) => setCamera(e.target.value as Size)}>
              {Object.keys(CAMERAS).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Then{" "}
            <select value={side} disabled={running} onChange={(e) => setSide(Number(e.target.value))}>
              {SIDES.map((s) => (
                <option key={s} value={s}>
                  {s ? `reduced to ${s}` : "not reduced"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Code aimed at{" "}
            <select value={code} disabled={running} onChange={(e) => setCode(e.target.value)}>
              {Object.keys(CODES).map((s) => (
                <option key={s} value={s}>
                  {s} squares
                </option>
              ))}
            </select>
          </label>
          <button className="primary" onClick={running ? stop : start}>
            {running ? "Stop" : "Start"}
          </button>
        </div>
        <video ref={video} className="preview" playsInline muted hidden={!running} aria-label="Camera picture" />
        <p id="live" role="status">
          {live}
        </p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </section>

      {rows.length > 0 && (
        <section className="card">
          <h2>3. Results</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  {rows.map((_, i) => (
                    <th key={i}>Run {i + 1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.keys(rows[0]).map((name) => (
                  <tr key={name}>
                    <th>{name}</th>
                    {rows.map((row, i) => (
                      <td key={i}>{row[name as keyof typeof row]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="row">
            <button className="primary" onClick={copy}>
              {copied ? "Copied ✓" : "Copy report"}
            </button>
          </div>
          {copied === false && <textarea readOnly rows={8} value={report(runs)} aria-label="Report" />}
        </section>
      )}
    </>
  );
}
