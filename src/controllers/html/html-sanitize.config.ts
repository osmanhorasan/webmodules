/**
 * @fileoverview HTML içe aktarma için tag/attribute güvenlik kuralları
 * @module html/sanitize-config
 */

/** Tamamen reddedilen tag'ler */
export const DENIED_HTML_TAGS = new Set([
  "script",
  "iframe",
  "object",
  "embed",
  "applet",
  "base",
  "meta",
  "link",
  "form",
  "input",
  "textarea",
  "select",
  "option",
  "frame",
  "frameset",
  "template",
]);

/** İçe aktarımda ağaca eklenmeyen; styles alanına çıkarılan tag */
export const EXTRACT_STYLE_TAGS = new Set(["style"]);

/** İzin verilen HTML tag'leri (SVG dahil) */
export const ALLOWED_HTML_TAGS = new Set([
  "a",
  "abbr",
  "address",
  "article",
  "aside",
  "audio",
  "b",
  "blockquote",
  "br",
  "button",
  "canvas",
  "caption",
  "circle",
  "cite",
  "code",
  "col",
  "colgroup",
  "data",
  "datalist",
  "dd",
  "defs",
  "del",
  "details",
  "dfn",
  "div",
  "dl",
  "dt",
  "em",
  "figcaption",
  "figure",
  "footer",
  "g",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hr",
  "i",
  "img",
  "ins",
  "kbd",
  "label",
  "legend",
  "li",
  "line",
  "main",
  "mark",
  "nav",
  "ol",
  "p",
  "path",
  "picture",
  "polygon",
  "polyline",
  "pre",
  "q",
  "rect",
  "s",
  "section",
  "small",
  "source",
  "span",
  "strong",
  "sub",
  "summary",
  "sup",
  "svg",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "time",
  "tr",
  "track",
  "u",
  "ul",
  "use",
  "var",
  "video",
  "wbr",
]);

/** Reddedilen attribute önekleri */
export const DENIED_ATTR_PREFIXES = ["on"];

/** Reddedilen attribute adları */
export const DENIED_ATTR_NAMES = new Set([
  "formaction",
  "xlink:href",
]);

export const HTML_IMPORT_LIMITS = {
  maxHtmlLength: 512_000,
  maxDepth: 32,
  maxNodes: 500,
} as const;

const UNSAFE_URL_PROTOCOL = /^\s*javascript:/i;

export function isSafeUrl(value: string): boolean {
  return !UNSAFE_URL_PROTOCOL.test(value.trim());
}

export function isAllowedTag(tag: string): boolean {
  const normalized = tag.toLowerCase();
  if (DENIED_HTML_TAGS.has(normalized)) return false;
  if (EXTRACT_STYLE_TAGS.has(normalized)) return false;
  return ALLOWED_HTML_TAGS.has(normalized);
}

export function isAllowedAttribute(name: string): boolean {
  const lower = name.toLowerCase();
  if (DENIED_ATTR_NAMES.has(lower)) return false;
  for (const prefix of DENIED_ATTR_PREFIXES) {
    if (lower.startsWith(prefix)) return false;
  }
  return true;
}
