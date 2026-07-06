/**
 * @fileoverview Ham HTML → HTMLElementTypes dönüştürücü (güvenli içe aktarma)
 * @module html/deserializer
 */
import type { HTMLElementTypes } from "../../modules/html/html_element.types";
import {
  HTML_IMPORT_LIMITS,
  isAllowedAttribute,
  isAllowedTag,
  isSafeUrl,
} from "./html-sanitize.config";

export interface HtmlImportResult {
  readonly element: HTMLElementTypes;
  readonly extractedStyles: string;
  readonly warnings: string[];
}

export class HtmlImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HtmlImportError";
  }
}

const URL_ATTRS = new Set(["href", "src", "xlink:href", "poster"]);
const HTML_IMPORT_ROOT_CLASS = "wm-import-root";

function isWhitespaceOnly(text: string): boolean {
  return text.trim().length === 0;
}

function pushTextChild(
  elementChildren: HTMLElementTypes[],
  text: string,
): void {
  if (isWhitespaceOnly(text)) return;
  elementChildren.push({ tag: "span", content: text.trim() });
}

function getParser(doc: Document): DOMParser {
  return doc.defaultView?.DOMParser
    ? new doc.defaultView.DOMParser()
    : new DOMParser();
}

function normalizeHtmlInput(html: string): string {
  const trimmed = html.trim();
  if (!trimmed) {
    throw new HtmlImportError("HTML içeriği boş olamaz.");
  }
  if (trimmed.length > HTML_IMPORT_LIMITS.maxHtmlLength) {
    throw new HtmlImportError(
      `HTML çok büyük (maks. ${Math.round(HTML_IMPORT_LIMITS.maxHtmlLength / 1024)}KB).`,
    );
  }
  return trimmed;
}

function parseDocument(html: string, doc: Document): Document {
  const parser = getParser(doc);
  const wrapped = `<div id="wm-html-import-root">${html}</div>`;
  const parsed = parser.parseFromString(wrapped, "text/html");
  const parseError = parsed.querySelector("parsererror");
  if (parseError) {
    throw new HtmlImportError("HTML ayrıştırılamadı. Geçerli HTML yapıştırın.");
  }
  return parsed;
}

function sanitizeAttributeValue(name: string, value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (URL_ATTRS.has(name.toLowerCase()) && !isSafeUrl(trimmed)) {
    return undefined;
  }

  return trimmed;
}

function collectAttributes(
  element: Element,
  warnings: string[],
): Record<string, string> | undefined {
  const attrs: Record<string, string> = {};

  for (const attr of Array.from(element.attributes)) {
    const name = attr.name.toLowerCase();

    if (!isAllowedAttribute(name)) {
      warnings.push(`Reddedilen öznitelik kaldırıldı: ${name}`);
      continue;
    }

    const value = sanitizeAttributeValue(name, attr.value);
    if (value === undefined) {
      warnings.push(`Güvensiz URL özniteliği kaldırıldı: ${name}`);
      continue;
    }

    attrs[attr.name] = value;
  }

  return Object.keys(attrs).length > 0 ? attrs : undefined;
}

function domToElement(
  node: Element,
  depth: number,
  state: { nodeCount: number; styleChunks: string[] },
  warnings: string[],
): HTMLElementTypes | null {
  if (depth > HTML_IMPORT_LIMITS.maxDepth) {
    warnings.push("Maksimum iç içe geçme derinliği aşıldı; bazı öğeler atlandı.");
    return null;
  }

  state.nodeCount += 1;
  if (state.nodeCount > HTML_IMPORT_LIMITS.maxNodes) {
    throw new HtmlImportError(
      `Çok fazla HTML öğesi (maks. ${HTML_IMPORT_LIMITS.maxNodes}).`,
    );
  }

  const tag = node.tagName.toLowerCase();

  if (tag === "style") {
    const css = node.textContent?.trim();
    if (css) state.styleChunks.push(css);
    return null;
  }

  if (!isAllowedTag(tag)) {
    warnings.push(`Desteklenmeyen veya güvensiz tag atlandı: <${tag}>`);
    return null;
  }

  const elementChildren: HTMLElementTypes[] = [];
  let textBuffer = "";

  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      textBuffer += child.textContent ?? "";
      continue;
    }

    if (child.nodeType !== Node.ELEMENT_NODE) continue;

    const childEl = child as Element;
    const childTag = childEl.tagName.toLowerCase();

    if (childTag === "style") {
      const css = childEl.textContent?.trim();
      if (css) state.styleChunks.push(css);
      continue;
    }

    if (textBuffer.length > 0) {
      pushTextChild(elementChildren, textBuffer);
      textBuffer = "";
    }

    const converted = domToElement(childEl, depth + 1, state, warnings);
    if (converted) elementChildren.push(converted);
  }

  const attributes = collectAttributes(node, warnings);
  const base: HTMLElementTypes = {
    tag: tag as HTMLElementTypes["tag"],
    ...(attributes ? { attributes } : {}),
  };

  if (elementChildren.length === 0) {
    if (textBuffer.length > 0 && !isWhitespaceOnly(textBuffer)) {
      return { ...base, content: textBuffer };
    }
    return base;
  }

  if (textBuffer.length > 0) {
    pushTextChild(elementChildren, textBuffer);
  }

  return { ...base, children: elementChildren };
}

function resolveRootElement(parsed: Document): Element {
  const wrapper = parsed.getElementById("wm-html-import-root");
  if (!wrapper) {
    throw new HtmlImportError("HTML kök öğesi bulunamadı.");
  }
  return wrapper;
}

function buildResultTree(
  wrapper: Element,
  warnings: string[],
): { element: HTMLElementTypes; extractedStyles: string } {
  const state = { nodeCount: 0, styleChunks: [] as string[] };
  const children: HTMLElementTypes[] = [];

  for (const child of Array.from(wrapper.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent?.trim();
      if (text) {
        children.push({ tag: "span", content: text });
      }
      continue;
    }

    if (child.nodeType !== Node.ELEMENT_NODE) continue;

    const converted = domToElement(child as Element, 0, state, warnings);
    if (converted) children.push(converted);
  }

  if (children.length === 0) {
    throw new HtmlImportError("İçe aktarılabilir HTML öğesi bulunamadı.");
  }

  const element: HTMLElementTypes =
    children.length === 1
      ? children[0]!
      : {
          tag: "div",
          attributes: { class: HTML_IMPORT_ROOT_CLASS },
          children,
        };

  return {
    element,
    extractedStyles: state.styleChunks.join("\n\n"),
  };
}

/**
 * Ham HTML string'ini güvenli HTMLElementTypes ağacına dönüştürür.
 */
export function parseHtmlToComponentTree(
  html: string,
  doc: Document = document,
): HtmlImportResult {
  const warnings: string[] = [];
  const normalized = normalizeHtmlInput(html);
  const parsed = parseDocument(normalized, doc);
  const wrapper = resolveRootElement(parsed);
  const { element, extractedStyles } = buildResultTree(wrapper, warnings);

  return { element, extractedStyles, warnings };
}
