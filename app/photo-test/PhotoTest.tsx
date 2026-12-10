"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { CHART_SIZES, PALETTE_SIZES, renderChart, type ChartSize, type PaletteSize } from "../../lib/color-test/chart";
import type { Point } from "../../lib/vision/layout";
import { analyze, type Report } from "../../lib/color-test/report";
import type { Corners } from "../../lib/vision/sampling";
import { CornerPicker, loadPhoto, type Photo } from "../photo";
import ReportView from "./ReportView";

export default function PhotoTest() {
  const [size, setSize] = useState<ChartSize>(CHART_SIZES[0]);
  const [colors, setColors] = useState<PaletteSize>(PALETTE_SIZES[0]);
  const [photo, setPhoto] = useState<Photo>();
  const [corners, setCorners] = useState<Point[]>([]);
  const [fileError, setFileError] = useState<string>();
  const chartRef = useRef<HTMLCanvasElement>(null);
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
          <CornerPicker
            photo={photo}
            corners={corners}
            onChange={setCorners}
            done={`All corners marked. Check that the grid lines up with the squares of the ${size} chart with ${colors} colors.`}
            gridSize={analysis.report ? size : undefined}
          />
        )}
      </section>
      {analysis.busy && <p id="busy">Analyzing…</p>}
      {analysis.report && <ReportView report={analysis.report} />}
    </>
  );
}
