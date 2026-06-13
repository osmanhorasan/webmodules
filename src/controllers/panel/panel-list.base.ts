/**
 * @fileoverview Paylaşılan panel liste bileşeni
 * @module panel/list-base
 */
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";

export const PANEL_LIST_BASE_STYLES_ID = "wm-panel-list-base-styles" as const;
export const PANEL_LIST_ROOT_CLASS = "wm-panel-list-root" as const;
export const PANEL_LIST_TOOLBAR_CLASS = "wm-panel-list-toolbar" as const;
export const PANEL_LIST_SEARCH_CLASS = "wm-panel-list-search" as const;
export const PANEL_LIST_ITEMS_CLASS = "wm-panel-list-items" as const;
export const PANEL_LIST_ITEM_CLASS = "wm-panel-list-item" as const;
export const PANEL_LIST_ITEM_ACTIVE_CLASS = "is-active" as const;
export const PANEL_LIST_EMPTY_CLASS = "wm-panel-list-empty" as const;

const BASE_CSS = `
.${PANEL_LIST_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  height: 100%;
  flex: 1 1 0;
  box-sizing: border-box;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
}
.${PANEL_LIST_TOOLBAR_CLASS} {
  display: flex;
  gap: var(--wm-gap-sm, 8px);
  padding: var(--wm-gap-sm, 8px) var(--wm-gap-sm, 10px);
  border-bottom: 1px solid var(--wm-color-border);
  flex-shrink: 0;
}
.${PANEL_LIST_SEARCH_CLASS} {
  flex: 1;
  min-width: 0;
  padding: var(--wm-gap-xs, 6px) var(--wm-gap-sm, 8px);
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  background: var(--wm-color-bg);
  color: var(--wm-color-text);
  transition: border-color var(--wm-motion-fast, 120ms ease);
}
.${PANEL_LIST_SEARCH_CLASS}:focus {
  outline: none;
  border-color: var(--wm-color-primary);
}
.${PANEL_LIST_ITEMS_CLASS} {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--wm-gap-sm, 8px) var(--wm-gap-sm, 10px);
  display: flex;
  flex-direction: column;
  gap: var(--wm-gap-sm, 8px);
}
.${PANEL_LIST_ITEM_CLASS} {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--wm-gap-xs, 4px);
  width: 100%;
  padding: var(--wm-gap-sm, 8px) var(--wm-gap-sm, 10px);
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  background: var(--wm-color-bg);
  cursor: pointer;
  text-align: left;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  transition: border-color var(--wm-motion-fast, 120ms ease), background var(--wm-motion-fast, 120ms ease);
}
.${PANEL_LIST_ITEM_CLASS}:hover {
  border-color: color-mix(in srgb, var(--wm-color-primary) 45%, var(--wm-color-border));
  background: color-mix(in srgb, var(--wm-color-surface) 85%, var(--wm-color-primary) 15%);
}
.${PANEL_LIST_ITEM_CLASS}.${PANEL_LIST_ITEM_ACTIVE_CLASS} {
  border-color: var(--wm-color-primary);
  background: color-mix(in srgb, var(--wm-color-primary) 12%, var(--wm-color-bg));
}
.${PANEL_LIST_ITEM_CLASS} .wm-item-title {
  font-size: var(--wm-font-size-sm, 14px);
  font-weight: var(--wm-font-weight-bold);
  color: var(--wm-color-text);
}
.${PANEL_LIST_ITEM_CLASS} .wm-item-sub {
  font-size: var(--wm-font-size-sm, 12px);
  color: var(--wm-color-text-muted);
}
.${PANEL_LIST_EMPTY_CLASS} {
  padding: var(--wm-gap-lg, 24px) var(--wm-gap-md, 14px);
  font-size: var(--wm-font-size-sm, 14px);
  color: var(--wm-color-text-muted);
  text-align: center;
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(PANEL_LIST_BASE_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = PANEL_LIST_BASE_STYLES_ID;
  style.textContent = BASE_CSS;
  doc.head.appendChild(style);
}

export function resolvePanelListMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

export interface PanelListItemData {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
}

export interface PanelListMountOptions {
  readonly container: HTMLElement;
  readonly emptyLabel?: string;
  readonly searchPlaceholder?: string;
  readonly items?: readonly PanelListItemData[];
  readonly activeId?: string;
  readonly onSelect?: (id: string) => void;
  readonly onSearch?: (query: string) => void;
}

export interface PanelListMountResult {
  readonly root: HTMLElement;
  readonly searchInput: HTMLInputElement;
  readonly itemsEl: HTMLElement;
  update(items: readonly PanelListItemData[], activeId?: string): void;
  destroy(): void;
}

export namespace PanelListBase {
  export function mount(options: PanelListMountOptions): PanelListMountResult {
    const target = resolvePanelListMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureStyles(doc);

    const root = doc.createElement("div");
    root.className = PANEL_LIST_ROOT_CLASS;

    const toolbar = doc.createElement("div");
    toolbar.className = PANEL_LIST_TOOLBAR_CLASS;

    const searchInput = doc.createElement("input");
    searchInput.type = "search";
    searchInput.className = PANEL_LIST_SEARCH_CLASS;
    searchInput.placeholder = options.searchPlaceholder ?? "Ara…";
    toolbar.appendChild(searchInput);

    const itemsEl = doc.createElement("div");
    itemsEl.className = PANEL_LIST_ITEMS_CLASS;

    root.append(toolbar, itemsEl);
    target.appendChild(root);

    let activeId = options.activeId;
    let allItems = options.items ?? [];

    const render = (items: readonly PanelListItemData[]) => {
      itemsEl.replaceChildren();
      if (items.length === 0) {
        const empty = doc.createElement("p");
        empty.className = PANEL_LIST_EMPTY_CLASS;
        empty.textContent = options.emptyLabel ?? "Kayıt yok";
        itemsEl.appendChild(empty);
        return;
      }

      for (const item of items) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = PANEL_LIST_ITEM_CLASS;
        btn.dataset.itemId = item.id;
        if (item.id === activeId) {
          btn.classList.add(PANEL_LIST_ITEM_ACTIVE_CLASS);
        }

        const title = doc.createElement("span");
        title.className = "wm-item-title";
        title.textContent = item.title;

        btn.appendChild(title);

        if (item.subtitle) {
          const sub = doc.createElement("span");
          sub.className = "wm-item-sub";
          sub.textContent = item.subtitle;
          btn.appendChild(sub);
        }

        btn.addEventListener("click", () => {
          activeId = item.id;
          options.onSelect?.(item.id);
          render(items);
        });

        itemsEl.appendChild(btn);
      }
    };

    const onSearchInput = () => {
      const q = searchInput.value.trim().toLowerCase();
      options.onSearch?.(q);
      const filtered = q
        ? allItems.filter(
            (item) =>
              item.title.toLowerCase().includes(q) ||
              item.subtitle?.toLowerCase().includes(q),
          )
        : allItems;
      render(filtered);
    };

    searchInput.addEventListener("input", onSearchInput);

    render(allItems);

    return {
      root,
      searchInput,
      itemsEl,
      update(items, nextActiveId) {
        allItems = [...items];
        if (nextActiveId !== undefined) {
          activeId = nextActiveId;
        }
        onSearchInput();
      },
      destroy() {
        searchInput.removeEventListener("input", onSearchInput);
        root.remove();
      },
    };
  }
}
