/**
 * @fileoverview Simülatör ölçekleme ve zoom
 * @module simulator/scale
 */
import type { SimulatorZoomMode } from "./simulator.types";

const FIT_PADDING = 24;

export function computeFitScale(
  stageWidth: number,
  stageHeight: number,
  frameWidth: number,
  frameHeight: number,
  zoom: SimulatorZoomMode,
  padding: number = FIT_PADDING,
): number {
  if (!stageWidth || !stageHeight || !frameWidth || !frameHeight) return 1;

  const fitScale = Math.min(
    1,
    (stageHeight - padding) / frameHeight,
    (stageWidth - padding) / frameWidth,
  );

  if (zoom === "fit") return fitScale;
  return fitScale * zoom;
}

export function computeShellTransform(
  stageWidth: number,
  stageHeight: number,
  frameWidth: number,
  frameHeight: number,
  zoom: SimulatorZoomMode,
): string {
  const scale = computeFitScale(
    stageWidth,
    stageHeight,
    frameWidth,
    frameHeight,
    zoom,
  );
  return Math.abs(scale - 1) < 0.01 ? "" : `scale(${scale})`;
}

export const ZOOM_OPTIONS: readonly {
  readonly id: SimulatorZoomMode;
  readonly label: string;
}[] = [
  { id: "fit", label: "Sığdır" },
  { id: 0.75, label: "75%" },
  { id: 1, label: "100%" },
  { id: 1.25, label: "125%" },
];
