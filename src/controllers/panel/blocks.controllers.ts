/**
 * @fileoverview Blocks (palette) panel mount
 * @module panel/blocks
 */
import type { ID } from "../../modules/common/index";
import type { ElementCategory } from "../../modules/element/index";
import { ELEMENT_CATEGORY_LABELS } from "../../modules/component/component-category.registry";
import type { BlockDefinition, BlockLibrary } from "../../modules/block/index";
import { BlockControllers } from "../block/block.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const BLOCKS_ROOT_CLASS = "wm-blocks-root" as const;
export const BLOCKS_LIST_CLASS = "wm-blocks-list" as const;
export const BLOCKS_SECTION_CLASS = "wm-blocks-section" as const;
export const BLOCKS_ITEM_CLASS = "wm-block-item" as const;
export const BLOCKS_STYLES_ID = "wm-blocks-styles" as const;

const CATEGORY_LABELS = ELEMENT_CATEGORY_LABELS;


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
      if (def.palettePreview?.length) {
        icon.classList.add("wm-block-palette-preview");
        for (const ratio of def.palettePreview) {
          const col = document.createElement("span");
          col.className = "wm-block-palette-col";
          col.style.flex = `${ratio} 1 0`;
          icon.appendChild(col);
        }
      } else {
        icon.textContent = getBlockIcon(def);
      }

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
    ensureWebmodulesStyles(doc);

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
