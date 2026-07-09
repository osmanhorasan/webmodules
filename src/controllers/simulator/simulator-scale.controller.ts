/**
 * @fileoverview Simülatör ölçekleme ve zoom
 * @module simulator/scale
 */
import type { SimulatorZoomMode } from "./simulator.types";

export function computeShellTransform(
  stageWidth: number,
  stageHeight: number,
  frameWidth: number,
  frameHeight: number,
  zoom: SimulatorZoomMode,
): string {
  if (!stageWidth || !stageHeight || !frameWidth || !frameHeight) return "";

  const padding = 16;

  if (zoom === "fit") {
    const scale = Math.min(
      1,
      (stageHeight - padding) / frameHeight,
      (stageWidth - padding) / frameWidth,
    );
    return scale < 0.99 ? `scale(${scale})` : "";
  }

  const fitScale = Math.min(
    1,
    (stageHeight - padding) / frameHeight,
    (stageWidth - padding) / frameWidth,
  );
  const targetScale = fitScale * zoom;
  return targetScale < 0.99 ? `scale(${targetScale})` : targetScale > 1.01 ? `scale(${targetScale})` : "";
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
