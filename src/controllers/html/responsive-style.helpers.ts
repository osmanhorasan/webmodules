/**
 * @fileoverview Viewport breakpoint inline stil override'ları
 * @module html/responsive-style
 */
import type { HTMLElementTypes } from "../../modules/html/index";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import {
  applyStyleProperty,
  mergeStyles,
  parseInlineStyle,
  readStyleProperty,
  stringifyInlineStyle,
} from "./inline-style.helpers";

export const STYLE_BREAKPOINTS_ATTR = "data-wm-style-breakpoints" as const;

export type StyleBreakpointPreset = "mobile" | "tablet" | "desktop";
export type StyleEditPreset = "base" | StyleBreakpointPreset;

export type BreakpointStyleOverrides = Partial<
  Record<StyleBreakpointPreset, string>
>;

function readAttrs(element: HTMLElementTypes): Record<string, unknown> {
  return (element.attributes ?? {}) as Record<string, unknown>;
}

export function readBaseStyle(element: HTMLElementTypes): string {
  const style = readAttrs(element).style;
  return typeof style === "string" ? style : "";
}

export function readBreakpointOverrides(
  element: HTMLElementTypes,
): BreakpointStyleOverrides {
  const raw = readAttrs(element)[STYLE_BREAKPOINTS_ATTR];
  if (typeof raw !== "string" || !raw.trim()) return {};

  try {
    const parsed = JSON.parse(raw) as BreakpointStyleOverrides;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

export function writeBaseStyle(
  element: HTMLElementTypes,
  style: string,
): HTMLElementTypes {
  const attrs = { ...readAttrs(element) };
  if (style.trim()) attrs.style = style;
  else delete attrs.style;
  return { ...element, attributes: attrs as HTMLElementTypes["attributes"] };
}

export function writeBreakpointOverride(
  element: HTMLElementTypes,
  preset: StyleBreakpointPreset,
  style: string,
): HTMLElementTypes {
  const attrs = { ...readAttrs(element) };
  const overrides = { ...readBreakpointOverrides(element) };

  if (style.trim()) overrides[preset] = style;
  else delete overrides[preset];

  if (Object.keys(overrides).length > 0) {
    attrs[STYLE_BREAKPOINTS_ATTR] = JSON.stringify(overrides);
  } else {
    delete attrs[STYLE_BREAKPOINTS_ATTR];
  }

  return { ...element, attributes: attrs as HTMLElementTypes["attributes"] };
}

export function resolveStyleBreakpoint(
  viewport: CanvasViewportPreset,
): StyleBreakpointPreset | null {
  if (viewport === "mobile" || viewport === "tablet" || viewport === "desktop") {
    return viewport;
  }
  return null;
}

export function resolveEffectiveStyle(
  element: HTMLElementTypes,
  viewport: CanvasViewportPreset,
): string {
  const base = parseInlineStyle(readBaseStyle(element));
  const breakpoint = resolveStyleBreakpoint(viewport);
  if (!breakpoint) {
    return stringifyInlineStyle(base);
  }

  const overrides = readBreakpointOverrides(element);
  const overrideStyle = overrides[breakpoint];
  if (!overrideStyle?.trim()) {
    return stringifyInlineStyle(base);
  }

  return stringifyInlineStyle(mergeStyles(base, parseInlineStyle(overrideStyle)));
}

export function readStyleLayer(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
): string {
  if (editPreset === "base") return readBaseStyle(element);
  return readBreakpointOverrides(element)[editPreset] ?? "";
}

export function writeStyleLayer(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  style: string,
): HTMLElementTypes {
  if (editPreset === "base") return writeBaseStyle(element, style);
  return writeBreakpointOverride(element, editPreset, style);
}

export function patchStylePropertyOnLayer(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  cssProp: string,
  value: unknown,
): HTMLElementTypes {
  const current = readStyleLayer(element, editPreset);
  const next = applyStyleProperty(current, cssProp, value);
  return writeStyleLayer(element, editPreset, next);
}

export function readStylePropertyFromLayer(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  cssProp: string,
): string {
  return readStyleProperty(readStyleLayer(element, editPreset), cssProp);
}

export function hasBreakpointOverride(
  element: HTMLElementTypes,
  preset: StyleBreakpointPreset,
): boolean {
  const style = readBreakpointOverrides(element)[preset];
  return Boolean(style?.trim());
}

/** Aktif düzenleme katmanında CSS özelliği açıkça set edilmiş mi */
export function isPropertyModifiedOnLayer(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  cssProp: string,
): boolean {
  const layerStyle = readStyleLayer(element, editPreset);
  return Boolean(readStyleProperty(layerStyle, cssProp).trim());
}

/** Canvas viewport → stil düzenleme katmanı */
export function viewportToStyleEditPreset(
  viewport: CanvasViewportPreset,
): StyleEditPreset {
  if (viewport === "mobile" || viewport === "tablet" || viewport === "desktop") {
    return viewport;
  }
  return "base";
}

/** Stil düzenleme katmanı → canvas viewport */
export function styleEditPresetToViewport(
  preset: StyleEditPreset,
): CanvasViewportPreset {
  if (preset === "mobile" || preset === "tablet" || preset === "desktop") {
    return preset;
  }
  return "full";
}
