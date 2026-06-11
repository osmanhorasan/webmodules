/**
 * @fileoverview Navigation listesi ve öğe ağacı
 * @module panel/navigation-list
 */
import type { ID } from "../../modules/common/index";
import type { Navigation, NavigationItem } from "../../modules/navigation/index";
import type Editor from "../editor/editor.controllers";
import { PanelListBase, resolvePanelListMountTarget } from "./panel-list.base";

export const NAV_LIST_STYLES_ID = "wm-nav-list-styles" as const;

const CSS = `
.wm-nav-list-root {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.wm-nav-menus {
  flex-shrink: 0;
  border-bottom: 1px solid var(--color-border, #e5e5e5);
  max-height: 40%;
  overflow-y: auto;
}
.wm-nav-items {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0.5rem;
}
.wm-nav-item-row {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.5rem;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 6px;
  margin-bottom: 0.25rem;
  cursor: grab;
  background: var(--color-background, #fff);
  font-size: 0.8125rem;
}
.wm-nav-item-row.is-active {
  border-color: var(--color-primary, #6366f1);
}
.wm-nav-preview {
  flex-shrink: 0;
  padding: 0.5rem 0.625rem;
  border-top: 1px solid var(--color-border, #e5e5e5);
  font-size: 0.75rem;
}
.wm-nav-preview-bar {
  display: flex;
  gap: 1rem;
  padding: 0.5rem;
  background: var(--color-surface, #f3f4f6);
  border-radius: 6px;
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(NAV_LIST_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = NAV_LIST_STYLES_ID;
  style.textContent = CSS;
  doc.head.appendChild(style);
}

export interface NavigationListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onNavigationSelect?: (navigationId: ID) => void;
}

export interface NavigationListMountResult {
  readonly root: HTMLElement;
  update(navigations?: readonly Navigation[]): void;
  destroy(): void;
}

function flattenItems(
  items: readonly NavigationItem[],
  depth = 0,
): { item: NavigationItem; depth: number }[] {
  const out: { item: NavigationItem; depth: number }[] = [];
  const sorted = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  for (const item of sorted) {
    out.push({ item, depth });
    if (item.children?.length) {
      out.push(...flattenItems(item.children, depth + 1));
    }
  }
  return out;
}

export namespace NavigationListController {
  export function mount(options: NavigationListMountOptions): NavigationListMountResult {
    const target = resolvePanelListMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureStyles(doc);

    const root = doc.createElement("div");
    root.className = "wm-nav-list-root";

    const menusSlot = doc.createElement("div");
    menusSlot.className = "wm-nav-menus";

    const itemsEl = doc.createElement("div");
    itemsEl.className = "wm-nav-items";

    const preview = doc.createElement("div");
    preview.className = "wm-nav-preview";

    root.append(menusSlot, itemsEl, preview);
    target.appendChild(root);

    let selectedNavId: ID | undefined;
    let selectedItemId: ID | undefined;

    let menuList = PanelListBase.mount({
      container: menusSlot,
      emptyLabel: "Navigation yok",
      items: (options.editor.getProject().navigations ?? []).map((n) => ({
        id: n.id,
        title: n.name,
        subtitle: n.type,
      })),
      onSelect: (id) => {
        selectedNavId = id;
        selectedItemId = undefined;
        options.onNavigationSelect?.(id);
        renderItems();
        renderPreview();
      },
    });

    const renderItems = () => {
      itemsEl.replaceChildren();
      const nav = options.editor
        .getProject()
        .navigations?.find((n) => n.id === selectedNavId);
      if (!nav) {
        itemsEl.textContent = "Menü seçin";
        return;
      }

      for (const { item, depth } of flattenItems(nav.items)) {
        const row = doc.createElement("div");
        row.className = "wm-nav-item-row";
        row.style.paddingLeft = `calc(0.5rem + ${depth * 0.75}rem)`;
        row.draggable = true;
        row.dataset.itemId = item.id;
        if (item.id === selectedItemId) row.classList.add("is-active");
        row.textContent = item.label;

        row.addEventListener("click", () => {
          selectedItemId = item.id;
          options.editor.setInspectorContext({
            type: "navItem",
            id: item.id,
            parentId: nav.id,
          });
          renderItems();
        });

        itemsEl.appendChild(row);
      }
    };

    const renderPreview = () => {
      preview.replaceChildren();
      const nav = options.editor
        .getProject()
        .navigations?.find((n) => n.id === selectedNavId);
      if (!nav) return;

      const bar = doc.createElement("div");
      bar.className = "wm-nav-preview-bar";
      for (const item of nav.items.slice(0, 6)) {
        const link = doc.createElement("span");
        link.textContent = item.label;
        bar.appendChild(link);
      }
      preview.appendChild(bar);
    };

    const render = () => {
      const navigations = options.editor.getProject().navigations ?? [];
      menuList.destroy();
      menuList = PanelListBase.mount({
        container: menusSlot,
        emptyLabel: "Navigation yok",
        items: navigations.map((n) => ({
          id: n.id,
          title: n.name,
          subtitle: n.type,
        })),
        activeId: selectedNavId,
        onSelect: (id) => {
          selectedNavId = id;
          selectedItemId = undefined;
          options.onNavigationSelect?.(id);
          renderItems();
          renderPreview();
        },
      });
      renderItems();
      renderPreview();
    };

    render();

    return {
      root,
      update() {
        render();
      },
      destroy() {
        menuList.destroy();
        root.remove();
      },
    };
  }
}
