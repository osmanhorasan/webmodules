/**
 * @fileoverview Stil alanı veri bağlama (data-wm-style-binds)
 * @module ui/style-controls/style-bind
 */
import type { HTMLElementTypes } from "../../../modules/html/index";

export const STYLE_BINDS_ATTR = "data-wm-style-binds" as const;

export type StyleFieldBinds = Record<string, string>;

function readAttrs(element: HTMLElementTypes): Record<string, unknown> {
  return (element.attributes ?? {}) as Record<string, unknown>;
}

export function readStyleFieldBinds(element: HTMLElementTypes): StyleFieldBinds {
  const raw = readAttrs(element)[STYLE_BINDS_ATTR];
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as StyleFieldBinds;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readStyleFieldBind(
  element: HTMLElementTypes,
  cssProp: string,
): string | undefined {
  const value = readStyleFieldBinds(element)[cssProp];
  return value?.trim() ? value : undefined;
}

export function writeStyleFieldBind(
  element: HTMLElementTypes,
  cssProp: string,
  bindKey: string | undefined,
): HTMLElementTypes {
  const attrs = { ...readAttrs(element) };
  const binds = { ...readStyleFieldBinds(element) };

  if (bindKey?.trim()) binds[cssProp] = bindKey.trim();
  else delete binds[cssProp];

  if (Object.keys(binds).length > 0) {
    attrs[STYLE_BINDS_ATTR] = JSON.stringify(binds);
  } else {
    delete attrs[STYLE_BINDS_ATTR];
  }

  return { ...element, attributes: attrs as HTMLElementTypes["attributes"] };
}

export function isStyleFieldBound(
  element: HTMLElementTypes,
  cssProp: string,
): boolean {
  return Boolean(readStyleFieldBind(element, cssProp));
}
