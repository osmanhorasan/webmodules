/**
 * @fileoverview Canvas element kutu boyutu (width/height/margin) yardımcıları
 * @module canvas/element-box
 */
import type { HTMLElementTypes } from "../../modules/html/index";

const MIN_BOX_SIZE = 24;

export type ResizeEdge = "n" | "s" | "e" | "w";
export type ResizeCorner = "nw" | "ne" | "sw" | "se";
export type ResizeHandle = ResizeEdge | ResizeCorner;

export interface ElementBox {
  readonly width: number;
  readonly height: number;
  readonly marginLeft: number;
  readonly marginTop: number;
}

export interface ResizeSession {
  readonly handle: ResizeHandle;
  readonly elementId: string;
  readonly startClientRect: DOMRect;
  readonly startBox: ElementBox;
  /** Başlangıç genişlik / yükseklik — köşe sürüklemesinde oran korunur */
  readonly aspectRatio: number;
}

function isCornerHandle(handle: ResizeHandle): handle is ResizeCorner {
  return handle === "nw" || handle === "ne" || handle === "sw" || handle === "se";
}

function fitCornerToAspectRatio(
  handle: ResizeCorner,
  start: DOMRect,
  clientX: number,
  clientY: number,
  aspect: number,
): { left: number; top: number; right: number; bottom: number } {
  const ratio = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;

  let width: number;
  let height: number;

  switch (handle) {
    case "se":
      width = clientX - start.left;
      height = clientY - start.top;
      break;
    case "sw":
      width = start.right - clientX;
      height = clientY - start.top;
      break;
    case "ne":
      width = clientX - start.left;
      height = start.bottom - clientY;
      break;
    case "nw":
      width = start.right - clientX;
      height = start.bottom - clientY;
      break;
  }

  width = Math.max(1, width);
  height = Math.max(1, height);

  if (width / height > ratio) {
    width = height * ratio;
  } else {
    height = width / ratio;
  }

  switch (handle) {
    case "se":
      return {
        left: start.left,
        top: start.top,
        right: start.left + width,
        bottom: start.top + height,
      };
    case "sw":
      return {
        left: start.right - width,
        top: start.top,
        right: start.right,
        bottom: start.top + height,
      };
    case "ne":
      return {
        left: start.left,
        top: start.bottom - height,
        right: start.left + width,
        bottom: start.bottom,
      };
    case "nw":
      return {
        left: start.right - width,
        top: start.bottom - height,
        right: start.right,
        bottom: start.bottom,
      };
  }
}

function clampCornerBox(
  handle: ResizeCorner,
  start: DOMRect,
  left: number,
  top: number,
  right: number,
  bottom: number,
  aspect: number,
): { left: number; top: number; right: number; bottom: number } {
  const ratio = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  let width = right - left;
  let height = bottom - top;

  if (width < MIN_BOX_SIZE) {
    width = MIN_BOX_SIZE;
    height = width / ratio;
  }
  if (height < MIN_BOX_SIZE) {
    height = MIN_BOX_SIZE;
    width = height * ratio;
  }

  switch (handle) {
    case "se":
      return {
        left: start.left,
        top: start.top,
        right: start.left + width,
        bottom: start.top + height,
      };
    case "sw":
      return {
        left: start.right - width,
        top: start.top,
        right: start.right,
        bottom: start.top + height,
      };
    case "ne":
      return {
        left: start.left,
        top: start.bottom - height,
        right: start.left + width,
        bottom: start.bottom,
      };
    case "nw":
      return {
        left: start.right - width,
        top: start.bottom - height,
        right: start.right,
        bottom: start.bottom,
      };
  }
}

export function parseInlineStyle(style: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!style) return result;

  for (const chunk of style.split(";")) {
    const colon = chunk.indexOf(":");
    if (colon === -1) continue;
    const key = chunk.slice(0, colon).trim().toLowerCase();
    const value = chunk.slice(colon + 1).trim();
    if (key) result[key] = value;
  }

  return result;
}

export function stringifyInlineStyle(styles: Record<string, string>): string {
  return Object.entries(styles)
    .filter(([, value]) => value !== "")
    .map(([key, value]) => `${key}: ${value}`)
    .join("; ");
}

function parsePx(value: string | undefined, fallback = 0): number {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function readElementBox(element: HTMLElement): ElementBox {
  const computed = element.ownerDocument.defaultView?.getComputedStyle(element);
  const rect = element.getBoundingClientRect();

  return {
    width: rect.width,
    height: rect.height,
    marginLeft: parsePx(computed?.marginLeft),
    marginTop: parsePx(computed?.marginTop),
  };
}

export function applyElementBox(element: HTMLElement, box: ElementBox): void {
  element.style.boxSizing = "border-box";
  if (!element.style.display || element.style.display === "inline") {
    element.style.display = "block";
  }
  element.style.width = `${Math.max(MIN_BOX_SIZE, Math.round(box.width))}px`;
  element.style.height = `${Math.max(MIN_BOX_SIZE, Math.round(box.height))}px`;
  element.style.marginLeft = `${Math.round(box.marginLeft)}px`;
  element.style.marginTop = `${Math.round(box.marginTop)}px`;
}

function clampWidth(
  handle: ResizeHandle,
  left: number,
  right: number,
): { left: number; right: number; width: number } {
  let width = right - left;
  if (width >= MIN_BOX_SIZE) {
    return { left, right, width };
  }

  if (handle === "w" || handle === "sw" || handle === "nw") {
    left = right - MIN_BOX_SIZE;
  } else {
    right = left + MIN_BOX_SIZE;
  }

  return { left, right, width: MIN_BOX_SIZE };
}

function clampHeight(
  handle: ResizeHandle,
  top: number,
  bottom: number,
): { top: number; bottom: number; height: number } {
  let height = bottom - top;
  if (height >= MIN_BOX_SIZE) {
    return { top, bottom, height };
  }

  if (handle === "n" || handle === "nw" || handle === "ne") {
    top = bottom - MIN_BOX_SIZE;
  } else {
    bottom = top + MIN_BOX_SIZE;
  }

  return { top, bottom, height: MIN_BOX_SIZE };
}

export function computeResizedBox(
  session: ResizeSession,
  clientX: number,
  clientY: number,
): ElementBox {
  const { handle, startClientRect, startBox, aspectRatio } = session;

  let left = startClientRect.left;
  let top = startClientRect.top;
  let right = startClientRect.right;
  let bottom = startClientRect.bottom;

  if (isCornerHandle(handle)) {
    const fitted = fitCornerToAspectRatio(
      handle,
      startClientRect,
      clientX,
      clientY,
      aspectRatio,
    );
    const clamped = clampCornerBox(
      handle,
      startClientRect,
      fitted.left,
      fitted.top,
      fitted.right,
      fitted.bottom,
      aspectRatio,
    );
    left = clamped.left;
    top = clamped.top;
    right = clamped.right;
    bottom = clamped.bottom;
  } else {
    switch (handle) {
      case "e":
        right = clientX;
        break;
      case "w":
        left = clientX;
        break;
      case "s":
        bottom = clientY;
        break;
      case "n":
        top = clientY;
        break;
    }

    if (handle === "e" || handle === "w") {
      top = startClientRect.top;
      bottom = startClientRect.bottom;
    } else {
      left = startClientRect.left;
      right = startClientRect.right;
    }

    const widthResult = clampWidth(handle, left, right);
    left = widthResult.left;
    right = widthResult.right;

    const heightResult = clampHeight(handle, top, bottom);
    top = heightResult.top;
    bottom = heightResult.bottom;
  }

  const marginLeft = startBox.marginLeft + (left - startClientRect.left);
  const marginTop = startBox.marginTop + (top - startClientRect.top);

  return {
    width: right - left,
    height: bottom - top,
    marginLeft,
    marginTop,
  };
}

export function resolveStartAspectRatio(rect: DOMRect): number {
  if (rect.height <= 0) return 1;
  return rect.width / rect.height;
}

export function buildSizeStylePatch(
  element: HTMLElementTypes,
  box: ElementBox,
): Partial<HTMLElementTypes> {
  const attrs = element.attributes as Record<string, unknown> | undefined;
  const parsed = parseInlineStyle(
    typeof attrs?.style === "string" ? attrs.style : undefined,
  );

  parsed["box-sizing"] = "border-box";
  parsed.width = `${Math.round(box.width)}px`;
  parsed.height = `${Math.round(box.height)}px`;
  parsed["margin-left"] = `${Math.round(box.marginLeft)}px`;
  parsed["margin-top"] = `${Math.round(box.marginTop)}px`;

  if (!parsed.display) {
    parsed.display = "block";
  }

  const patch: Record<string, unknown> = {
    style: stringifyInlineStyle(parsed),
  };

  const tag = String(element.tag).toLowerCase();
  if (tag === "img" || tag === "video") {
    patch.width = String(Math.round(box.width));
    patch.height = String(Math.round(box.height));
  }

  return {
    attributes: patch as HTMLElementTypes["attributes"],
  };
}
