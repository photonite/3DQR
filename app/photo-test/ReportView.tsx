"use client";

import { useEffect, useState } from "react";
import { PALETTES, type PaletteSize } from "../../lib/color-test/chart";
import { METHODS, type MethodId } from "../../lib/color-test/readers";
import type { MethodResult, Report } from "../../lib/color-test/report";

const percent = (share: number) => `${(share * 100).toFixed(1)}%`;
const worstLayer = (r: MethodResult) => Math.max(...r.layers.map((l) => l.codewordErrorEstimate));

function Swatch({ color, colors }: { color: number; colors: PaletteSize }) {
  const palette = PALETTES[colors];
  return (
    <>
      <span className="swatch" style={{ background: `rgb(${palette.colors[color].join()})` }} />
      {palette.names[color]}
    </>
  );
}

export default function ReportView({ report }: { report: Report }) {
  const [url, setUrl] = useState<string>();
  const [selected, setSelected] = useState<MethodId>("strip");
  const { size, colors, methods, warning, pixelsPerSquare } = report;
  const result = methods[selected];

  useEffect(() => {
    const next = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: "application/json" }));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [report]);

  const rows: { label: React.ReactNode; value: (r: MethodResult) => string }[] = [
    { label: "Overall accuracy", value: (r) => percent(r.accuracy) },
    { label: "Damaged codewords, worst layer (estimate)", value: (r) => percent(worstLayer(r)) },
    ...PALETTES[colors].colors.map((_, color) => ({
      label: <Swatch color={color} colors={colors} />,
      value: (r: MethodResult) => percent(r.perColor[color]),
    })),
    ...result.layers.map((_, bit) => ({
      label: `Layer ${bit} squares wrong (codewords, estimate)`,
      value: (r: MethodResult) => `${percent(r.layers[bit].errorRate)} (${percent(r.layers[bit].codewordErrorEstimate)})`,
    })),
  ];

  return (
    <section id="report">
      <h2>
        3. Report for the {size} chart with {colors} colors
      </h2>
      {warning && (
        <p role="alert" className="error">
          {warning}
        </p>
      )}
      <p id="pixels">Each square is about {pixelsPerSquare.toFixed(1)} pixels wide in your photo.</p>
      <div className="wide scroll">
        <table id="methods">
          <thead>
            <tr>
              <th></th>
              {METHODS.map((m) => (
                <th key={m.id}>{m.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <th>{row.label}</th>
                {METHODS.map((m) => (
                  <td key={m.id}>{row.value(methods[m.id])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        &quot;Fixed table&quot; compares with the official colors. Every other method compares with the strip as
        photographed; each changes one thing, and &quot;All combined&quot; changes all of them. Error correction can
        recover about this share of damaged codewords: L 7%, M 15%, Q 25%, H 30%. The codeword figure is a rough
        estimate that assumes errors are independent.
      </p>
      <label>
        Details for{" "}
        <select id="method" value={selected} onChange={(e) => setSelected(e.target.value as MethodId)}>
          {METHODS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <h3>Accuracy by region of the chart</h3>
      <table id="regions">
        <tbody>
          {result.regions.map((row, r) => (
            <tr key={r}>
              {row.map((value, c) => (
                <td key={c} style={{ background: `rgba(220, 0, 40, ${(1 - value) * 0.7})` }}>
                  {percent(value)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Confused pairs</h3>
      {result.confusedPairs.length === 0 ? (
        <p>No confused pairs.</p>
      ) : (
        <ol id="pairs">
          {result.confusedPairs.map(({ actual, read, count }) => (
            <li key={`${actual}-${read}`}>
              <Swatch color={actual} colors={colors} /> read as <Swatch color={read} colors={colors} />: {count}
            </li>
          ))}
        </ol>
      )}
      {url && (
        <a href={url} download={`color-photo-test-${size}-${colors}c.json`}>
          Download report
        </a>
      )}
    </section>
  );
}
