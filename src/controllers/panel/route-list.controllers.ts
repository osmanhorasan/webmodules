/**
 * @fileoverview Route listesi — modern ağaç görünümü
 * @module panel/route-list
 */
import type { ID } from "../../modules/common/index";
import type { Route } from "../../modules/route/index";
import type { RouteInsertPosition } from "../route/route-tree.helpers";
import type Editor from "../editor/editor.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";

export const ROUTE_LIST_ROOT_CLASS = "wm-route-list-root" as const;
export const ROUTE_LIST_STYLES_ID = "wm-route-list-styles" as const;
export const ROUTE_TREE_CLASS = "wm-route-tree" as const;
export const ROUTE_TREE_NODE_CLASS = "wm-route-tree-node" as const;
export const ROUTE_TREE_ACTIVE_CLASS = "wm-route-is-active" as const;

const ICON_CHEVRON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_ROUTE = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="4" r="1.35" fill="currentColor"/><circle cx="12" cy="8" r="1.35" fill="currentColor"/><circle cx="6" cy="12" r="1.35" fill="currentColor"/><path d="M5.2 4.9l6.1 2.4M6.9 11.1l4.3-2.1" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_GRIP = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5.5" cy="5" r="1" fill="currentColor"/><circle cx="10.5" cy="5" r="1" fill="currentColor"/><circle cx="5.5" cy="8" r="1" fill="currentColor"/><circle cx="10.5" cy="8" r="1" fill="currentColor"/><circle cx="5.5" cy="11" r="1" fill="currentColor"/><circle cx="10.5" cy="11" r="1" fill="currentColor"/></svg>`;
const ICON_CANVAS = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="3" width="11" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 6v4M6 8h4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;

const ROUTE_DRAG_MIME = "application/x-wm-route-tree" as const;

const ROUTE_LIST_CSS = `
.${ROUTE_LIST_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
  color: var(--wm-color-text);
}
.wm-route-search-wrap {
  padding: var(--wm-gap-sm, 10px) var(--wm-gap-sm, 10px) var(--wm-gap-sm, 8px);
  flex-shrink: 0;
  border-bottom: 1px solid var(--wm-color-border);
}
.wm-route-search {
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
.wm-route-search:focus {
  outline: none;
  border-color: var(--wm-color-primary);
}
.wm-route-scroll {
  flex: 1 1 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--wm-gap-xs, 4px) var(--wm-gap-sm, 10px);
}
.${ROUTE_TREE_CLASS} {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.wm-route-tree-leading {
  display: inline-flex;
  align-items: center;
  gap: var(--wm-gap-xs, 4px);
  width: 1.875rem;
  flex-shrink: 0;
}
.wm-route-tree-row {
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
.wm-route-tree-row:hover {
  background: color-mix(in srgb, var(--wm-color-surface) 88%, var(--wm-color-primary) 12%);
}
.wm-route-tree-row.${ROUTE_TREE_ACTIVE_CLASS} {
  background: color-mix(in srgb, var(--wm-color-primary) 14%, var(--wm-color-bg));
  color: var(--wm-color-primary);
}
.wm-route-tree-row.${ROUTE_TREE_ACTIVE_CLASS}::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0.1875rem;
  bottom: 0.1875rem;
  width: 2px;
  border-radius: 1px;
  background: var(--wm-color-primary);
}
.wm-route-tree-chevron,
.wm-route-tree-chevron-spacer {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}
.wm-route-tree-chevron {
  padding: 0;
  border: none;
  border-radius: var(--wm-radius-sm, 4px);
  background: transparent;
  color: var(--wm-color-text-muted);
  cursor: pointer;
  transition: transform var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.wm-route-tree-chevron:hover {
  color: var(--wm-color-text);
}
.wm-route-tree-chevron svg {
  width: 0.75rem;
  height: 0.75rem;
}
.wm-route-tree-node.is-open > .wm-route-tree-row .wm-route-tree-chevron {
  transform: rotate(90deg);
}
.wm-route-tree-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  color: var(--wm-color-text-muted);
}
.wm-route-tree-row.${ROUTE_TREE_ACTIVE_CLASS} .wm-route-tree-icon {
  color: var(--wm-color-primary);
}
.wm-route-tree-icon svg {
  width: 0.875rem;
  height: 0.875rem;
}
.wm-route-tree-label {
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
.wm-route-tree-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: var(--wm-font-weight-medium, 500);
}
.wm-route-tree-meta {
  flex-shrink: 0;
  font-size: var(--wm-font-size-sm, 11px);
  color: var(--wm-color-text-muted);
  opacity: 0.9;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wm-route-tree-row.${ROUTE_TREE_ACTIVE_CLASS} .wm-route-tree-meta {
  color: color-mix(in srgb, var(--wm-color-primary) 65%, var(--wm-color-text-muted));
}
.wm-route-tree-drag-handle {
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
.wm-route-tree-row:hover .wm-route-tree-drag-handle,
.wm-route-tree-row.${ROUTE_TREE_ACTIVE_CLASS} .wm-route-tree-drag-handle {
  opacity: 0.85;
}
.wm-route-tree-drag-handle svg {
  width: 0.75rem;
  height: 0.75rem;
}
.wm-route-tree-row.is-dragging {
  opacity: 0.45;
}
.wm-route-tree-row.is-drop-before {
  box-shadow: inset 0 2px 0 var(--wm-color-primary);
}
.wm-route-tree-row.is-drop-after {
  box-shadow: inset 0 -2px 0 var(--wm-color-primary);
}
.${ROUTE_TREE_NODE_CLASS}.is-drop-inside > .wm-route-tree-row {
  background: color-mix(in srgb, var(--wm-color-primary) 10%, var(--wm-color-bg));
  outline: 1px dashed color-mix(in srgb, var(--wm-color-primary) 55%, transparent);
  outline-offset: -1px;
}
.wm-route-tree-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity var(--wm-motion-fast, 120ms ease);
}
.wm-route-tree-row:hover .wm-route-tree-actions,
.wm-route-tree-row.${ROUTE_TREE_ACTIVE_CLASS} .wm-route-tree-actions {
  opacity: 1;
}
.wm-route-tree-action-btn {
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
.wm-route-tree-action-btn:hover {
  background: color-mix(in srgb, var(--wm-color-surface) 80%, var(--wm-color-primary) 20%);
  color: var(--wm-color-primary);
}
.wm-route-tree-action-btn svg {
  width: 0.8125rem;
  height: 0.8125rem;
}
.wm-route-tree-children {
  display: none;
  list-style: none;
  margin: 0;
  padding: 0 0 0 0.6875rem;
  position: relative;
}
.wm-route-tree-node.is-open > .wm-route-tree-children {
  display: block;
}
.wm-route-tree-children::before {
  content: "";
  position: absolute;
  left: 0.6875rem;
  top: 0;
  bottom: 0.375rem;
  width: 1px;
  background: var(--wm-color-border);
  opacity: 0.9;
}
.wm-route-tree-children > .${ROUTE_TREE_NODE_CLASS} {
  position: relative;
}
.wm-route-tree-children > .${ROUTE_TREE_NODE_CLASS}::before {
  content: "";
  position: absolute;
  left: 0.6875rem;
  top: 0.8125rem;
  width: 0.5rem;
  height: 1px;
  background: var(--wm-color-border);
}
.wm-route-tree-children .wm-route-tree-row {
  padding-left: var(--wm-gap-md, 14px);
}
.wm-route-empty {
  padding: var(--wm-gap-md, 14px) var(--wm-gap-md, 16px);
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text-muted);
  text-align: center;
}
`;

function ensureStyles(doc: Document): void {
  let style = doc.getElementById(ROUTE_LIST_STYLES_ID) as HTMLStyleElement | null;
  if (!style) {
    style = doc.createElement("style");
    style.id = ROUTE_LIST_STYLES_ID;
    doc.head.appendChild(style);
  }
  style.textContent = ROUTE_LIST_CSS;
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

function routeSubtitle(route: Route): string {
  const target = route.page ?? route.redirect ?? route.component ?? "—";
  return `${route.name} → ${target}`;
}

function routeMatchesQuery(route: Route, query: string): boolean {
  const haystack = `${route.path} ${route.name} ${route.page ?? ""} ${route.redirect ?? ""}`.toLowerCase();
  return haystack.includes(query);
}

function filterRoutes(routes: readonly Route[], query: string): Route[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...routes];
  }

  const out: Route[] = [];
  for (const route of routes) {
    const childMatches = route.children?.length
      ? filterRoutes(route.children, normalized)
      : [];
    if (routeMatchesQuery(route, normalized) || childMatches.length > 0) {
      out.push({
        ...route,
        children: childMatches.length > 0 ? childMatches : route.children,
      });
    }
  }
  return out;
}

function createTreeRow(doc: Document): HTMLDivElement {
  const row = doc.createElement("div");
  row.className = "wm-route-tree-row";
  return row;
}

function createChevronSpacer(doc: Document): HTMLSpanElement {
  const spacer = doc.createElement("span");
  spacer.className = "wm-route-tree-chevron-spacer";
  spacer.setAttribute("aria-hidden", "true");
  return spacer;
}

function createDragHandle(doc: Document, routeId: ID): HTMLSpanElement {
  const handle = doc.createElement("span");
  handle.className = "wm-route-tree-drag-handle";
  handle.title = "Sürükleyerek sırala";
  handle.draggable = true;
  handle.dataset.dragId = routeId;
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
  button.className = "wm-route-tree-action-btn";
  button.title = title;
  button.innerHTML = ICON_CANVAS;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function resolveRouteDropPosition(
  row: HTMLElement,
  clientY: number,
): RouteInsertPosition {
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

function findRouteDropTarget(
  list: HTMLUListElement,
  clientY: number,
): { item: HTMLLIElement; row: HTMLDivElement } | null {
  const rows = list.querySelectorAll<HTMLDivElement>(".wm-route-tree-row");

  for (const row of rows) {
    const item = row.closest(`.${ROUTE_TREE_NODE_CLASS}`);
    if (!(item instanceof HTMLLIElement) || !item.dataset.routeId) {
      continue;
    }

    const rect = row.getBoundingClientRect();
    if (clientY >= rect.top && clientY <= rect.bottom) {
      return { item, row };
    }
  }

  return null;
}

function clearRouteDropMarkers(list: HTMLUListElement): void {
  for (const row of list.querySelectorAll(".wm-route-tree-row")) {
    row.classList.remove("is-dragging", "is-drop-before", "is-drop-after");
  }

  for (const node of list.querySelectorAll(`.${ROUTE_TREE_NODE_CLASS}`)) {
    node.classList.remove("is-drop-inside");
  }
}

function attachRouteTreeDragDrop(
  list: HTMLUListElement,
  onReorder?: (sourceId: ID, targetId: ID, position: RouteInsertPosition) => void,
  onExpandRoute?: (routeId: ID) => void,
): () => void {
  let draggingId: ID | null = null;

  const readPayload = (event: DragEvent): ID | null => {
    const raw = event.dataTransfer?.getData(ROUTE_DRAG_MIME);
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
      ".wm-route-tree-drag-handle[data-drag-id]",
    );
    if (!(handle instanceof HTMLElement)) {
      return;
    }

    const id = handle.dataset.dragId as ID | undefined;
    if (!id) {
      return;
    }

    draggingId = id;
    event.dataTransfer?.setData(ROUTE_DRAG_MIME, JSON.stringify({ id }));
    event.dataTransfer!.effectAllowed = "move";

    const row = handle.closest(".wm-route-tree-row");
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
    clearRouteDropMarkers(list);

    const target = findRouteDropTarget(list, event.clientY);
    if (!target) {
      return;
    }

    const targetId = target.item.dataset.routeId as ID | undefined;
    if (!targetId || targetId === draggingId) {
      return;
    }

    const position = resolveRouteDropPosition(target.row, event.clientY);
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
    const target = findRouteDropTarget(list, event.clientY);
    clearRouteDropMarkers(list);
    draggingId = null;

    if (!sourceId || !target || !onReorder) {
      return;
    }

    const targetId = target.item.dataset.routeId as ID | undefined;
    if (!targetId || sourceId === targetId) {
      return;
    }

    const position = resolveRouteDropPosition(target.row, event.clientY);
    if (position === "inside") {
      onExpandRoute?.(targetId);
    }
    onReorder(sourceId, targetId, position);
  };

  const onDragEnd = () => {
    draggingId = null;
    clearRouteDropMarkers(list);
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
    clearRouteDropMarkers(list);
  };
}

export interface RouteListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (routeId: ID) => void;
  readonly onReorder?: (
    sourceId: ID,
    targetId: ID,
    position: RouteInsertPosition,
  ) => void;
}

export interface RouteListMountResult {
  readonly root: HTMLElement;
  update(routes?: readonly Route[], activeId?: ID): void;
  destroy(): void;
}

export namespace RouteListController {
  export function mount(options: RouteListMountOptions): RouteListMountResult {
    const target = resolveMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureStyles(doc);

    const root = doc.createElement("div");
    root.className = ROUTE_LIST_ROOT_CLASS;

    const searchWrap = doc.createElement("div");
    searchWrap.className = "wm-route-search-wrap";
    const searchInput = doc.createElement("input");
    searchInput.type = "search";
    searchInput.className = "wm-route-search";
    searchInput.placeholder = "Route ara…";
    searchWrap.appendChild(searchInput);

    const scroll = doc.createElement("div");
    scroll.className = "wm-route-scroll";
    const treeList = doc.createElement("ul");
    treeList.className = ROUTE_TREE_CLASS;
    scroll.appendChild(treeList);

    root.append(searchWrap, scroll);
    target.appendChild(root);

    let activeId: ID | undefined;
    let query = "";
    const expandedRoutes = new Set<ID>();

    const renderRouteNode = (route: Route): HTMLLIElement => {
      const hasChildren = Boolean(route.children?.length);
      const node = doc.createElement("li");
      node.className = ROUTE_TREE_NODE_CLASS;
      node.dataset.routeId = route.id;

      const isOpen = expandedRoutes.has(route.id) || Boolean(query);
      if (hasChildren && isOpen) {
        node.classList.add("is-open");
      }

      const row = createTreeRow(doc);
      if (route.id === activeId) {
        row.classList.add(ROUTE_TREE_ACTIVE_CLASS);
      }

      const leading = doc.createElement("span");
      leading.className = "wm-route-tree-leading";
      leading.appendChild(createDragHandle(doc, route.id));

      if (hasChildren) {
        const chevron = doc.createElement("button");
        chevron.type = "button";
        chevron.className = "wm-route-tree-chevron";
        chevron.innerHTML = ICON_CHEVRON;
        chevron.addEventListener("click", (event) => {
          event.stopPropagation();
          if (expandedRoutes.has(route.id)) {
            expandedRoutes.delete(route.id);
          } else {
            expandedRoutes.add(route.id);
          }
          render();
        });
        leading.appendChild(chevron);
      } else {
        leading.appendChild(createChevronSpacer(doc));
      }

      const icon = doc.createElement("span");
      icon.className = "wm-route-tree-icon";
      icon.innerHTML = ICON_ROUTE;

      const label = doc.createElement("button");
      label.type = "button";
      label.className = "wm-route-tree-label";
      label.addEventListener("click", () => {
        activeId = route.id;
        options.onSelect?.(route.id);
        options.editor.setInspectorContext({ type: "route", id: route.id });
        render();
      });

      const name = doc.createElement("span");
      name.className = "wm-route-tree-name";
      name.textContent = route.path;

      const meta = doc.createElement("span");
      meta.className = "wm-route-tree-meta";
      meta.textContent = routeSubtitle(route);

      label.append(name, meta);

      const actions = doc.createElement("span");
      actions.className = "wm-route-tree-actions";
      actions.appendChild(
        createCanvasActionButton(doc, "Linki canvas'a ekle", () => {
          options.editor.insertRouteLinkToPage(route.id);
        }),
      );

      row.append(leading, icon, label, actions);
      node.appendChild(row);

      if (hasChildren) {
        const children = doc.createElement("ul");
        children.className = "wm-route-tree-children";
        for (const child of route.children ?? []) {
          children.appendChild(renderRouteNode(child));
        }
        node.appendChild(children);
      }

      return node;
    };

    const render = (routes?: readonly Route[]) => {
      treeList.replaceChildren();
      const source = routes ?? options.editor.getProject().routes ?? [];
      const filtered = filterRoutes(source, query);

      if (filtered.length === 0) {
        const empty = doc.createElement("li");
        empty.className = "wm-route-empty";
        empty.textContent = query ? "Sonuç yok" : "Route yok";
        treeList.appendChild(empty);
        return;
      }

      for (const route of filtered) {
        treeList.appendChild(renderRouteNode(route));
      }
    };

    const detachDragDrop = attachRouteTreeDragDrop(
      treeList,
      options.onReorder,
      (routeId) => {
        expandedRoutes.add(routeId);
      },
    );

    searchInput.addEventListener("input", () => {
      query = searchInput.value;
      render();
    });

    render();

    return {
      root,
      update(routes?, nextActiveId?) {
        if (nextActiveId !== undefined) {
          activeId = nextActiveId;
        }
        render(routes);
      },
      destroy() {
        detachDragDrop();
        root.remove();
      },
    };
  }
}

export { syncRouteWithPage } from "../editor/page-sync.helpers";
