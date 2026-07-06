/**
 * @fileoverview JSON → HTML dönüştürücü (JsonConverter)
 * @module common/bundle
 */
import type { HTMLElementTypes } from "../../modules/html/html_element.types";
import { STYLE_BREAKPOINTS_ATTR } from "../html/responsive-style.helpers";

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const RAW_TEXT_TAGS = new Set(["script", "style"]);

const HIDDEN_RENDER_ATTRS = new Set<string>([STYLE_BREAKPOINTS_ATTR]);

function escapeAttr(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

class JsonConverter {
  convertToElement(element: HTMLElementTypes | string | null | undefined): string {
    if (element === null || element === undefined) {
      return "";
    }

    if (typeof element === "string") {
      return escapeHtml(element);
    }

    if (!element.tag) {
      return element.content ? escapeHtml(String(element.content)) : "";
    }

    const tag = String(element.tag);
    const isVoid = VOID_TAGS.has(tag);
    const open = this.getStart(element);

    if (isVoid) {
      return open;
    }

    if (Array.isArray(element.children) && element.children.length > 0) {
      const inner = element.children
        .map((child) => this.convertToElement(child as HTMLElementTypes))
        .join("");
      return open + inner + this.getEnd(tag);
    }

    if (element.content !== undefined && element.content !== null) {
      const text = RAW_TEXT_TAGS.has(tag)
        ? String(element.content)
        : escapeHtml(String(element.content));
      return open + text + this.getEnd(tag);
    }

    return open + this.getEnd(tag);
  }

  attributesParser(attributes: Record<string, unknown>): string {
    let attributesString = "";

    for (const [attribute, value] of Object.entries(attributes)) {
      if (HIDDEN_RENDER_ATTRS.has(attribute)) continue;
      if (value === false || value === undefined || value === null) {
        continue;
      }
      if (value === true) {
        attributesString += ` ${attribute}`;
        continue;
      }
      attributesString += ` ${attribute}="${escapeAttr(value)}"`;
    }

    return attributesString;
  }

  getStart(element: HTMLElementTypes): string {
    const tag = String(element.tag);
    if (element.attributes && Object.keys(element.attributes).length > 0) {
      return `<${tag}${this.attributesParser(element.attributes as Record<string, unknown>)}>`;
    }
    return `<${tag}>`;
  }

  getEnd(tag: string): string {
    return `</${tag}>`;
  }

  render(element: HTMLElementTypes, target: HTMLElement | string = "body"): HTMLElement | null {
    const htmlString = this.convertToElement(element);
    const container =
      typeof target === "string"
        ? (document.querySelector(target) as HTMLElement | null)
        : target;

    if (!container || !htmlString) {
      return null;
    }

    const template = container.ownerDocument.createElement("template");
    template.innerHTML = htmlString.trim();
    const nodes = [...template.content.childNodes];

    if (nodes.length === 0) {
      return null;
    }

    let lastElement: HTMLElement | null = null;
    for (const node of nodes) {
      container.appendChild(node);
      if (node instanceof HTMLElement) {
        lastElement = node;
      }
    }

    return lastElement;
  }

  renderAll(
    elements: readonly HTMLElementTypes[],
    target: HTMLElement | string = "body",
  ): HTMLElement | null {
    const container =
      typeof target === "string"
        ? (document.querySelector(target) as HTMLElement | null)
        : target;

    if (!container) {
      return null;
    }

    container.replaceChildren();
    let lastElement: HTMLElement | null = null;

    for (const element of elements) {
      const rendered = this.render(element, container);
      if (rendered) {
        lastElement = rendered;
      }
    }

    return lastElement;
  }
}

export default new JsonConverter();
