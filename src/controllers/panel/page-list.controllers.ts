/**
 * @fileoverview Editör sayfa listesi panel mount
 * @module panel/page-list
 */
import type { ID } from "../../modules/common/index";
import type { Page } from "../../modules/page/index";
import {
  EDITOR_PANEL_BODY_CLASS,
  EDITOR_PANEL_HEADER_CLASS,
} from "./panel.shell";

export const PAGE_LIST_ROOT_CLASS = "wm-page-list-root" as const;
export const PAGE_LIST_CLASS = "wm-page-list" as const;
export const PAGE_LIST_ITEM_CLASS = "wm-page-item" as const;
export const PAGE_LIST_ITEM_ACTIVE_CLASS = "is-active" as const;
export const PAGE_LIST_STYLES_ID = "wm-page-list-styles" as const;

const PAGE_LIST_CSS = `
.${PAGE_LIST_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.${PAGE_LIST_CLASS} {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.${PAGE_LIST_ITEM_CLASS} {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
  padding: 0.5rem 0.625rem;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 6px;
  background: var(--color-background, #fff);
  cursor: pointer;
  text-align: left;
  font: inherit;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.${PAGE_LIST_ITEM_CLASS}:hover {
  border-color: color-mix(in srgb, var(--color-primary, #6366f1) 45%, var(--color-border, #ddd));
  background: color-mix(in srgb, var(--color-surface, #f5f5f5) 85%, var(--color-primary, #6366f1) 15%);
}
.${PAGE_LIST_ITEM_CLASS}.${PAGE_LIST_ITEM_ACTIVE_CLASS} {
  border-color: var(--color-primary, #6366f1);
  background: color-mix(in srgb, var(--color-primary, #6366f1) 12%, var(--color-background, #fff));
}
.wm-page-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text, #222);
}
.wm-page-route {
  font-size: 0.75rem;
  color: var(--color-textMuted, #888);
}
`;

export interface PageListMountOptions {
  readonly container: HTMLElement;
  readonly pages: readonly Page[];
  readonly currentPageId?: ID;
  readonly title?: string;
  readonly onSelect: (pageId: ID) => void;
}

export interface PageListMountResult {
  readonly root: HTMLElement;
  readonly list: HTMLUListElement;
  update(pages: readonly Page[], currentPageId?: ID): void;
  destroy(): void;
}

function ensurePageListStyles(doc: Document): void {
  if (doc.getElementById(PAGE_LIST_STYLES_ID)) return;

  const style = doc.createElement("style");
  style.id = PAGE_LIST_STYLES_ID;
  style.textContent = PAGE_LIST_CSS;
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

function renderItems(
  list: HTMLUListElement,
  pages: readonly Page[],
  currentPageId: ID | undefined,
  onSelect: (pageId: ID) => void,
): void {
  list.replaceChildren();

  for (const page of pages) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = PAGE_LIST_ITEM_CLASS;
    button.dataset.pageId = page.id;

    if (currentPageId === page.id) {
      button.classList.add(PAGE_LIST_ITEM_ACTIVE_CLASS);
    }

    const title = document.createElement("span");
    title.className = "wm-page-title";
    title.textContent = page.title;

    const route = document.createElement("span");
    route.className = "wm-page-route";
    route.textContent = page.route;

    button.append(title, route);
    button.addEventListener("click", () => onSelect(page.id));
    item.appendChild(button);
    list.appendChild(item);
  }
}

export namespace PageListController {
  export function mount(options: PageListMountOptions): PageListMountResult {
    const doc = options.container.ownerDocument;
    ensurePageListStyles(doc);

    const target = resolveMountTarget(options.container);
    const ownsWrapper = !target.classList.contains(EDITOR_PANEL_BODY_CLASS);

    let root: HTMLElement;
    let list: HTMLUListElement;

    if (ownsWrapper && !target.querySelector(`.${PAGE_LIST_ROOT_CLASS}`)) {
      root = doc.createElement("div");
      root.className = PAGE_LIST_ROOT_CLASS;

      if (
        options.title &&
        !target.closest(`.${EDITOR_PANEL_HEADER_CLASS}`) &&
        !target.querySelector(`.${EDITOR_PANEL_HEADER_CLASS}`)
      ) {
        const header = doc.createElement("header");
        header.className = EDITOR_PANEL_HEADER_CLASS;
        header.textContent = options.title;
        root.appendChild(header);
      }

      const body = doc.createElement("div");
      body.className = EDITOR_PANEL_BODY_CLASS;
      list = doc.createElement("ul");
      list.className = PAGE_LIST_CLASS;
      body.appendChild(list);
      root.appendChild(body);
      target.appendChild(root);
    } else {
      root = target.closest(`.${PAGE_LIST_ROOT_CLASS}`) ?? target;
      list =
        (target.querySelector(`.${PAGE_LIST_CLASS}`) as HTMLUListElement | null) ??
        (() => {
          const ul = doc.createElement("ul");
          ul.className = PAGE_LIST_CLASS;
          target.appendChild(ul);
          return ul;
        })();
    }

    const onSelect = options.onSelect;

    renderItems(list, options.pages, options.currentPageId, onSelect);

    return {
      root,
      list,
      update(pages: readonly Page[], currentPageId?: ID) {
        renderItems(list, pages, currentPageId, onSelect);
      },
      destroy() {
        list.remove();
        if (root.classList.contains(PAGE_LIST_ROOT_CLASS)) {
          root.remove();
        }
      },
    };
  }
}
