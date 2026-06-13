/**
 * @fileoverview Navigation listesi — modern ağaç görünümü
 * @module panel/navigation-list
 */
import type { ID } from "../../modules/common/index";
import type { Navigation, NavigationItem } from "../../modules/navigation/index";
import type { NavInsertPosition } from "../navigation/nav-tree.helpers";
import type Editor from "../editor/editor.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";

export const NAV_LIST_ROOT_CLASS = "wm-nav-list-root" as const;
export const NAV_LIST_STYLES_ID = "wm-nav-list-styles" as const;
export const NAV_TREE_CLASS = "wm-nav-tree" as const;
export const NAV_TREE_NODE_CLASS = "wm-nav-tree-node" as const;
export const NAV_TREE_ACTIVE_CLASS = "wm-nav-is-active" as const;

const ICON_CHEVRON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_MENU = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M2.5 8h11M2.5 12h11" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`;
const ICON_LINK = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.2 9.8a2.6 2.6 0 0 0 3.7 0l2.1-2.1a2.6 2.6 0 0 0-3.7-3.7L7.6 5.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M9.8 6.2a2.6 2.6 0 0 0-3.7 0L4 8.3a2.6 2.6 0 0 0 3.7 3.7l.7-.7" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
const ICON_GRIP = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5.5" cy="5" r="1" fill="currentColor"/><circle cx="10.5" cy="5" r="1" fill="currentColor"/><circle cx="5.5" cy="8" r="1" fill="currentColor"/><circle cx="10.5" cy="8" r="1" fill="currentColor"/><circle cx="5.5" cy="11" r="1" fill="currentColor"/><circle cx="10.5" cy="11" r="1" fill="currentColor"/></svg>`;
const ICON_CANVAS = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="3" width="11" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 6v4M6 8h4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;

const NAV_DRAG_MIME = "application/x-wm-nav-tree" as const;

const NAV_LIST_CSS = `
.${NAV_LIST_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
  color: var(--wm-color-text);
}
.wm-nav-section {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.wm-nav-section-menus {
  flex: 0 0 auto;
  border-bottom: 1px solid var(--wm-color-border);
}
.wm-nav-section-items {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.wm-nav-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--wm-gap-sm, 8px);
  padding: var(--wm-gap-sm, 10px) var(--wm-gap-md, 12px) var(--wm-gap-xs, 6px);
  flex-shrink: 0;
}
.wm-nav-section-title {
  margin: 0;
  font-family: var(--wm-font-heading);
  font-size: var(--wm-font-size-sm, 11px);
  font-weight: var(--wm-font-weight-bold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--wm-color-text-muted);
}
.wm-nav-search {
  width: 100%;
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  padding: var(--wm-gap-xs, 6px) var(--wm-gap-sm, 10px);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  color: var(--wm-color-text);
  background: var(--wm-color-bg);
  box-sizing: border-box;
  transition: border-color var(--wm-motion-fast, 120ms ease);
}
.wm-nav-search:focus {
  outline: none;
  border-color: var(--wm-color-primary);
}
.wm-nav-search-wrap {
  padding: 0 var(--wm-gap-sm, 10px) var(--wm-gap-sm, 8px);
  flex-shrink: 0;
}
.wm-nav-scroll-menus {
  flex: 0 0 auto;
  max-height: 7.5rem;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 10px);
}
.wm-nav-scroll-items {
  flex: 1 1 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 10px);
}
.${NAV_TREE_CLASS} {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.wm-nav-tree-leading {
  display: inline-flex;
  align-items: center;
  gap: var(--wm-gap-xs, 4px);
  width: 1.875rem;
  flex-shrink: 0;
}
.wm-nav-tree-row {
  display: flex;
  align-items: center;
  gap: var(--wm-gap-xs, 4px);
  min-height: 1.625rem;
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 8px);
  border-radius: var(--wm-radius-sm, 4px);
  box-sizing: border-box;
  position: relative;
  user-select: none;
  transition: background var(--wm-motion-fast, 120ms ease);
}
.wm-nav-tree-row:hover {
  background: color-mix(in srgb, var(--wm-color-surface) 88%, var(--wm-color-primary) 12%);
}
.wm-nav-tree-row.${NAV_TREE_ACTIVE_CLASS} {
  background: color-mix(in srgb, var(--wm-color-primary) 14%, var(--wm-color-bg));
  color: var(--wm-color-primary);
}
.wm-nav-tree-row.${NAV_TREE_ACTIVE_CLASS}::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0.1875rem;
  bottom: 0.1875rem;
  width: 2px;
  border-radius: 1px;
  background: var(--wm-color-primary);
}
.wm-nav-tree-chevron,
.wm-nav-tree-chevron-spacer {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}
.wm-nav-tree-chevron {
  padding: 0;
  border: none;
  border-radius: var(--wm-radius-sm, 4px);
  background: transparent;
  color: var(--wm-color-text-muted);
  cursor: pointer;
  transition: transform var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.wm-nav-tree-chevron:hover {
  color: var(--wm-color-text);
}
.wm-nav-tree-chevron svg {
  width: 0.75rem;
  height: 0.75rem;
}
.wm-nav-tree-node.is-open > .wm-nav-tree-row .wm-nav-tree-chevron {
  transform: rotate(90deg);
}
.wm-nav-tree-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  color: var(--wm-color-text-muted);
}
.wm-nav-tree-row.${NAV_TREE_ACTIVE_CLASS} .wm-nav-tree-icon {
  color: var(--wm-color-primary);
}
.wm-nav-tree-icon.is-menu {
  color: var(--wm-color-info);
}
.wm-nav-tree-icon svg {
  width: 0.875rem;
  height: 0.875rem;
}
.wm-nav-tree-label {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: var(--wm-gap-sm, 8px);
  padding: 0;
  border: none;
  background: none;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.wm-nav-tree-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wm-nav-tree-meta {
  flex-shrink: 0;
  font-size: var(--wm-font-size-sm, 11px);
  color: var(--wm-color-text-muted);
  opacity: 0.9;
}
.wm-nav-tree-row.${NAV_TREE_ACTIVE_CLASS} .wm-nav-tree-meta {
  color: color-mix(in srgb, var(--wm-color-primary) 65%, var(--wm-color-text-muted));
}
.wm-nav-tree-badge {
  flex-shrink: 0;
  font-size: var(--wm-font-size-sm, 10px);
  font-weight: var(--wm-font-weight-bold);
  color: var(--wm-color-text-muted);
  background: color-mix(in srgb, var(--wm-color-surface) 90%, var(--wm-color-border) 10%);
  padding: 1px var(--wm-gap-xs, 5px);
  border-radius: var(--wm-radius-full, 999px);
  text-transform: lowercase;
}
.wm-nav-tree-drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 0.875rem;
  height: 1rem;
  flex-shrink: 0;
  color: var(--wm-color-text-muted);
  opacity: 0;
  cursor: grab;
  transition: opacity var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.wm-nav-tree-row:hover .wm-nav-tree-drag-handle,
.wm-nav-tree-row.${NAV_TREE_ACTIVE_CLASS} .wm-nav-tree-drag-handle {
  opacity: 0.85;
}
.wm-nav-tree-row.is-menu-row .wm-nav-tree-drag-handle {
  display: none;
}
.wm-nav-tree-drag-handle svg {
  width: 0.75rem;
  height: 0.75rem;
}
.wm-nav-tree-row.is-dragging {
  opacity: 0.45;
}
.wm-nav-tree-row.is-drop-before {
  box-shadow: inset 0 2px 0 var(--wm-color-primary);
}
.wm-nav-tree-row.is-drop-after {
  box-shadow: inset 0 -2px 0 var(--wm-color-primary);
}
.${NAV_TREE_NODE_CLASS}.is-drop-inside > .wm-nav-tree-row {
  background: color-mix(in srgb, var(--wm-color-primary) 10%, var(--wm-color-bg));
  outline: 1px dashed color-mix(in srgb, var(--wm-color-primary) 55%, transparent);
  outline-offset: -1px;
}
.wm-nav-tree-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity var(--wm-motion-fast, 120ms ease);
}
.wm-nav-tree-row:hover .wm-nav-tree-actions,
.wm-nav-tree-row.${NAV_TREE_ACTIVE_CLASS} .wm-nav-tree-actions {
  opacity: 1;
}
.wm-nav-tree-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.375rem;
  height: 1.375rem;
  padding: 0;
  border: none;
  border-radius: var(--wm-radius-sm, 4px);
  background: transparent;
  color: var(--wm-color-text-muted);
  cursor: pointer;
  transition: background var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.wm-nav-tree-action-btn:hover {
  background: color-mix(in srgb, var(--wm-color-surface) 80%, var(--wm-color-primary) 20%);
  color: var(--wm-color-primary);
}
.wm-nav-tree-action-btn svg {
  width: 0.8125rem;
  height: 0.8125rem;
}
.wm-nav-tree-children {
  display: none;
  list-style: none;
  margin: 0;
  padding: 0 0 0 0.6875rem;
  position: relative;
}
.wm-nav-tree-node.is-open > .wm-nav-tree-children {
  display: block;
}
.wm-nav-tree-children::before {
  content: "";
  position: absolute;
  left: 0.6875rem;
  top: 0;
  bottom: 0.375rem;
  width: 1px;
  background: var(--wm-color-border);
  opacity: 0.9;
}
.wm-nav-tree-children > .${NAV_TREE_NODE_CLASS} {
  position: relative;
}
.wm-nav-tree-children > .${NAV_TREE_NODE_CLASS}::before {
  content: "";
  position: absolute;
  left: 0.6875rem;
  top: 0.8125rem;
  width: 0.5rem;
  height: 1px;
  background: var(--wm-color-border);
}
.wm-nav-tree-children .wm-nav-tree-row {
  padding-left: var(--wm-gap-md, 14px);
}
.wm-nav-empty {
  padding: var(--wm-gap-md, 14px) var(--wm-gap-md, 16px);
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text-muted);
  text-align: center;
}
`;

function ensureStyles(doc: Document): void {
  let style = doc.getElementById(NAV_LIST_STYLES_ID) as HTMLStyleElement | null;
  if (!style) {
    style = doc.createElement("style");
    style.id = NAV_LIST_STYLES_ID;
    doc.head.appendChild(style);
  }
  style.textContent = NAV_LIST_CSS;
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

function createTreeRow(doc: Document): HTMLDivElement {
  const row = doc.createElement("div");
  row.className = "wm-nav-tree-row";
  return row;
}

function createLeadingSlot(
  doc: Document,
  content: HTMLElement | null,
): HTMLSpanElement {
  const slot = doc.createElement("span");
  slot.className = "wm-nav-tree-leading";
  if (content) {
    slot.appendChild(content);
  }
  return slot;
}

function createChevronSpacer(doc: Document): HTMLSpanElement {
  const spacer = doc.createElement("span");
  spacer.className = "wm-nav-tree-chevron-spacer";
  spacer.setAttribute("aria-hidden", "true");
  return spacer;
}

function createDragHandle(doc: Document, itemId: ID): HTMLSpanElement {
  const handle = doc.createElement("span");
  handle.className = "wm-nav-tree-drag-handle";
  handle.title = "Sürükleyerek sırala";
  handle.draggable = true;
  handle.dataset.dragId = itemId;
  handle.innerHTML = ICON_GRIP;
  return handle;
}

function createCanvasActionButton(
  doc: Document,
  title: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "wm-nav-tree-action-btn";
  button.title = title;
  button.innerHTML = ICON_CANVAS;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function resolveNavDropPosition(
  row: HTMLElement,
  clientY: number,
): NavInsertPosition {
  const rect = row.getBoundingClientRect();
  if (!rect.height) {
    return "after";
  }

  const ratio = (clientY - rect.top) / rect.height;
  if (ratio > 0.28 && ratio < 0.72) {
    return "inside";
  }

  return ratio < 0.5 ? "before" : "after";
}

function findNavDropTarget(
  list: HTMLUListElement,
  clientY: number,
): { item: HTMLLIElement; row: HTMLDivElement } | null {
  const rows = list.querySelectorAll<HTMLDivElement>(".wm-nav-tree-row");

  for (const row of rows) {
    if (row.classList.contains("is-menu-row")) {
      continue;
    }

    const item = row.closest(`.${NAV_TREE_NODE_CLASS}`);
    if (!(item instanceof HTMLLIElement) || !item.dataset.itemId) {
      continue;
    }

    const rect = row.getBoundingClientRect();
    if (clientY >= rect.top && clientY <= rect.bottom) {
      return { item, row };
    }
  }

  return null;
}

function clearNavDropMarkers(list: HTMLUListElement): void {
  for (const row of list.querySelectorAll(".wm-nav-tree-row")) {
    row.classList.remove("is-dragging", "is-drop-before", "is-drop-after");
  }

  for (const node of list.querySelectorAll(`.${NAV_TREE_NODE_CLASS}`)) {
    node.classList.remove("is-drop-inside");
  }
}

function attachNavTreeDragDrop(
  list: HTMLUListElement,
  onReorder?: (sourceId: ID, targetId: ID, position: NavInsertPosition) => void,
  onExpandItem?: (itemId: ID) => void,
): () => void {
  let draggingId: ID | null = null;

  const readPayload = (event: DragEvent): ID | null => {
    const raw = event.dataTransfer?.getData(NAV_DRAG_MIME);
    if (!raw) {
      return draggingId;
    }

    try {
      const parsed = JSON.parse(raw) as { id?: ID };
      return parsed.id ?? null;
    } catch {
      return draggingId;
    }
  };

  const onDragStart = (event: DragEvent) => {
    const handle = (event.target as HTMLElement | null)?.closest(
      ".wm-nav-tree-drag-handle[data-drag-id]",
    );
    if (!(handle instanceof HTMLElement)) {
      return;
    }

    const id = handle.dataset.dragId as ID | undefined;
    if (!id) {
      return;
    }

    draggingId = id;
    event.dataTransfer?.setData(NAV_DRAG_MIME, JSON.stringify({ id }));
    event.dataTransfer!.effectAllowed = "move";

    const row = handle.closest(".wm-nav-tree-row");
    if (row instanceof HTMLElement) {
      row.classList.add("is-dragging");
    }
  };

  const onDragOver = (event: DragEvent) => {
    if (!draggingId) {
      return;
    }

    event.preventDefault();
    event.dataTransfer!.dropEffect = "move";
    clearNavDropMarkers(list);

    const target = findNavDropTarget(list, event.clientY);
    if (!target) {
      return;
    }

    const targetId = target.item.dataset.itemId as ID | undefined;
    if (!targetId || targetId === draggingId) {
      return;
    }

    const position = resolveNavDropPosition(target.row, event.clientY);
    if (position === "inside") {
      target.item.classList.add("is-drop-inside");
      return;
    }

    target.row.classList.add(
      position === "before" ? "is-drop-before" : "is-drop-after",
    );
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();

    const sourceId = readPayload(event);
    const target = findNavDropTarget(list, event.clientY);
    clearNavDropMarkers(list);
    draggingId = null;

    if (!sourceId || !target || !onReorder) {
      return;
    }

    const targetId = target.item.dataset.itemId as ID | undefined;
    if (!targetId || sourceId === targetId) {
      return;
    }

    const position = resolveNavDropPosition(target.row, event.clientY);
    if (position === "inside") {
      onExpandItem?.(targetId);
    }
    onReorder(sourceId, targetId, position);
  };

  const onDragEnd = () => {
    draggingId = null;
    clearNavDropMarkers(list);
  };

  list.addEventListener("dragstart", onDragStart);
  list.addEventListener("dragover", onDragOver);
  list.addEventListener("drop", onDrop);
  list.addEventListener("dragend", onDragEnd);

  return () => {
    list.removeEventListener("dragstart", onDragStart);
    list.removeEventListener("dragover", onDragOver);
    list.removeEventListener("drop", onDrop);
    list.removeEventListener("dragend", onDragEnd);
    clearNavDropMarkers(list);
  };
}

function sortItems(items: readonly NavigationItem[]): NavigationItem[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function itemMatchesQuery(item: NavigationItem, query: string): boolean {
  const haystack = `${item.label} ${item.route ?? ""} ${item.url ?? ""}`.toLowerCase();
  return haystack.includes(query);
}

function filterItems(
  items: readonly NavigationItem[],
  query: string,
): NavigationItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return sortItems(items);
  }

  const out: NavigationItem[] = [];
  for (const item of sortItems(items)) {
    const childMatches = item.children?.length
      ? filterItems(item.children, normalized)
      : [];
    if (itemMatchesQuery(item, normalized) || childMatches.length > 0) {
      out.push({
        ...item,
        children: childMatches.length > 0 ? childMatches : item.children,
      });
    }
  }
  return out;
}

export interface NavigationListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onNavigationSelect?: (navigationId: ID) => void;
  readonly onReorder?: (
    sourceId: ID,
    targetId: ID,
    position: NavInsertPosition,
  ) => void;
}

export interface NavigationListMountResult {
  readonly root: HTMLElement;
  update(navigations?: readonly Navigation[]): void;
  destroy(): void;
}

export namespace NavigationListController {
  export function mount(options: NavigationListMountOptions): NavigationListMountResult {
    const target = resolveMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureStyles(doc);

    const root = doc.createElement("div");
    root.className = NAV_LIST_ROOT_CLASS;

    const menusSection = doc.createElement("section");
    menusSection.className = "wm-nav-section wm-nav-section-menus";

    const menusHeader = doc.createElement("div");
    menusHeader.className = "wm-nav-section-header";
    menusHeader.innerHTML = `<h3 class="wm-nav-section-title">Menüler</h3>`;

    const menusScroll = doc.createElement("div");
    menusScroll.className = "wm-nav-scroll-menus";
    const menusList = doc.createElement("ul");
    menusList.className = NAV_TREE_CLASS;
    menusScroll.appendChild(menusList);

    menusSection.append(menusHeader, menusScroll);

    const itemsSection = doc.createElement("section");
    itemsSection.className = "wm-nav-section wm-nav-section-items";

    const itemsHeader = doc.createElement("div");
    itemsHeader.className = "wm-nav-section-header";
    itemsHeader.innerHTML = `<h3 class="wm-nav-section-title">Öğeler</h3>`;

    const searchWrap = doc.createElement("div");
    searchWrap.className = "wm-nav-search-wrap";
    const searchInput = doc.createElement("input");
    searchInput.type = "search";
    searchInput.className = "wm-nav-search";
    searchInput.placeholder = "Öğe ara…";
    searchWrap.appendChild(searchInput);

    const itemsScroll = doc.createElement("div");
    itemsScroll.className = "wm-nav-scroll-items";
    const itemsList = doc.createElement("ul");
    itemsList.className = NAV_TREE_CLASS;
    itemsScroll.appendChild(itemsList);

    itemsSection.append(itemsHeader, searchWrap, itemsScroll);

    root.append(menusSection, itemsSection);
    target.appendChild(root);

    let selectedNavId: ID | undefined;
    let selectedItemId: ID | undefined;
    const expandedItems = new Set<ID>();
    let itemQuery = "";

    const renderMenuRow = (nav: Navigation): HTMLLIElement => {
      const item = doc.createElement("li");
      item.className = NAV_TREE_NODE_CLASS;

      const row = createTreeRow(doc);
      row.classList.add("is-menu-row");
      if (nav.id === selectedNavId) {
        row.classList.add(NAV_TREE_ACTIVE_CLASS);
      }

      const icon = doc.createElement("span");
      icon.className = "wm-nav-tree-icon is-menu";
      icon.innerHTML = ICON_MENU;

      const label = doc.createElement("button");
      label.type = "button";
      label.className = "wm-nav-tree-label";
      label.addEventListener("click", () => {
        selectedNavId = nav.id;
        selectedItemId = undefined;
        options.onNavigationSelect?.(nav.id);
        render();
      });

      const name = doc.createElement("span");
      name.className = "wm-nav-tree-name";
      name.textContent = nav.name;

      const badge = doc.createElement("span");
      badge.className = "wm-nav-tree-badge";
      badge.textContent = nav.type;

      label.append(name, badge);

      const actions = doc.createElement("span");
      actions.className = "wm-nav-tree-actions";
      actions.appendChild(
        createCanvasActionButton(doc, "Menüyü canvas'a ekle", () => {
          options.editor.insertNavigationToPage(nav.id);
        }),
      );

      row.append(
        createLeadingSlot(doc, createChevronSpacer(doc)),
        icon,
        label,
        actions,
      );
      item.appendChild(row);
      return item;
    };

    const renderItemNode = (
      item: NavigationItem,
      nested = false,
    ): HTMLLIElement => {
      const hasChildren = Boolean(item.children?.length);
      const node = doc.createElement("li");
      node.className = NAV_TREE_NODE_CLASS;
      node.dataset.itemId = item.id;

      const isOpen = expandedItems.has(item.id) || Boolean(itemQuery);
      if (hasChildren && isOpen) {
        node.classList.add("is-open");
      }

      const row = createTreeRow(doc);
      if (item.id === selectedItemId) {
        row.classList.add(NAV_TREE_ACTIVE_CLASS);
      }

      const leading = doc.createElement("span");
      leading.className = "wm-nav-tree-leading";

      const dragHandle = createDragHandle(doc, item.id);
      leading.appendChild(dragHandle);

      if (hasChildren) {
        const chevron = doc.createElement("button");
        chevron.type = "button";
        chevron.className = "wm-nav-tree-chevron";
        chevron.innerHTML = ICON_CHEVRON;
        chevron.addEventListener("click", (event) => {
          event.stopPropagation();
          if (expandedItems.has(item.id)) {
            expandedItems.delete(item.id);
          } else {
            expandedItems.add(item.id);
          }
          renderItems();
        });
        leading.appendChild(chevron);
      } else {
        leading.appendChild(createChevronSpacer(doc));
      }

      const icon = doc.createElement("span");
      icon.className = "wm-nav-tree-icon";
      icon.innerHTML = ICON_LINK;

      const label = doc.createElement("button");
      label.type = "button";
      label.className = "wm-nav-tree-label";
      label.addEventListener("click", () => {
        selectedItemId = item.id;
        if (selectedNavId) {
          options.editor.setInspectorContext({
            type: "navItem",
            id: item.id,
            parentId: selectedNavId,
          });
        }
        renderItems();
      });

      const name = doc.createElement("span");
      name.className = "wm-nav-tree-name";
      name.textContent = item.label;

      const meta = doc.createElement("span");
      meta.className = "wm-nav-tree-meta";
      meta.textContent = item.route ?? item.url ?? "";

      label.append(name);
      if (meta.textContent) {
        label.appendChild(meta);
      }

      const actions = doc.createElement("span");
      actions.className = "wm-nav-tree-actions";
      actions.appendChild(
        createCanvasActionButton(doc, "Linki canvas'a ekle", () => {
          if (selectedNavId) {
            options.editor.insertNavigationItemToPage(selectedNavId, item.id);
          }
        }),
      );

      row.append(leading, icon, label, actions);
      node.appendChild(row);

      if (hasChildren) {
        const children = doc.createElement("ul");
        children.className = "wm-nav-tree-children";
        for (const child of sortItems(item.children ?? [])) {
          children.appendChild(renderItemNode(child, true));
        }
        node.appendChild(children);
      }

      return node;
    };

    const renderMenus = (navigations: readonly Navigation[]) => {
      menusList.replaceChildren();
      if (navigations.length === 0) {
        const empty = doc.createElement("li");
        empty.className = "wm-nav-empty";
        empty.textContent = "Menü yok";
        menusList.appendChild(empty);
        return;
      }

      for (const nav of navigations) {
        menusList.appendChild(renderMenuRow(nav));
      }
    };

    const renderItems = () => {
      itemsList.replaceChildren();
      const nav = options.editor
        .getProject()
        .navigations?.find((entry) => entry.id === selectedNavId);

      if (!nav) {
        const empty = doc.createElement("li");
        empty.className = "wm-nav-empty";
        empty.textContent = "Önce bir menü seçin";
        itemsList.appendChild(empty);
        return;
      }

      const items = filterItems(nav.items, itemQuery);
      if (items.length === 0) {
        const empty = doc.createElement("li");
        empty.className = "wm-nav-empty";
        empty.textContent = itemQuery ? "Sonuç yok" : "Öğe yok";
        itemsList.appendChild(empty);
        return;
      }

      for (const item of items) {
        itemsList.appendChild(renderItemNode(item));
      }
    };

    const render = () => {
      const navigations = options.editor.getProject().navigations ?? [];
      if (!selectedNavId && navigations.length > 0) {
        selectedNavId = navigations[0]?.id;
      }
      renderMenus(navigations);
      renderItems();
    };

    const detachDragDrop = attachNavTreeDragDrop(
      itemsList,
      options.onReorder,
      (itemId) => {
        expandedItems.add(itemId);
      },
    );

    searchInput.addEventListener("input", () => {
      itemQuery = searchInput.value;
      renderItems();
    });

    render();

    return {
      root,
      update() {
        render();
      },
      destroy() {
        detachDragDrop();
        root.remove();
      },
    };
  }
}
