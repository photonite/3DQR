"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyCache } from "../lib/color-qr/crypto";
import { type Content, type Opened } from "../lib/color-qr/payload";
import { attempt } from "../lib/color-qr/hidden";
import { previewable, type ImageInfo } from "../lib/image";
import { GRID } from "../lib/vision/layout";
import { homography, UNIT_CORNERS, type Corners } from "../lib/vision/sampling";
import Icon from "./Icon";
import ImageOverlay from "./ImageOverlay";
import { Download, unnamed } from "./Output";
import ResultSheet from "./ResultSheet";
import { scanFrame, trackCode, type Frame, type Job } from "./reader";

/**
 * 1440p, preferably from the back of the device. A larger picture is dearer to take from the
 * camera (270 ms at 2160p, 120 ms at 1440p on a phone) and no easier to read.
 */
const CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } },
};

/** Where the scanner fills the screen: the same query as in globals.css. */
const FULL_SCREEN = "(max-width: 40rem), (max-height: 30rem) and (pointer: coarse)";
/**
 * Only a touch screen is asked to hide the browser's bars. A narrow window on a computer
 * would stop being narrow once full screen, and change layout.
 */
const TOUCH = "(pointer: coarse)";

/** Where the "Detect images" choice is kept. */
const DETECT_KEY = "detect-images";
/** Following a code needs only its position: frames are reduced to this, which is much quicker. */
const TRACK_SIDE = 1920;
/** How often the code under a preview is read again, as its content can change in place. */
const REREAD_MS = 2000;
/** A code missed for no longer than this keep the preview in place. */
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

const sameBytes = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((byte, i) => byte === b[i]);
const same = (a: Content, b: Content) => a.name === b.name && sameBytes(a.data, b.data);

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function explain(e: unknown): string {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError") return "Access to the camera was refused. Allow it in the browser's site settings.";
  if (name === "NotFoundError") return "No camera was found.";
  if (name === "NotReadableError") return "The camera could not be started. Another app may be using it.";
  return "The camera could not be started.";
}

export default function Scan({ password }: { password: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream>(undefined);
  /** Counts starts and stops, so that a camera that arrives too late is closed again. */
  const session = useRef(0);
  const [active, setActive] = useState(false);
  const [size, setSize] = useState<string>();
  const [error, setError] = useState<string>();
  const [waiting, setWaiting] = useState(false);
  const [found, setFound] = useState<Found>();
  /** The codes of an animation held so far, and how many it needs. */
  const [series, setSeries] = useState<{ have: number; need: number }>();
  /** What the scan ended with. */
  const [scanned, setScanned] = useState<Opened>();
  /** The newest password, for the loops that outlive a render. */
  const secret = useRef(password);
  /** Keys derived during this scan, so that reading a code again costs nothing. */
  const keys = useRef<KeyCache>(new Map());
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

  useEffect(() => {
    secret.current = password;
  }, [password]);

  function release() {
    session.current++;
    keys.current.clear();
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
    setSeries(undefined);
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

  /** The scan ends with this result, shown over the page. */
  function finish(opened: Opened) {
    stop();
    setScanned(opened);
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
      job.current = scanFrame(shot.pixels, mine);
      const frame = await job.current.result;
      if (mine !== session.current) return;
      frames++;
      if (frame.corners) marked++;
      setFound(frame.corners && { corners: frame.corners, width, height });
      if (frame.series) setSeries(frame.series);
      // Counts and sizes only, to judge how scanning does on a given phone.
      if (frame.content || frames % 20 === 0) {
        const seconds = ((performance.now() - began) / 1000).toFixed(1);
        console.info(`Scan ${frame.content ? "read a code" : "running"}: ${width}x${height}, ${frames} frames (${marked} with the code located) in ${seconds}s`);
      }
      if (frame.content) {
        const opened = await attempt(frame.content, secret.current, keys.current);
        if (mine !== session.current) return;
        if (!("content" in opened)) return finish(opened);
        const image = detecting.current ? previewable(opened.content.data) : undefined;
        if (!image) return finish(opened);
        // Returns when the user turns detection off: then scanning goes on as before.
        const sealed = "locked" in frame.content ? frame.content.locked.stored : undefined;
        await follow(mine, { content: opened.content, image }, sealed);
        if (mine !== session.current) return;
        setPreview(undefined);
      }
      await pause(0);
    }
  }

  /**
   * Keeps an image on its code: one loop follows the code, another reads the code again
   * every so often, since a screen can change the code without moving it.
   */
  async function follow(mine: number, first: Preview, encrypted?: Uint8Array) {
    setPreview(first);
    let shown = first.content;
    /** The shown code's stored bytes, when it is encrypted. */
    let sealed = encrypted;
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
        const job = trackCode(shot.pixels);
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
      while (going()) {
        const shot = readNow || performance.now() - last >= REREAD_MS ? capture() : undefined;
        if (!shot) {
          await pause(100);
          continue;
        }
        readNow = false;
        job.current = scanFrame(shot.pixels, mine);
        const { content: read } = await job.current.result;
        last = performance.now();
        if (!going()) return;
        if (!read) continue;
        const stored = "locked" in read ? read.locked.stored : undefined;
        // The same encrypted bytes: the same code, with nothing to decrypt.
        if (stored && sealed && sameBytes(stored, sealed)) continue;
        const opened = await attempt(read, secret.current, keys.current);
        if (!going()) return;
        const content = "content" in opened ? opened.content : undefined;
        const image = content && previewable(content.data);
        if (!content || !image) {
          ended = true;
          return finish(opened);
        }
        sealed = stored;
        if (same(content, shown)) continue;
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
    setScanned(undefined);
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
    <div className="way scan">
      {!active && (
        <button className="tile" onClick={start} aria-labelledby="scan-title" aria-describedby="scan-hint">
          <Icon path="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
          <span id="scan-title" className="tile-title">
            Scan with camera
          </span>
          <span id="scan-hint" className="hint">
            Point the camera at a code on another screen, with all four black corner squares in view.
          </span>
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
          {found ? <Markers found={found.corners} width={found.width} height={found.height} /> : !preview && <div className="aim" aria-hidden="true" />}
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
                    : found ? "Code found, reading…" : "Looking for a code…"}
                </p>
              )}
              {size && series && !preview && (
                <p id="series-status">
                  Animation: {series.have} of {series.need} codes. Keep the camera on the screen.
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
            <p className="detect-note">Shows a picture on top of its code while you scan.</p>
          </div>
          <button ref={closer} className="stop" onClick={stop} aria-label="Stop" title="Close the scanner">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            <span>Stop</span>
          </button>
        </div>
      </div>
      {scanned && (
        <ResultSheet
          read={scanned}
          onUnlock={(content) => setScanned({ content })}
          onClose={() => setScanned(undefined)}
          onScanAgain={() => {
            setScanned(undefined);
            start();
          }}
        />
      )}
    </div>
  );
}

/**
 * Brackets on the corners of the found code, in the frame's own coordinates. "slice" scales the overlay
 * as "object-fit: cover" scales the picture, so the two stay lined up when it is cropped.
 */
function Markers({ found, width, height }: { found: Corners; width: number; height: number }) {
  const side = Math.min(width, height) / 25;
  // The corners of the code's squares, from the chart places the reader works with.
  const map = homography(UNIT_CORNERS, found);
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) =>
    map({ x: GRID.x + u * GRID.side, y: GRID.y + v * GRID.side }),
  );
  // The code's own tilt, so that the brackets turn with it.
  const tilt = (Math.atan2(corners[1].y - corners[0].y, corners[1].x - corners[0].x) * 180) / Math.PI;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-label="Found code">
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
