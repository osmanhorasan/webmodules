/**
 * @fileoverview Component yöneticisi listesi
 * @module panel/component-list
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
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

export interface ComponentListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (componentId: ID) => void;
  readonly onDesign?: (componentId: ID) => void;
}

export interface ComponentListMountResult {
  readonly root: HTMLElement;
  update(components?: readonly Component[], activeId?: ID): void;
  destroy(): void;
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function resolveListSection(component: Component): string {
  const group = normalizeComponentGroup(component.group);
  if (group) return group;
  return getElementCategoryLabel(component.category);
}

function formatComponentSubtitle(component: Component): string {
  const category = getElementCategoryLabel(component.category);
  const group = normalizeComponentGroup(component.group);
  if (group) return `${group} · ${category}`;
  return category;
}

function componentMatchesQuery(component: Component, query: string): boolean {
  const haystack = [
    component.name,
    component.group,
    component.category,
    getElementCategoryLabel(component.category),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function groupComponents(components: readonly Component[]): Map<string, Component[]> {
  const sections = new Map<string, Component[]>();
  for (const component of components) {
    const key = resolveListSection(component);
    const items = sections.get(key) ?? [];
    items.push(component);
    sections.set(key, items);
  }
  return new Map([...sections.entries()].sort(([a], [b]) => a.localeCompare(b, "tr")));
}

export namespace ComponentListController {
  export function mount(options: ComponentListMountOptions): ComponentListMountResult {
    const target = resolveMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureWebmodulesStyles(doc);

    let activeId: ID | undefined;
    let allComponents: readonly Component[] = options.editor.getProject().components ?? [];

    const root = doc.createElement("div");
    root.className = PANEL_LIST_ROOT_CLASS;

    const toolbar = doc.createElement("div");
    toolbar.className = PANEL_LIST_TOOLBAR_CLASS;

    const searchInput = doc.createElement("input");
    searchInput.type = "search";
    searchInput.className = PANEL_LIST_SEARCH_CLASS;
    searchInput.placeholder = "Component ara…";
    toolbar.appendChild(searchInput);

    const itemsEl = doc.createElement("div");
    itemsEl.className = PANEL_LIST_ITEMS_CLASS;

    root.append(toolbar, itemsEl);
    target.appendChild(root);

    const render = (components: readonly Component[]) => {
      itemsEl.replaceChildren();

      if (components.length === 0) {
        const empty = doc.createElement("p");
        empty.className = PANEL_LIST_EMPTY_CLASS;
        empty.textContent = "Component yok";
        itemsEl.appendChild(empty);
        return;
      }

      for (const [sectionTitle, sectionItems] of groupComponents(components)) {
        const section = doc.createElement("section");
        section.className = BLOCKS_SECTION_CLASS;

        const title = doc.createElement("h3");
        title.className = "wm-blocks-section-title";
        title.textContent = sectionTitle;
        section.appendChild(title);

        const itemsWrap = doc.createElement("div");
        itemsWrap.className = "wm-blocks-section-items";

        for (const component of sectionItems) {
          const btn = doc.createElement("button");
          btn.type = "button";
          btn.className = PANEL_LIST_ITEM_CLASS;
          btn.dataset.itemId = component.id;
          if (component.id === activeId) {
            btn.classList.add(PANEL_LIST_ITEM_ACTIVE_CLASS);
          }

          const titleEl = doc.createElement("span");
          titleEl.className = "wm-item-title";
          titleEl.textContent = component.name;
          btn.appendChild(titleEl);

          const subtitle = formatComponentSubtitle(component);
          if (subtitle) {
            const sub = doc.createElement("span");
            sub.className = "wm-item-sub";
            sub.textContent = subtitle;
            btn.appendChild(sub);
          }

          btn.addEventListener("click", () => {
            activeId = component.id;
            options.onSelect?.(component.id);
            options.onDesign?.(component.id);
            render(components);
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
        ? allComponents.filter((component) => componentMatchesQuery(component, query))
        : allComponents;
      render(filtered);
    };

    searchInput.addEventListener("input", onSearchInput);
    render(allComponents);

    return {
      root,
      update(components?, nextActiveId?) {
        allComponents = components ?? options.editor.getProject().components ?? [];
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
