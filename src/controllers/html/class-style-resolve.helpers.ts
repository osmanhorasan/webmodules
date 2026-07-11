/**
 * @fileoverview Element class listesi + stylesheet CSS → stil paneli değerleri
 * @module html/class-style-resolve
 *
 * Performans: büyük Tailwind CSS her seçimde yeniden parse edilmesin diye
 * stylesheet parse + class indeksi cache'lenir.
 */
import type { HTMLElementTypes } from "../../modules/html/index";
import { parseInlineStyle } from "./inline-style.helpers";

export interface ClassStyleRule {
  readonly classes: readonly string[];
  readonly declarations: Readonly<Record<string, string>>;
  readonly order: number;
}

export interface ParsedStylesheet {
  readonly rules: readonly ClassStyleRule[];
  /** class adı → o class'ı içeren kurallar */
  readonly byClass: ReadonlyMap<string, readonly ClassStyleRule[]>;
}

const PARSE_CACHE_MAX = 12;
const parseCache = new Map<string, ParsedStylesheet>();

/** `class` attribute → token listesi */
export function readElementClassList(element: HTMLElementTypes): readonly string[] {
  const attrs = element.attributes as Record<string, unknown> | undefined;
  const raw = attrs?.class;
  if (typeof raw !== "string" || !raw.trim()) return [];
  return raw.trim().split(/\s+/).filter(Boolean);
}

export function clearClassStyleParseCache(): void {
  parseCache.clear();
}

/**
 * Basit class seçicilerini parse eder: `.foo`, `.foo.bar`
 * @media / :hover / element seçicileri atlanır (MVP).
 */
export function parseClassStyleRules(cssText: string): readonly ClassStyleRule[] {
  return getParsedStylesheet(cssText).rules;
}

export function getParsedStylesheet(cssText: string): ParsedStylesheet {
  if (!cssText.trim()) {
    return { rules: [], byClass: new Map() };
  }

  const cached = parseCache.get(cssText);
  if (cached) return cached;

  const rules = parseClassStyleRulesUncached(cssText);
  const byClass = new Map<string, ClassStyleRule[]>();
  for (const rule of rules) {
    for (const cls of rule.classes) {
      const list = byClass.get(cls);
      if (list) list.push(rule);
      else byClass.set(cls, [rule]);
    }
  }

  const parsed: ParsedStylesheet = { rules, byClass };
  if (parseCache.size >= PARSE_CACHE_MAX) {
    const oldest = parseCache.keys().next().value;
    if (oldest !== undefined) parseCache.delete(oldest);
  }
  parseCache.set(cssText, parsed);
  return parsed;
}

function parseClassStyleRulesUncached(cssText: string): ClassStyleRule[] {
  const rules: ClassStyleRule[] = [];
  const withoutAtBlocks = cssText.replace(
    /@[^{]+\{[^{}]*(?:\{[^{}]*\}[^{]*)*\}/g,
    " ",
  );

  const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;
  let match: RegExpExecArray | null;
  let order = 0;

  while ((match = ruleRe.exec(withoutAtBlocks)) !== null) {
    const selectorPart = match[1]!.trim();
    const body = match[2]!;
    if (!selectorPart) continue;

    for (const selector of selectorPart.split(",")) {
      const classes = extractClassSelector(selector.trim());
      if (!classes?.length) continue;
      rules.push({
        classes,
        declarations: expandShorthandDeclarations(parseInlineStyle(body)),
        order: order++,
      });
    }
  }

  return rules;
}

function extractClassSelector(selector: string): string[] | null {
  if (!selector.startsWith(".")) return null;

  let unescaped = "";
  for (let i = 0; i < selector.length; i++) {
    if (selector[i] === "\\" && i + 1 < selector.length) {
      unescaped += selector[i + 1];
      i++;
      continue;
    }
    unescaped += selector[i];
  }

  if (/[\s>+~#\[]/.test(unescaped)) return null;
  if (/:[a-z]/i.test(unescaped.replace(/\.[^\s.]+/g, ""))) return null;

  const tokens: string[] = [];
  const classRe = /\.((?:\\.|[A-Za-z0-9_-])+)/g;
  let m: RegExpExecArray | null;
  while ((m = classRe.exec(selector)) !== null) {
    tokens.push(m[1]!.replace(/\\(.)/g, "$1"));
  }
  return tokens.length ? tokens : null;
}

function expandShorthandDeclarations(
  decls: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = { ...decls };

  assignBox(out, "margin");
  assignBox(out, "padding");

  if (out["border-width"]) {
    assignFour(out, out["border-width"], "border-*-width");
  }
  if (out["border-style"]) {
    assignFour(out, out["border-style"], "border-*-style");
  }
  if (out["border-color"]) {
    assignFour(out, out["border-color"], "border-*-color");
  }

  if (out["border-radius"]) {
    const [t, r, b, l] = toFour(splitCssList(out["border-radius"]));
    out["border-top-left-radius"] ??= t;
    out["border-top-right-radius"] ??= r;
    out["border-bottom-right-radius"] ??= b;
    out["border-bottom-left-radius"] ??= l;
  }

  if (out.border) {
    const border = out.border.trim();
    const widthMatch = border.match(/^(\S+)/);
    if (widthMatch) {
      out["border-width"] ??= widthMatch[1]!;
      assignFour(out, widthMatch[1]!, "border-*-width");
    }
    const styleMatch = border.match(
      /\b(solid|dashed|dotted|none|double|groove|ridge|inset|outset)\b/i,
    );
    if (styleMatch) {
      const style = styleMatch[1]!.toLowerCase();
      out["border-style"] ??= style;
      assignFour(out, style, "border-*-style");
    }
  }

  return out;
}

function assignBox(out: Record<string, string>, prefix: "margin" | "padding"): void {
  const value = out[prefix];
  if (!value) return;
  const [t, r, b, l] = toFour(splitCssList(value));
  out[`${prefix}-top`] ??= t;
  out[`${prefix}-right`] ??= r;
  out[`${prefix}-bottom`] ??= b;
  out[`${prefix}-left`] ??= l;
}

function assignFour(
  out: Record<string, string>,
  value: string,
  pattern: "border-*-width" | "border-*-style" | "border-*-color",
): void {
  const [t, r, b, l] = toFour(splitCssList(value));
  const suffix = pattern.replace("border-*-", "");
  out[`border-top-${suffix}`] ??= t;
  out[`border-right-${suffix}`] ??= r;
  out[`border-bottom-${suffix}`] ??= b;
  out[`border-left-${suffix}`] ??= l;
}

function toFour(parts: string[]): [string, string, string, string] {
  if (parts.length === 0) return ["", "", "", ""];
  if (parts.length === 1) return [parts[0]!, parts[0]!, parts[0]!, parts[0]!];
  if (parts.length === 2) return [parts[0]!, parts[1]!, parts[0]!, parts[1]!];
  if (parts.length === 3) return [parts[0]!, parts[1]!, parts[2]!, parts[1]!];
  return [parts[0]!, parts[1]!, parts[2]!, parts[3]!];
}

function splitCssList(value: string): string[] {
  return value.trim().split(/\s+/).filter(Boolean);
}

/** Element class'larına uyan kuralları birleştir (indeksli) */
export function resolveClassStyleMap(
  classList: readonly string[],
  cssText: string,
): Record<string, string> {
  if (!classList.length || !cssText.trim()) return {};

  const classSet = new Set(classList);
  const { byClass } = getParsedStylesheet(cssText);
  const matched = new Map<number, ClassStyleRule>();

  for (const cls of classList) {
    const candidates = byClass.get(cls);
    if (!candidates) continue;
    for (const rule of candidates) {
      if (matched.has(rule.order)) continue;
      if (rule.classes.every((c) => classSet.has(c))) {
        matched.set(rule.order, rule);
      }
    }
  }

  const matching = [...matched.values()].sort((a, b) => {
    const spec = a.classes.length - b.classes.length;
    if (spec !== 0) return spec;
    return a.order - b.order;
  });

  const merged: Record<string, string> = {};
  for (const rule of matching) {
    Object.assign(merged, rule.declarations);
  }
  return merged;
}

export function resolveClassStyleMapForElement(
  element: HTMLElementTypes,
  cssText: string,
): Record<string, string> {
  return resolveClassStyleMap(readElementClassList(element), cssText);
}

export function readClassStyleProperty(
  element: HTMLElementTypes,
  cssText: string,
  cssProp: string,
): string {
  const map = resolveClassStyleMapForElement(element, cssText);
  return map[cssProp.toLowerCase()] ?? "";
}
