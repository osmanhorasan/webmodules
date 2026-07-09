/**
 * @fileoverview Sayfa öğesini component/layout şablonuna klonlama
 * @module editor/element-clone
 */
import {
  BLOCK_COMPONENT_ATTR,
  BLOCK_DROPPABLE_ATTR,
  BLOCK_EDITOR_CLASS,
  BLOCK_ELEMENT_ATTR,
  BLOCK_INSTANCE_ATTR,
} from "../../modules/block/index";
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/index";
import { collectSlotsFromStructure } from "../layout/layout-edit.helpers";

const STRIP_ATTRS = new Set([
  BLOCK_ELEMENT_ATTR,
  BLOCK_INSTANCE_ATTR,
  BLOCK_COMPONENT_ATTR,
  BLOCK_DROPPABLE_ATTR,
]);

function stripEditorClass(classValue: unknown): string | undefined {
  if (typeof classValue !== "string" || !classValue.trim()) return undefined;
  const next = classValue
    .split(/\s+/)
    .filter((token) => token && token !== BLOCK_EDITOR_CLASS)
    .join(" ");
  return next || undefined;
}

export function cloneElementForTemplate(element: HTMLElementTypes): HTMLElementTypes {
  const cloned = HTMLElementControllers.clone(element);
  return stripEditorMetadata(cloned);
}

const EDITOR_CHROME_CLASSES = [
  BLOCK_EDITOR_CLASS,
  "wm-element-selected",
  "wm-block-just-added",
  "wm-dom-layer-hover",
  "wm-canvas-element-dragging",
  "wm-canvas-drop-active",
  "wm-canvas-nested-drop",
] as const;

/** Önizleme / export DOM'undan editör görsel ipuçlarını kaldırır */
export function stripEditorChromeFromDom(root: HTMLElement): void {
  const nodes = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const node of nodes) {
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const element = node as HTMLElement;
    for (const className of EDITOR_CHROME_CLASSES) {
      element.classList.remove(className);
    }
    if (element.hasAttribute("hidden")) {
      element.remove();
    }
  }
}

/** Canvas'taki canlı DOM'u önizleme viewport'una klonlar (API verisi dahil) */
export function cloneEditorCanvasIntoPreview(
  canvas: HTMLElement,
  viewport: HTMLElement,
): boolean {
  viewport.replaceChildren();

  let cloned = 0;
  for (const child of canvas.children) {
    if (!(child instanceof HTMLElement)) continue;
    viewport.appendChild(child.cloneNode(true));
    cloned += 1;
  }

  if (!cloned) return false;

  stripEditorChromeFromDom(viewport);
  return true;
}

function stripEditorMetadata(node: HTMLElementTypes): HTMLElementTypes {
  const raw = { ...(node.attributes ?? {}) } as Record<string, unknown>;

  for (const key of STRIP_ATTRS) {
    delete raw[key];
  }

  const className = stripEditorClass(raw.class);
  if (className) raw.class = className;
  else delete raw.class;

  const children = node.children?.map((child) => stripEditorMetadata(child));

  return {
    ...node,
    attributes: Object.keys(raw).length > 0 ? (raw as HTMLElementTypes["attributes"]) : undefined,
    ...(children ? { children } : {}),
  };
}

export function suggestElementDisplayName(element: HTMLElementTypes): string {
  const tag = String(element.tag).toLowerCase();
  const attrs = element.attributes as Record<string, unknown> | undefined;
  const className = typeof attrs?.class === "string" ? attrs.class.split(/\s+/)[0] : undefined;
  if (className) return `${tag}.${className}`;
  if (typeof element.content === "string" && element.content.trim()) {
    const snippet = element.content.trim().slice(0, 24);
    return `${tag} — ${snippet}`;
  }
  return tag;
}


export function buildLayoutFromElement(
  element: HTMLElementTypes,
  id: ID,
  name: string,
  description?: string,
): Layout {
  const structure = cloneElementForTemplate(element);
  const slots = collectSlotsFromStructure(structure);

  return {
    id,
    name,
    description,
    structure,
    slots,
  };
}
