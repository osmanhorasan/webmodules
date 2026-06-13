/**
 * @fileoverview Blocks (palette) panel mount
 * @module panel/blocks
 */
import type { ID } from "../../modules/common/index";
import type { ElementCategory } from "../../modules/element/index";
import type { BlockDefinition, BlockLibrary } from "../../modules/block/index";
import { BlockControllers } from "../block/block.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";

export const BLOCKS_ROOT_CLASS = "wm-blocks-root" as const;
export const BLOCKS_LIST_CLASS = "wm-blocks-list" as const;
export const BLOCKS_SECTION_CLASS = "wm-blocks-section" as const;
export const BLOCKS_ITEM_CLASS = "wm-block-item" as const;
export const BLOCKS_STYLES_ID = "wm-blocks-styles" as const;

const CATEGORY_LABELS: Record<ElementCategory, string> = {
  layout: "Layout",
  content: "Content",
  form: "Form",
  media: "Media",
  navigation: "Navigation",
  ui: "UI",
  utility: "Utility",
  custom: "Custom",
};

const BLOCKS_CSS = `
.${BLOCKS_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text);
}
.${BLOCKS_LIST_CLASS} {
  display: flex;
  flex-direction: column;
  gap: var(--wm-gap-md, 16px);
  padding: var(--wm-gap-md, 16px);
  box-sizing: border-box;
}
.${BLOCKS_SECTION_CLASS} {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.wm-blocks-section-title {
  margin: 0;
  font-size: var(--wm-font-size-sm);
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--wm-color-text-muted);
  border-bottom: 1px solid var(--wm-color-border);
  padding-bottom: 0.375rem;
}
.wm-blocks-section-items {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.${BLOCKS_ITEM_CLASS} {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--wm-color-border);
  border-radius: 6px;
  background: var(--wm-color-bg);
  color: var(--wm-color-text);
  cursor: grab;
  text-align: left;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  box-sizing: border-box;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.${BLOCKS_ITEM_CLASS}:hover {
  border-color: color-mix(in srgb, var(--wm-color-primary) 45%, var(--wm-color-border));
  background: color-mix(in srgb, var(--wm-color-surface) 85%, var(--wm-color-primary) 15%);
}
.${BLOCKS_ITEM_CLASS}:active {
  cursor: grabbing;
}
.wm-block-icon {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--wm-font-size-sm);
  font-weight: 700;
  color: var(--wm-color-primary);
  background: color-mix(in srgb, var(--wm-color-primary) 12%, var(--wm-color-surface));
  border-radius: 4px;
}
.wm-block-label {
  flex: 1;
  min-width: 0;
  font-size: var(--wm-font-size-sm);
  font-weight: 500;
  color: var(--wm-color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wm-blocks-empty {
  padding: 1.5rem 0.75rem;
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text-muted);
  text-align: center;
}
`;

export interface BlocksMountOptions {
  readonly container: HTMLElement;
  readonly library: BlockLibrary;
  readonly onInsert: (blockId: ID) => void;
  readonly onDragStart: (blockId: ID) => void;
}

export interface BlocksMountResult {
  readonly root: HTMLElement;
  update(library: BlockLibrary): void;
  destroy(): void;
}

function ensureBlocksStyles(doc: Document): void {
  if (doc.getElementById(BLOCKS_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = BLOCKS_STYLES_ID;
  style.textContent = BLOCKS_CSS;
  doc.head.appendChild(style);
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) {
    return body;
  }
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) {
    return container;
  }
  return container;
}

function getBlockIcon(definition: BlockDefinition): string {
  if (definition.icon) return definition.icon.slice(0, 2).toUpperCase();
  return definition.label.slice(0, 1).toUpperCase();
}

function renderLibrary(
  list: HTMLElement,
  library: BlockLibrary,
  onInsert: (blockId: ID) => void,
  onDragStart: (blockId: ID) => void,
): void {
  list.replaceChildren();
  const definitions = BlockControllers.getDefinitions(library);

  if (definitions.length === 0) {
    const empty = document.createElement("p");
    empty.className = "wm-blocks-empty";
    empty.textContent = "Henüz blok tanımlı değil.";
    list.appendChild(empty);
    return;
  }

  const byCategory = new Map<ElementCategory, BlockDefinition[]>();
  for (const def of definitions) {
    const items = byCategory.get(def.category) ?? [];
    items.push(def);
    byCategory.set(def.category, items);
  }

  for (const [category, items] of byCategory) {
    const section = document.createElement("section");
    section.className = BLOCKS_SECTION_CLASS;

    const title = document.createElement("h3");
    title.className = "wm-blocks-section-title";
    title.textContent = CATEGORY_LABELS[category] ?? category;
    section.appendChild(title);

    const itemsWrap = document.createElement("div");
    itemsWrap.className = "wm-blocks-section-items";

    for (const def of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = BLOCKS_ITEM_CLASS;
      button.draggable = true;
      button.dataset.blockId = def.id;
      button.title = def.description ?? def.label;

      const icon = document.createElement("span");
      icon.className = "wm-block-icon";
      icon.textContent = getBlockIcon(def);

      const label = document.createElement("span");
      label.className = "wm-block-label";
      label.textContent = def.label;

      button.append(icon, label);

      let dragActive = false;

      button.addEventListener("dragstart", (event) => {
        dragActive = true;
        event.dataTransfer?.setData("text/plain", def.id);
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "copy";
        }
        onDragStart(def.id);
      });

      button.addEventListener("dragend", () => {
        window.setTimeout(() => {
          dragActive = false;
        }, 0);
      });

      button.addEventListener("click", () => {
        if (dragActive) return;
        onInsert(def.id);
      });

      itemsWrap.appendChild(button);
    }

    section.appendChild(itemsWrap);
    list.appendChild(section);
  }
}

export namespace BlocksController {
  export function mount(options: BlocksMountOptions): BlocksMountResult {
    const doc = options.container.ownerDocument;
    ensureBlocksStyles(doc);

    const target = resolveMountTarget(options.container);
    const root = doc.createElement("div");
    root.className = BLOCKS_ROOT_CLASS;

    const list = doc.createElement("div");
    list.className = BLOCKS_LIST_CLASS;
    root.appendChild(list);
    target.appendChild(root);

    const onInsert = options.onInsert;
    const onDragStart = options.onDragStart;

    renderLibrary(list, options.library, onInsert, onDragStart);

    return {
      root,
      update(library: BlockLibrary) {
        renderLibrary(list, library, onInsert, onDragStart);
      },
      destroy() {
        root.remove();
      },
    };
  }
}
