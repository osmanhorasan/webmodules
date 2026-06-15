/**
 * @fileoverview Component düzenleme modu için kompakt blok ekleme paleti
 * @module panel/component-insert-palette
 */
import type { ID } from "../../modules/common/index";
import type { BlockLibrary } from "../../modules/block/index";
import { BlockControllers } from "../block/block.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const COMPONENT_INSERT_PALETTE_CLASS = "wm-component-insert-palette" as const;
export const COMPONENT_INSERT_PALETTE_ITEMS_CLASS = "wm-component-insert-palette-items" as const;
export const COMPONENT_INSERT_PALETTE_ITEM_CLASS = "wm-component-insert-palette-item" as const;

export interface ComponentInsertPaletteMountOptions {
  readonly container: HTMLElement;
  readonly library: BlockLibrary;
  readonly onInsert: (blockId: ID) => void;
  readonly onOpenBlocksPanel?: () => void;
}

export interface ComponentInsertPaletteMountResult {
  readonly root: HTMLElement;
  update(library: BlockLibrary): void;
  destroy(): void;
}

function getBlockIcon(label: string, icon?: string): string {
  if (icon) return icon.slice(0, 2).toUpperCase();
  return label.slice(0, 1).toUpperCase();
}

function renderPalette(
  root: HTMLElement,
  library: BlockLibrary,
  onInsert: (blockId: ID) => void,
  onOpenBlocksPanel?: () => void,
): void {
  const doc = root.ownerDocument;
  root.replaceChildren();

  const header = doc.createElement("div");
  header.className = "wm-component-insert-palette-header";

  const title = doc.createElement("h3");
  title.className = "wm-component-insert-palette-title";
  title.textContent = "Element Ekle";

  const hint = doc.createElement("p");
  hint.className = "wm-component-insert-palette-hint";
  hint.textContent = "Bloklara tıklayarak component içine ekleyin.";

  header.append(title, hint);

  if (onOpenBlocksPanel) {
    const openBtn = doc.createElement("button");
    openBtn.type = "button";
    openBtn.className = "wm-component-insert-palette-open";
    openBtn.textContent = "Tüm bloklar";
    openBtn.title = "Sol panelde Bloklar sekmesini aç";
    openBtn.addEventListener("click", onOpenBlocksPanel);
    header.appendChild(openBtn);
  }

  root.appendChild(header);

  const items = doc.createElement("div");
  items.className = COMPONENT_INSERT_PALETTE_ITEMS_CLASS;

  const definitions = BlockControllers.getDefinitions(library);
  if (definitions.length === 0) {
    const empty = doc.createElement("p");
    empty.className = "wm-component-insert-palette-empty";
    empty.textContent = "Henüz blok tanımlı değil.";
    root.appendChild(empty);
    return;
  }

  for (const definition of definitions) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = COMPONENT_INSERT_PALETTE_ITEM_CLASS;
    button.title = definition.description ?? definition.label;

    const icon = doc.createElement("span");
    icon.className = "wm-component-insert-palette-icon";
    icon.textContent = getBlockIcon(definition.label, definition.icon);

    const label = doc.createElement("span");
    label.className = "wm-component-insert-palette-label";
    label.textContent = definition.label;

    button.append(icon, label);
    button.addEventListener("click", () => onInsert(definition.id));
    items.appendChild(button);
  }

  root.appendChild(items);
}

export namespace ComponentInsertPaletteController {
  export function mount(
    options: ComponentInsertPaletteMountOptions,
  ): ComponentInsertPaletteMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const root = doc.createElement("div");
    root.className = COMPONENT_INSERT_PALETTE_CLASS;
    options.container.appendChild(root);

    const onInsert = options.onInsert;
    const onOpenBlocksPanel = options.onOpenBlocksPanel;

    renderPalette(root, options.library, onInsert, onOpenBlocksPanel);

    return {
      root,
      update(library: BlockLibrary) {
        renderPalette(root, library, onInsert, onOpenBlocksPanel);
      },
      destroy() {
        root.remove();
      },
    };
  }
}
