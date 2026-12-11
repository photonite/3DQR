// Finds a code by the finder patterns of its own layers, without its corner markers.

import { readBarcodes } from "zxing-wasm/reader";
import { GRID, type Pixels } from "../vision/layout";
import { homography, UNIT_CORNERS, type Corners } from "../vision/sampling";

/** The grid's corners in chart coordinates. */
const GRID_CORNERS: Corners = [
  { x: GRID.x, y: GRID.y },
  { x: GRID.x + GRID.side, y: GRID.y },
  { x: GRID.x + GRID.side, y: GRID.y + GRID.side },
  { x: GRID.x, y: GRID.y + GRID.side },
];

/** Brightness only. A finder pattern is black in every layer, so it stands out in a gray picture. */
function gray({ data, width, height }: Pixels): Pixels {
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    out[i] = out[i + 1] = out[i + 2] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    out[i + 3] = 255;
  }
  return { data: out, width, height };
}

/**
 * Where the four marker centers of the chart would be, given where the code's grid is.
 * The layers need not decode: the decoder reports where it found the symbol either way.
 */
export async function locateByFinders(image: Pixels): Promise<Corners | undefined> {
  const [found] = await readBarcodes(gray(image) as ImageData, {
    formats: ["QRCode"],
    maxNumberOfSymbols: 1,
    tryHarder: true,
    tryInvert: false,
    returnErrors: true,
  });
  if (!found) return undefined;
  const { topLeft, topRight, bottomRight, bottomLeft } = found.position;
  try {
    const map = homography(GRID_CORNERS, [topLeft, topRight, bottomRight, bottomLeft]);
    return UNIT_CORNERS.map(map) as unknown as Corners;
  } catch {
    return undefined;
  }
}
