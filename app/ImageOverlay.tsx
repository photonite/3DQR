"use client";

import { useLayoutEffect, useRef } from "react";
import { GRID } from "../lib/vision/layout";
import { homography, homographyCoefficients, UNIT_CORNERS, type Corners } from "../lib/vision/sampling";
import { useBlobUrl } from "./Output";

/** Side of the square the picture is laid out in before it is warped onto the code. */
const SIDE = 400;
const BOX: Corners = [{ x: 0, y: 0 }, { x: SIDE, y: 0 }, { x: SIDE, y: SIDE }, { x: 0, y: SIDE }];

interface Props {
  data: Uint8Array;
  type: string;
  /** The chart's marker places in the camera frame, as found from the code, and the frame's size. */
  found: { corners: Corners; width: number; height: number };
}

/** The picture drawn over the code's squares in the live view, with its tilt and perspective. */
export default function ImageOverlay({ data, type, found }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const url = useBlobUrl(data, type);

  useLayoutEffect(() => {
    const view = element.current!.parentElement!;
    const { corners, width, height } = found;
    // The video covers its box ("object-fit: cover"): the same scaling and cropping here.
    const scale = Math.max(view.clientWidth / width, view.clientHeight / height);
    const left = (view.clientWidth - width * scale) / 2;
    const top = (view.clientHeight - height * scale) / 2;
    const screen = corners.map((p) => ({ x: left + p.x * scale, y: top + p.y * scale })) as unknown as Corners;
    // From the chart's marker places to the corners of the square that holds the code's modules.
    const map = homography(UNIT_CORNERS, screen);
    const code = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) =>
      map({ x: GRID.x + u * GRID.side, y: GRID.y + v * GRID.side }),
    ) as unknown as Corners;
    const [a, b, c, d, e, f, g, h] = homographyCoefficients(BOX, code);
    element.current!.style.transform = `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`;
  }, [found]);

  return (
    <div ref={element} className="over-code" style={{ width: SIDE, height: SIDE }}>
      <img src={url} alt="Image from the code" />
    </div>
  );
}
