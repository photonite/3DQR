"use client";

import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import {
  CHART_SIZES,
  GRID,
  PALETTE_SIZES,
  renderChart,
  type ChartSize,
  type PaletteSize,
  type Pixels,
  type Point,
} from "../../lib/color-test/chart";
import { analyze, type Report } from "../../lib/color-test/report";
import { homography, UNIT_CORNERS, type Corners } from "../../lib/color-test/sampling";
import ReportView from "./ReportView";

const CORNER_NAMES = ["top left", "top right", "bottom right", "bottom left"];
const DISPLAY_WIDTH = 1600;

interface Photo {
  pixels: Pixels;
  /** A reduced copy for display. */
  preview: HTMLCanvasElement;
}

async function loadPhoto(file: File): Promise<Photo> {
  const unsupported = new Error("Could not open this file. Use a JPEG or PNG photo.");
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  if (!isJpeg && !isPng) throw unsupported;
  // Default color conversion and orientation: phone photos arrive upright, in sRGB.
  const bitmap = await createImageBitmap(file).catch(() => {
    throw unsupported;
  });
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0);
  const preview = document.createElement("canvas");
  const scale = Math.min(1, DISPLAY_WIDTH / bitmap.width);
  preview.width = Math.round(bitmap.width * scale);
  preview.height = Math.round(bitmap.height * scale);
  preview.getContext("2d")!.drawImage(bitmap, 0, 0, preview.width, preview.height);
  bitmap.close();
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  return { pixels: { data, width, height }, preview };
}

/** Draws the photo, the clicked corners and, once there are four, the sampled grid. */
function drawPhoto(canvas: HTMLCanvasElement, photo: Photo, corners: Point[], size: ChartSize, grid: boolean) {
  canvas.width = photo.preview.width;
  canvas.height = photo.preview.height;
  const context = canvas.getContext("2d")!;
  context.drawImage(photo.preview, 0, 0);
  const scale = canvas.width / photo.pixels.width;
  const dot = (p: Point, radius: number) => {
    context.beginPath();
    context.arc(p.x * scale, p.y * scale, radius, 0, 2 * Math.PI);
    context.fill();
  };
  if (grid) {
    const map = homography(UNIT_CORNERS, corners as unknown as Corners);
    context.strokeStyle = "rgba(128, 128, 128, 0.8)";
    context.lineWidth = 1;
    context.beginPath();
    for (let i = 0; i <= size; i++) {
      const t = (i / size) * GRID.side;
      for (const [a, b] of [
        [{ x: GRID.x + t, y: GRID.y }, { x: GRID.x + t, y: GRID.y + GRID.side }],
        [{ x: GRID.x, y: GRID.y + t }, { x: GRID.x + GRID.side, y: GRID.y + t }],
      ]) {
        const from = map(a);
        const to = map(b);
        context.moveTo(from.x * scale, from.y * scale);
        context.lineTo(to.x * scale, to.y * scale);
      }
    }
    context.stroke();
  }
  context.fillStyle = "#ff00aa";
  corners.forEach((p) => dot(p, 4));
}

export default function PhotoTest() {
  const [size, setSize] = useState<ChartSize>(CHART_SIZES[0]);
  const [colors, setColors] = useState<PaletteSize>(PALETTE_SIZES[0]);
  const [photo, setPhoto] = useState<Photo>();
  const [corners, setCorners] = useState<Point[]>([]);
  const [fileError, setFileError] = useState<string>();
  const chartRef = useRef<HTMLCanvasElement>(null);
  const photoRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(0);

  useEffect(() => {
    const canvas = chartRef.current!;
    const { data, width, height } = renderChart(size, colors);
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.putImageData(new ImageData(data, width, height), 0, 0);
  }, [size, colors]);

  const [analysis, setAnalysis] = useState<{ report?: Report; error?: string; busy?: boolean }>({});

  useEffect(() => {
    if (!photo || corners.length !== 4) {
      setAnalysis({});
      return;
    }
    setAnalysis({ busy: true });
    // Let the browser show that work started: dense charts take a few seconds.
    const timer = setTimeout(() => {
      try {
        setAnalysis({ report: analyze(photo.pixels, corners as unknown as Corners, size, colors) });
      } catch (e) {
        setAnalysis({ error: e instanceof Error ? e.message : "Could not analyze this photo." });
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [photo, corners, size, colors]);

  useEffect(() => {
    // The report can outlive its corners by one render, e.g. right after "Start over".
    if (photo) drawPhoto(photoRef.current!, photo, corners, size, corners.length === 4 && Boolean(analysis.report));
  }, [photo, corners, size, analysis]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;
    const request = ++latest.current;
    setPhoto(undefined);
    setCorners([]);
    setFileError(undefined);
    try {
      const loaded = await loadPhoto(file);
      if (request === latest.current) setPhoto(loaded);
    } catch (e) {
      if (request === latest.current) setFileError(e instanceof Error ? e.message : "Could not open this file.");
    }
  }

  function mark(event: MouseEvent<HTMLCanvasElement>) {
    if (!photo || corners.length === 4) return;
    const box = event.currentTarget.getBoundingClientRect();
    const point = {
      x: ((event.clientX - box.left) / box.width) * photo.pixels.width,
      y: ((event.clientY - box.top) / box.height) * photo.pixels.height,
    };
    setCorners([...corners, point]);
  }

  const error = fileError ?? analysis.error;

  return (
    <>
      <section>
        <h2>1. Show a chart and photograph it</h2>
        <div className="row">
        <label>
          Squares per side{" "}
          <select id="size" value={size} onChange={(e) => setSize(Number(e.target.value) as ChartSize)}>
            {CHART_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Colors{" "}
          <select id="colors" value={colors} onChange={(e) => setColors(Number(e.target.value) as PaletteSize)}>
            {PALETTE_SIZES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        </div>
        <canvas ref={chartRef} className="chart wide" aria-label="Test chart" />
      </section>
      <section>
        <h2>2. Upload the photo and mark the corners</h2>
        <label htmlFor="photo">Photo (JPEG or PNG)</label>
        <input id="photo" type="file" accept="image/jpeg,image/png" onChange={choose} />
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {photo && (
          <>
            <div className="row">
              <span id="instruction">
                {corners.length < 4
                  ? `Click the center of the ${CORNER_NAMES[corners.length]} black marker (the color strip is at the top).`
                  : `All corners marked. Check that the grid lines up with the squares of the ${size} chart with ${colors} colors.`}
              </span>
              <button onClick={() => setCorners([])} disabled={corners.length === 0}>
                Start over
              </button>
            </div>
            <canvas ref={photoRef} className="photo wide" onClick={mark} aria-label="Uploaded photo" />
          </>
        )}
      </section>
      {analysis.busy && <p id="busy">Analyzing…</p>}
      {analysis.report && <ReportView report={analysis.report} />}
    </>
  );
}
