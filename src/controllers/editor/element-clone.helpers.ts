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
import type { Layout, LayoutSlot } from "../../modules/layout/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/index";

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

function collectLayoutSlots(
  node: HTMLElementTypes,
  slots: Record<string, LayoutSlot>,
): void {
  const attrs = node.attributes as Record<string, unknown> | undefined;
  const slotName = attrs?.["data-slot"];
  if (typeof slotName === "string" && slotName.trim()) {
    slots[slotName] = {
      description: `${slotName} alanı`,
      required: false,
    };
  }
  node.children?.forEach((child) => collectLayoutSlots(child, slots));
}

export function buildLayoutFromElement(
  element: HTMLElementTypes,
  id: ID,
  name: string,
  description?: string,
): Layout {
  const structure = cloneElementForTemplate(element);
  const slots: Record<string, LayoutSlot> = {};
  collectLayoutSlots(structure, slots);

  if (Object.keys(slots).length === 0) {
    slots.content = {
      description: "Sayfa içeriği",
      required: false,
    };
  }

  return {
    id,
    name,
    description,
    structure,
    slots,
  };
}
