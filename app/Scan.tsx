"use client";

import { useEffect, useRef, useState } from "react";
import type { Content } from "../lib/color-qr/payload";
import { previewable, type ImageInfo } from "../lib/image";
import type { Corners } from "../lib/vision/sampling";
import ImageOverlay from "./ImageOverlay";
import { Download, unnamed } from "./Output";
import ResultSheet from "./ResultSheet";
import { scanFrame, trackMarkers, type Frame, type Job } from "./reader";

/** The most detail the camera offers, up to 4K, preferably from the back of the device. */
const CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } },
};

/** A frame gets two code sizes tried; every so often all of them, in case the guess is wrong. */
const QUICK_SIZES = 2;
const FULL_EVERY = 5;

/** Where the scanner fills the screen: the same query as in globals.css. */
const FULL_SCREEN = "(max-width: 40rem), (max-height: 30rem) and (pointer: coarse)";
/**
 * Only a touch screen is asked to hide the browser's bars. A narrow window on a computer
 * would stop being narrow once full screen, and change layout.
 */
const TOUCH = "(pointer: coarse)";

/** Where the "Detect images" choice is kept. */
const DETECT_KEY = "detect-images";
/** Following a code needs only its markers: frames are reduced to this, which is much quicker. */
const TRACK_SIDE = 1920;
/** How often the code under a preview is read again, as its content can change in place. */
const REREAD_MS = 2000;
/** Markers missed for no longer than this keep the preview in place. */
const LOST_MS = 300;
/** Saving a file can end full screen by itself: that is not the user closing the scanner. */
const DOWNLOAD_GRACE_MS = 2000;

interface Found {
  corners: Corners;
  width: number;
  height: number;
}

/** An image read from a code, shown over it. */
interface Preview {
  content: Content;
  image: ImageInfo;
}

const same = (a: Content, b: Content) =>
  a.name === b.name && a.data.length === b.data.length && a.data.every((byte, i) => byte === b.data[i]);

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
  const [found, setFound] = useState<Found>();
  const [content, setContent] = useState<Content>();
  const job = useRef<Job<Frame>>(undefined);
  /** Whether the full-screen scanner added a history entry that is still there. */
  const entry = useRef(false);
  const closer = useRef<HTMLButtonElement>(null);
  const [detect, setDetect] = useState(false);
  /** The same, for the loops that outlive a render. */
  const detecting = useRef(false);
  const [preview, setPreview] = useState<Preview>();
  const following = useRef<Job<unknown>>(undefined);
  const downloaded = useRef(0);

  function choose(on: boolean) {
    setDetect(on);
    detecting.current = on;
    try {
      localStorage.setItem(DETECT_KEY, on ? "on" : "off");
    } catch {
      // Storage can be blocked: the choice then lasts until the page is closed.
    }
  }

  // Only the browser knows the stored choice; the server renders it unchecked.
  useEffect(() => {
    try {
      const on = localStorage.getItem(DETECT_KEY) === "on";
      setDetect(on);
      detecting.current = on;
    } catch {}
  }, []);

  function release() {
    session.current++;
    job.current?.cancel();
    following.current?.cancel();
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = undefined;
    if (video.current) video.current.srcObject = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function stop() {
    release();
    setActive(false);
    setWaiting(false);
    setSize(undefined);
    setFound(undefined);
    setPreview(undefined);
    if (entry.current) {
      entry.current = false;
      window.history.back();
    }
  }

  /** A function that returns the newest camera frame, reduced to at most `side` pixels. */
  function camera(side = Infinity) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    return () => {
      const source = video.current!;
      if (!source.videoWidth) return undefined;
      const scale = Math.min(1, side / Math.max(source.videoWidth, source.videoHeight));
      canvas.width = Math.round(source.videoWidth * scale);
      canvas.height = Math.round(source.videoHeight * scale);
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      return { pixels: context.getImageData(0, 0, canvas.width, canvas.height), scale };
    };
  }

  /** The scan ends with this content, shown over the page. */
  function finish(content: Content) {
    stop();
    setContent(content);
  }

  /** Reads the newest camera frame, one at a time, until a code is read or the scan ends. */
  async function scan(mine: number) {
    const capture = camera();
    const began = performance.now();
    let frames = 0;
    let marked = 0;
    while (mine === session.current) {
      const shot = capture();
      if (!shot) {
        await pause(100);
        continue;
      }
      const { width, height } = shot.pixels;
      const full = marked % FULL_EVERY === FULL_EVERY - 1;
      job.current = scanFrame(shot.pixels, full ? undefined : QUICK_SIZES);
      const frame = await job.current.result;
      if (mine !== session.current) return;
      frames++;
      if (frame.corners) marked++;
      setFound(frame.corners && { corners: frame.corners, width, height });
      // Counts and sizes only, to judge how scanning does on a given phone.
      if (frame.content || frames % 20 === 0) {
        const seconds = ((performance.now() - began) / 1000).toFixed(1);
        console.info(`Scan ${frame.content ? `read ${frame.content.data.length} bytes` : "running"}: ${width}x${height}, ${frames} frames (${marked} with markers) in ${seconds}s`);
      }
      if (frame.content) {
        const image = detecting.current ? previewable(frame.content.data) : undefined;
        if (!image) return finish(frame.content);
        // Returns when the user turns detection off: then scanning goes on as before.
        await follow(mine, { content: frame.content, image });
        if (mine !== session.current) return;
        setPreview(undefined);
      }
      await pause(0);
    }
  }

  /**
   * Keeps an image on its code: one loop follows the markers, another reads the code again
   * every so often, since a screen can change the code without moving it.
   */
  async function follow(mine: number, first: Preview) {
    setPreview(first);
    let shown = first.content;
    let ended = false;
    let readNow = false;
    const going = () => !ended && mine === session.current && detecting.current;

    async function followMarkers() {
      const capture = camera(TRACK_SIDE);
      let seen = performance.now();
      let lost = false;
      while (going()) {
        const shot = capture();
        if (!shot) {
          await pause(100);
          continue;
        }
        const { width, height } = shot.pixels;
        const job = trackMarkers(shot.pixels);
        following.current = job;
        const corners = await job.result;
        if (!going()) return;
        if (corners) {
          // Back again: it may be a different code.
          if (lost) readNow = true;
          lost = false;
          seen = performance.now();
          setFound({ corners, width, height });
        } else if (performance.now() - seen > LOST_MS) {
          lost = true;
          setFound(undefined);
        }
        await pause(30);
      }
    }

    async function readAgain() {
      const capture = camera();
      let last = performance.now();
      let tries = 0;
      while (going()) {
        const shot = readNow || performance.now() - last >= REREAD_MS ? capture() : undefined;
        if (!shot) {
          await pause(100);
          continue;
        }
        readNow = false;
        const full = ++tries % FULL_EVERY === 0;
        job.current = scanFrame(shot.pixels, full ? undefined : QUICK_SIZES);
        const { content } = await job.current.result;
        last = performance.now();
        if (!going()) return;
        if (!content || same(content, shown)) continue;
        const image = previewable(content.data);
        if (!image) {
          ended = true;
          return finish(content);
        }
        shown = content;
        setPreview({ content, image });
      }
    }

    await Promise.all([followMarkers(), readAgain()]);
  }

  /** Hides the browser's own bars. Not every browser can: the scanner then fills the window. */
  async function fillDevice(mine: number) {
    try {
      await document.documentElement.requestFullscreen?.({ navigationUI: "hide" });
    } catch {
      return;
    }
    // The scan may have ended while the browser was switching.
    if (mine !== session.current && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  async function start() {
    release();
    // A download in an earlier scan says nothing about this one.
    downloaded.current = -DOWNLOAD_GRACE_MS;
    setFound(undefined);
    setPreview(undefined);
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
    // So that the device's back action closes the scanner instead of leaving the page.
    if (window.matchMedia(FULL_SCREEN).matches && !entry.current) {
      window.history.pushState({ scanner: true }, "");
      entry.current = true;
    }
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
      // Only now: a permission prompt would end full screen again.
      if (window.matchMedia(FULL_SCREEN).matches && window.matchMedia(TOUCH).matches) fillDevice(mine);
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

  useEffect(() => {
    if (!active) return;
    closer.current?.focus();
    const onBack = () => {
      // The entry is gone already: stopping must not go back once more.
      entry.current = false;
      stop();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    // Android's back action leaves full screen first: that closes the scanner too.
    const onFullscreen = () => {
      if (!document.fullscreenElement && performance.now() - downloaded.current > DOWNLOAD_GRACE_MS) stop();
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("popstate", onBack);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("popstate", onBack);
      window.removeEventListener("keydown", onKey);
    };
  }, [active]);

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
    <section className="card">
      <h2>Scan with the camera</h2>
      {!active && (
        <button className="primary big" onClick={start}>
          Scan with camera
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="scanner" hidden={!active}>
        <div className={preview ? "viewfinder following" : "viewfinder"}>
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
          {preview && found && <ImageOverlay data={preview.content.data} type={preview.image.type} found={found} />}
          {found ? <Markers {...found} /> : !preview && <div className="aim" aria-hidden="true" />}
          {!preview && <div className="scan-line" aria-hidden="true" />}
        </div>
        <div className="scanner-bar">
          <div className="scanner-info">
            <div aria-live="polite">
              {waiting && <p id="camera-waiting">Waiting for the camera…</p>}
              {size && (
                <p id="scan-status">
                  {preview
                    ? found ? "Image found." : "Looking for the code…"
                    : found ? "Markers found, reading…" : "Looking for a code…"}
                </p>
              )}
              {size && !preview && <p id="camera-size">Camera: {size}</p>}
            </div>
            {/* Below the picture, so that it stays when the code drifts out of view. */}
            {preview && (
              <div className="found-image">
                <p id="found-image">
                  <strong>{preview.content.name ?? "Image"}</strong> · {preview.content.data.length.toLocaleString("en-US")} bytes
                </p>
                <Download
                  data={preview.content.data}
                  name={preview.content.name ?? unnamed(preview.image)}
                  onClick={() => (downloaded.current = performance.now())}
                />
              </div>
            )}
            <label className="detect">
              <input type="checkbox" checked={detect} onChange={(e) => choose(e.target.checked)} />
              Detect images
            </label>
          </div>
          <button ref={closer} className="stop" onClick={stop} aria-label="Stop">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            <span>Stop</span>
          </button>
        </div>
      </div>
      {content && (
        <ResultSheet
          content={content}
          onClose={() => setContent(undefined)}
          onScanAgain={() => {
            setContent(undefined);
            start();
          }}
        />
      )}
    </section>
  );
}

/**
 * Brackets on the found markers, in the frame's own coordinates. "slice" scales the overlay
 * as "object-fit: cover" scales the picture, so the two stay lined up when it is cropped.
 */
function Markers({ corners, width, height }: { corners: Corners; width: number; height: number }) {
  const side = Math.min(width, height) / 25;
  // The code's own tilt, so that the brackets turn with it.
  const tilt = (Math.atan2(corners[1].y - corners[0].y, corners[1].x - corners[0].x) * 180) / Math.PI;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-label="Found markers">
      {corners.map((p, i) => (
        // Moves are animated, turns are not: an angle passing 180 degrees would spin all the way round.
        <g key={i} className="marker" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
          <g transform={`rotate(${tilt + 90 * i})`}>
            <path d={`M${-side} ${side / 4}V${-side}H${side / 4}`} />
          </g>
          <circle r={side / 5} />
        </g>
      ))}
    </svg>
  );
}
