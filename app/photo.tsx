"use client";

// Loading a photo and marking its four corner markers, shared by both screens.

import { useEffect, useRef, type MouseEvent } from "react";
import { GRID, type Pixels, type Point } from "../lib/vision/layout";
import { homography, UNIT_CORNERS, type Corners } from "../lib/vision/sampling";

const CORNER_NAMES = ["top left", "top right", "bottom right", "bottom left"];
const DISPLAY_WIDTH = 1600;

export interface Photo {
  pixels: Pixels;
  /** A reduced copy for display. */
  preview: HTMLCanvasElement;
}

export async function loadPhoto(file: File): Promise<Photo> {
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

/** Draws the photo, the marked corners and, if asked, the grid between them. */
function drawPhoto(canvas: HTMLCanvasElement, photo: Photo, corners: Point[], gridSize?: number, fit?: boolean) {
  canvas.width = photo.preview.width;
  canvas.height = photo.preview.height;
  const context = canvas.getContext("2d")!;
  context.drawImage(photo.preview, 0, 0);
  const scale = canvas.width / photo.pixels.width;
  if (gridSize && corners.length === 4) {
    const map = homography(UNIT_CORNERS, corners as unknown as Corners);
    context.strokeStyle = "rgba(128, 128, 128, 0.8)";
    context.lineWidth = 1;
    context.beginPath();
    for (let i = 0; i <= gridSize; i++) {
      const t = (i / gridSize) * GRID.side;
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
  for (const p of corners) {
    context.beginPath();
    // A picture fitted to its space is shown much reduced: its dots are drawn larger.
    context.arc(p.x * scale, p.y * scale, fit ? Math.max(4, canvas.width / 150) : 4, 0, 2 * Math.PI);
    context.fill();
  }
}

interface Props {
  photo: Photo;
  corners: Point[];
  onChange: (corners: Point[]) => void;
  /** Shown once all four corners are marked. */
  done: string;
  /** Squares per side of a grid to draw over the photo. */
  gridSize?: number;
  /** Shows the whole photo within its space and the window, instead of across the screen. */
  fit?: boolean;
}

export function CornerPicker({ photo, corners, onChange, done, gridSize, fit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => drawPhoto(canvasRef.current!, photo, corners, gridSize, fit), [photo, corners, gridSize, fit]);

  function mark(event: MouseEvent<HTMLCanvasElement>) {
    if (corners.length === 4) return;
    const box = event.currentTarget.getBoundingClientRect();
    const point = {
      x: ((event.clientX - box.left) / box.width) * photo.pixels.width,
      y: ((event.clientY - box.top) / box.height) * photo.pixels.height,
    };
    onChange([...corners, point]);
  }

  return (
    <>
      <div className="row">
        <span id="instruction">
          {corners.length < 4
            ? `Click the center of the ${CORNER_NAMES[corners.length]} black marker (the color strip is at the top).`
            : done}
        </span>
        <button onClick={() => onChange([])} disabled={corners.length === 0}>
          Start over
        </button>
      </div>
      <canvas ref={canvasRef} className={fit ? "fitted marking" : "photo wide"} onClick={mark} aria-label="Uploaded photo" />
    </>
  );
}

/** The uploaded picture on its own, when it was read without marking anything. */
export function PhotoView({ photo }: { photo: Photo }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => drawPhoto(canvasRef.current!, photo, []), [photo]);
  return <canvas ref={canvasRef} className="fitted" role="img" aria-label="Uploaded image" />;
}
