/**
 * @fileoverview Layout listesi paneli
 * @module panel/layout-list
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import {
  getElementCategoryLabel,
  normalizeComponentGroup,
} from "../../modules/component/index";
import type Editor from "../editor/editor.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { BLOCKS_SECTION_CLASS } from "./blocks.controllers";
import {
  PANEL_LIST_ROOT_CLASS,
  PANEL_LIST_TOOLBAR_CLASS,
  PANEL_LIST_SEARCH_CLASS,
  PANEL_LIST_ITEMS_CLASS,
  PANEL_LIST_ITEM_CLASS,
  PANEL_LIST_ITEM_ACTIVE_CLASS,
  PANEL_LIST_EMPTY_CLASS,
} from "./panel-list.base";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { filterOutDisabledExtensionContent } from "../extension/extension-content-visibility.helpers";

export interface LayoutListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (layoutId: ID) => void;
  readonly onDesign?: (layoutId: ID) => void;
}

export interface LayoutListMountResult {
  readonly root: HTMLElement;
  update(layouts?: readonly Layout[], activeId?: ID): void;
  destroy(): void;
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function resolveListSection(layout: Layout): string {
  const group = normalizeComponentGroup(layout.group);
  if (group) return group;
  if (layout.category) return getElementCategoryLabel(layout.category);
  return "Layout";
}

function formatLayoutSubtitle(layout: Layout): string {
  const parts: string[] = [];
  const group = normalizeComponentGroup(layout.group);
  if (group) parts.push(group);
  if (layout.category) parts.push(getElementCategoryLabel(layout.category));
  const slotCount = Object.keys(layout.slots).length;
  parts.push(`${slotCount} slot`);
  return parts.join(" · ");
}

function layoutMatchesQuery(layout: Layout, query: string): boolean {
  const haystack = [
    layout.name,
    layout.description,
    layout.group,
    layout.category,
    layout.category ? getElementCategoryLabel(layout.category) : "",
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function groupLayouts(layouts: readonly Layout[]): Map<string, Layout[]> {
  const sections = new Map<string, Layout[]>();
  for (const layout of layouts) {
    const key = resolveListSection(layout);
    const items = sections.get(key) ?? [];
    items.push(layout);
    sections.set(key, items);
  }
  return new Map([...sections.entries()].sort(([a], [b]) => a.localeCompare(b, "tr")));
}

export namespace LayoutListController {
  export function mount(options: LayoutListMountOptions): LayoutListMountResult {
    const target = resolveMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureWebmodulesStyles(doc);

    let activeId: ID | undefined;
    let allLayouts: readonly Layout[] = filterOutDisabledExtensionContent(
      options.editor.getProject().layouts,
      options.editor.getProject(),
    );

    const root = doc.createElement("div");
    root.className = PANEL_LIST_ROOT_CLASS;

    const toolbar = doc.createElement("div");
    toolbar.className = PANEL_LIST_TOOLBAR_CLASS;

    const searchInput = doc.createElement("input");
    searchInput.type = "search";
    searchInput.className = PANEL_LIST_SEARCH_CLASS;
    searchInput.placeholder = "Layout ara…";
    toolbar.appendChild(searchInput);

    const itemsEl = doc.createElement("div");
    itemsEl.className = PANEL_LIST_ITEMS_CLASS;

    root.append(toolbar, itemsEl);
    target.appendChild(root);

    const render = (layouts: readonly Layout[]) => {
      itemsEl.replaceChildren();

      if (layouts.length === 0) {
        const empty = doc.createElement("p");
        empty.className = PANEL_LIST_EMPTY_CLASS;
        empty.textContent = "Layout yok — toolbar'dan ekleyin";
        itemsEl.appendChild(empty);
        return;
      }

      for (const [sectionTitle, sectionItems] of groupLayouts(layouts)) {
        const section = doc.createElement("section");
        section.className = BLOCKS_SECTION_CLASS;

        const title = doc.createElement("h3");
        title.className = "wm-blocks-section-title";
        title.textContent = sectionTitle;
        section.appendChild(title);

        const itemsWrap = doc.createElement("div");
        itemsWrap.className = "wm-blocks-section-items";

        for (const layout of sectionItems) {
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = PANEL_LIST_ITEM_CLASS;
          btn.dataset.itemId = layout.id;
          if (layout.id === activeId) {
            btn.classList.add(PANEL_LIST_ITEM_ACTIVE_CLASS);
          }

          const titleEl = doc.createElement("span");
          titleEl.className = "wm-item-title";
          titleEl.textContent = layout.name;
          btn.appendChild(titleEl);

          const subtitle = formatLayoutSubtitle(layout);
          if (subtitle) {
            const sub = doc.createElement("span");
            sub.className = "wm-item-sub";
            sub.textContent = subtitle;
            btn.appendChild(sub);
          }

          btn.addEventListener("click", () => {
            activeId = layout.id;
            options.onSelect?.(layout.id);
            options.onDesign?.(layout.id);
            render(layouts);
          });

          itemsWrap.appendChild(btn);
        }

        section.appendChild(itemsWrap);
        itemsEl.appendChild(section);
      }
    };

    const onSearchInput = () => {
      const query = searchInput.value.trim().toLowerCase();
      const filtered = query
        ? allLayouts.filter((layout) => layoutMatchesQuery(layout, query))
        : allLayouts;
      render(filtered);
    };

    searchInput.addEventListener("input", onSearchInput);
    render(allLayouts);

    return {
      root,
      update(layouts?, nextActiveId?) {
        allLayouts =
          layouts ??
          filterOutDisabledExtensionContent(
            options.editor.getProject().layouts,
            options.editor.getProject(),
          );
        if (nextActiveId !== undefined) activeId = nextActiveId;
        onSearchInput();
      },
      destroy() {
        searchInput.removeEventListener("input", onSearchInput);
        root.remove();
      },
    };
  }
}
