/**
 * @fileoverview Inline CSS parse/merge/apply yardımcıları
 * @module html/inline-style
 */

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

export function mergeStyles(
  base: Record<string, string>,
  override: Record<string, string>,
): Record<string, string> {
  return { ...base, ...override };
}

export function camelToCssProp(prop: string): string {
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function applyStyleProperty(
  style: string | undefined,
  cssProp: string,
  value: unknown,
): string {
  const normalizedProp = cssProp.includes("-") ? cssProp.toLowerCase() : camelToCssProp(cssProp);
  const parsed = parseInlineStyle(style);
  const nextValue = String(value ?? "").trim();

  if (!nextValue) {
    delete parsed[normalizedProp];
  } else {
    parsed[normalizedProp] = nextValue;
  }

  return stringifyInlineStyle(parsed) || "";
}

export function readStyleProperty(style: string | undefined, cssProp: string): string {
  const normalizedProp = cssProp.includes("-") ? cssProp.toLowerCase() : camelToCssProp(cssProp);
  return parseInlineStyle(style)[normalizedProp] ?? "";
}

export function removeStyleProperty(style: string | undefined, cssProp: string): string {
  return applyStyleProperty(style, cssProp, "");
}
