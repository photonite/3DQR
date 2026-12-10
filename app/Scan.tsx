"use client";

import { useEffect, useRef, useState } from "react";
import type { Corners } from "../lib/vision/sampling";
import Output, { toContent, type Content } from "./Output";
import { scanFrame, type Frame, type Job } from "./reader";

/** The most detail the camera offers, up to 4K, preferably from the back of the device. */
const CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } },
};

/** A frame gets two code sizes tried; every so often all of them, in case the guess is wrong. */
const QUICK_SIZES = 2;
const FULL_EVERY = 5;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function explain(e: unknown): string {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError") return "Access to the camera was refused. Allow it in the browser's site settings.";
  if (name === "NotFoundError") return "No camera was found.";
  if (name === "NotReadableError") return "The camera could not be started. Another app may be using it.";
  return "The camera could not be started.";
}

export default function Scan() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream>(undefined);
  /** Counts starts and stops, so that a camera that arrives too late is closed again. */
  const session = useRef(0);
  const [active, setActive] = useState(false);
  const [size, setSize] = useState<string>();
  const [error, setError] = useState<string>();
  const [waiting, setWaiting] = useState(false);
  const [found, setFound] = useState<{ corners: Corners; width: number; height: number }>();
  const [content, setContent] = useState<Content>();
  const job = useRef<Job<Frame>>(undefined);

  function release() {
    session.current++;
    job.current?.cancel();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = undefined;
    if (video.current) video.current.srcObject = null;
  }

  function stop() {
    release();
    setActive(false);
    setWaiting(false);
    setSize(undefined);
    setFound(undefined);
  }

  /** Reads the newest camera frame, one at a time, until a code is read or the scan ends. */
  async function scan(mine: number) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const began = performance.now();
    let frames = 0;
    let marked = 0;
    while (mine === session.current) {
      const source = video.current!;
      if (!source.videoWidth) {
        await pause(100);
        continue;
      }
      canvas.width = source.videoWidth;
      canvas.height = source.videoHeight;
      context.drawImage(source, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const { width, height } = canvas;
      const full = marked % FULL_EVERY === FULL_EVERY - 1;
      job.current = scanFrame(pixels, full ? undefined : QUICK_SIZES);
      const frame = await job.current.result;
      if (mine !== session.current) return;
      frames++;
      if (frame.corners) marked++;
      setFound(frame.corners && { corners: frame.corners, width, height });
      // Counts and sizes only, to judge how scanning does on a given phone.
      if (frame.data || frames % 20 === 0) {
        const seconds = ((performance.now() - began) / 1000).toFixed(1);
        console.info(`Scan ${frame.data ? `read ${frame.data.length} bytes` : "running"}: ${width}x${height}, ${frames} frames (${marked} with markers) in ${seconds}s`);
      }
      if (frame.data) {
        stop();
        setContent(toContent(frame.data));
        return;
      }
      await pause(0);
    }
  }

  async function start() {
    stop();
    setError(undefined);
    setContent(undefined);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        window.isSecureContext
          ? "This browser cannot use a camera. You can still upload a photo."
          : "The camera needs a secure address: open this page over HTTPS. You can still upload a photo.",
      );
      return;
    }
    const mine = session.current;
    setActive(true);
    setWaiting(true);
    try {
      const opened = await navigator.mediaDevices.getUserMedia(CAMERA);
      if (mine !== session.current) {
        opened.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = opened;
      setWaiting(false);
      video.current!.srcObject = opened;
      await video.current!.play();
    } catch (e) {
      if (mine !== session.current) return;
      stop();
      const detail = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      console.warn(`Camera failed (${detail}) on ${navigator.userAgent}`);
      setError(`${explain(e)} You can still upload a photo. [${detail}]`);
      return;
    }
    try {
      await scan(mine);
    } catch (e) {
      if (mine !== session.current) return;
      stop();
      console.warn(`Scan failed: ${e instanceof Error ? e.message : String(e)}`);
      setError("Scanning stopped unexpectedly. Try again, or upload a photo.");
    }
  }

  // The camera is never left on: not after leaving the page, nor in a hidden tab.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      release();
    };
  }, []);

  return (
    <section>
      <h2>Scan</h2>
      <div className="row">
        <button onClick={active ? stop : start}>{active ? "Stop" : content ? "Scan again" : "Scan with camera"}</button>
        {waiting && <span id="camera-waiting">Waiting for the camera…</span>}
        {size && <span id="camera-size">Camera: {size}</span>}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="viewfinder" hidden={!active}>
      <video
        ref={video}
        className="preview"
        playsInline
        muted
        onResize={(e) => {
          const { videoWidth, videoHeight } = e.currentTarget;
          setSize(videoWidth ? `${videoWidth} × ${videoHeight}` : undefined);
        }}
        aria-label="Camera picture"
      />
        {found && (
          <svg viewBox={`0 0 ${found.width} ${found.height}`} aria-label="Found markers">
            {found.corners.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={found.width / 80} />
            ))}
          </svg>
        )}
      </div>
      {active && size && <p id="scan-status">{found ? "Markers found, reading…" : "Looking for a code…"}</p>}
      {content && <Output id="scan-output" content={content} />}
    </section>
  );
}
