/**
 * @fileoverview Editör sayfa listesi — VS Code tarzı ağaç görünümü
 * @module panel/page-list
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";
import type { PageTreeInsertPosition } from "../page/page-tree.helpers";
import {
  collectOrphanPageIds,
  isPageFolderId,
} from "../page/page-tree.helpers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";

export const PAGE_LIST_ROOT_CLASS = "wm-page-list-root" as const;
export const PAGE_LIST_CLASS = "wm-page-tree" as const;
export const PAGE_LIST_ITEM_CLASS = "wm-page-tree-node" as const;
export const PAGE_LIST_ITEM_ACTIVE_CLASS = "is-active" as const;
export const PAGE_LIST_FOLDER_CLASS = "wm-page-tree-folder" as const;
export const PAGE_LIST_STYLES_ID = "wm-page-list-styles" as const;

const ICON_EDIT = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2l3 3-8 8H3v-3l8-8z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_DELETE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M6 7v5M10 7v5M4 4l.5 9a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L12 4" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_ADD = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const ICON_CHEVRON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_FOLDER = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.75 3.5A1.25 1.25 0 0 1 3 2.25h3.1L7.4 4H13a1.25 1.25 0 0 1 1.25 1.25v7.5A1.25 1.25 0 0 1 13 14H3a1.25 1.25 0 0 1-1.25-1.25V3.5z" fill="currentColor" opacity="0.92"/></svg>`;
const ICON_SUBFOLDER = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.75 3.5A1.25 1.25 0 0 1 3 2.25h2.6L6.9 4H11a1.25 1.25 0 0 1 1.25 1.25V7H3A1.25 1.25 0 0 0 1.75 8.25V3.5z" fill="currentColor" opacity="0.85"/><path d="M2.5 8.25A1.25 1.25 0 0 1 3.75 7h8.5A1.25 1.25 0 0 1 13.5 8.25v5.5A1.25 1.25 0 0 1 12.25 15h-8.5A1.25 1.25 0 0 1 2.5 13.75v-5.5z" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>`;
const ICON_PAGE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 1.75h4.6L12.25 5v8.25A1.25 1.25 0 0 1 11 14.5H4.5A1.25 1.25 0 0 1 3.25 13.25V3A1.25 1.25 0 0 1 4.5 1.75z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M9 2v3.25H12.25" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
const ICON_GRIP = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5.5" cy="5" r="1" fill="currentColor"/><circle cx="10.5" cy="5" r="1" fill="currentColor"/><circle cx="5.5" cy="8" r="1" fill="currentColor"/><circle cx="10.5" cy="8" r="1" fill="currentColor"/><circle cx="5.5" cy="11" r="1" fill="currentColor"/><circle cx="10.5" cy="11" r="1" fill="currentColor"/></svg>`;

const PAGE_LIST_CSS = `
.${PAGE_LIST_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
}
.${PAGE_LIST_CLASS} {
  list-style: none;
  margin: 0;
  padding: var(--wm-gap-xs, 4px) 0;
  display: flex;
  flex-direction: column;
}
.wm-page-tree-row {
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
.wm-page-tree-row:hover {
  background: color-mix(in srgb, var(--wm-color-surface) 88%, var(--wm-color-primary) 12%);
}
.wm-page-tree-row.${PAGE_LIST_ITEM_ACTIVE_CLASS} {
  background: color-mix(in srgb, var(--wm-color-primary) 14%, var(--wm-color-bg));
  color: var(--wm-color-primary);
}
.wm-page-tree-row.${PAGE_LIST_ITEM_ACTIVE_CLASS}::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0.1875rem;
  bottom: 0.1875rem;
  width: 2px;
  border-radius: 1px;
  background: var(--wm-color-primary);
}
.wm-page-tree-chevron,
.wm-page-tree-chevron-spacer {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}
.wm-page-tree-chevron {
  padding: 0;
  border: none;
  border-radius: var(--wm-radius-sm, 4px);
  background: transparent;
  color: var(--wm-color-text-muted);
  cursor: pointer;
  transition: transform var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.wm-page-tree-chevron:hover {
  color: var(--wm-color-text);
}
.wm-page-tree-chevron svg {
  width: 0.75rem;
  height: 0.75rem;
}
.${PAGE_LIST_FOLDER_CLASS}.is-open > .wm-page-tree-row .wm-page-tree-chevron {
  transform: rotate(90deg);
}
.wm-page-tree-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}
.wm-page-tree-icon svg {
  width: 0.9375rem;
  height: 0.9375rem;
}
.wm-page-tree-icon.is-folder {
  color: var(--wm-color-warning);
}
.wm-page-tree-icon.is-page {
  color: var(--wm-color-text-muted);
}
.wm-page-tree-row.${PAGE_LIST_ITEM_ACTIVE_CLASS} .wm-page-tree-icon.is-page {
  color: var(--wm-color-primary);
}
.wm-page-tree-label {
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
  color: var(--wm-color-text);
  text-align: left;
  cursor: pointer;
}
.wm-page-tree-row.${PAGE_LIST_ITEM_ACTIVE_CLASS} .wm-page-tree-label {
  color: var(--wm-color-primary);
  font-weight: var(--wm-font-weight-bold, 500);
}
.wm-page-tree-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wm-page-tree-route {
  flex-shrink: 0;
  font-size: var(--wm-font-size-sm, 11px);
  color: var(--wm-color-text-muted);
  opacity: 0.85;
}
.wm-page-tree-row.${PAGE_LIST_ITEM_ACTIVE_CLASS} .wm-page-tree-route {
  color: color-mix(in srgb, var(--wm-color-primary) 65%, var(--wm-color-text-muted));
}
.wm-page-tree-badge {
  flex-shrink: 0;
  font-size: var(--wm-font-size-sm, 10px);
  font-weight: var(--wm-font-weight-bold, 500);
  color: var(--wm-color-text-muted);
  background: color-mix(in srgb, var(--wm-color-surface) 90%, var(--wm-color-border) 10%);
  padding: 1px var(--wm-gap-xs, 4px);
  border-radius: var(--wm-radius-full, 999px);
}
.wm-page-tree-actions {
  display: flex;
  align-items: center;
  gap: var(--wm-gap-xs, 4px);
  flex-shrink: 0;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--wm-motion-fast, 120ms ease);
}
.wm-page-tree-row:hover .wm-page-tree-actions,
.wm-page-tree-row.${PAGE_LIST_ITEM_ACTIVE_CLASS} .wm-page-tree-actions {
  opacity: 1;
  pointer-events: auto;
}
.wm-page-tree-action-btn {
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
.wm-page-tree-action-btn:hover {
  background: color-mix(in srgb, var(--wm-color-bg) 70%, var(--wm-color-primary) 30%);
  color: var(--wm-color-primary);
}
.wm-page-tree-action-btn.is-danger:hover {
  background: color-mix(in srgb, var(--wm-color-error) 12%, transparent);
  color: var(--wm-color-error);
}
.wm-page-tree-action-btn svg {
  width: 0.75rem;
  height: 0.75rem;
}
.wm-page-tree-children {
  display: none;
  list-style: none;
  margin: 0;
  padding: 0 0 0 0.6875rem;
  position: relative;
}
.${PAGE_LIST_FOLDER_CLASS}.is-open > .wm-page-tree-children {
  display: block;
}
.wm-page-tree-children::before {
  content: "";
  position: absolute;
  left: 0.6875rem;
  top: 0;
  bottom: 0.375rem;
  width: 1px;
  background: var(--wm-color-border);
  opacity: 0.9;
}
.wm-page-tree-children > .${PAGE_LIST_ITEM_CLASS} {
  position: relative;
}
.wm-page-tree-children > .${PAGE_LIST_ITEM_CLASS}::before {
  content: "";
  position: absolute;
  left: 0.6875rem;
  top: 0.8125rem;
  width: 0.5rem;
  height: 1px;
  background: var(--wm-color-border);
}
.wm-page-tree-children .wm-page-tree-row {
  padding-left: var(--wm-gap-md, 14px);
}
.wm-page-list-empty {
  padding: var(--wm-gap-lg, 24px) var(--wm-gap-md, 16px);
  font-size: var(--wm-font-size-sm, 13px);
  color: var(--wm-color-text-muted);
  text-align: center;
}
.wm-page-tree-drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 0.875rem;
  height: 1rem;
  flex-shrink: 0;
  margin-right: -2px;
  border: none;
  padding: 0;
  background: transparent;
  color: var(--wm-color-text-muted);
  opacity: 0;
  cursor: grab;
  transition: opacity var(--wm-motion-fast, 120ms ease), color var(--wm-motion-fast, 120ms ease);
}
.wm-page-tree-row:hover .wm-page-tree-drag-handle,
.wm-page-tree-row.is-dragging .wm-page-tree-drag-handle {
  opacity: 0.85;
}
.wm-page-tree-drag-handle:hover {
  color: var(--wm-color-primary);
}
.wm-page-tree-drag-handle:active {
  cursor: grabbing;
}
.wm-page-tree-drag-handle svg {
  width: 0.75rem;
  height: 0.75rem;
}
.wm-page-tree-row.is-dragging {
  opacity: 0.45;
}
.wm-page-tree-row.is-drop-before {
  box-shadow: inset 0 2px 0 var(--wm-color-primary);
}
.wm-page-tree-row.is-drop-after {
  box-shadow: inset 0 -2px 0 var(--wm-color-primary);
}
.${PAGE_LIST_FOLDER_CLASS}.is-drop-inside > .wm-page-tree-row {
  background: color-mix(in srgb, var(--wm-color-primary) 10%, var(--wm-color-bg));
  outline: 1px dashed color-mix(in srgb, var(--wm-color-primary) 55%, transparent);
  outline-offset: -1px;
}
`;

export interface PageListTreeState {
  readonly pages: readonly Page[];
  readonly folders: readonly PageFolder[];
  readonly treeOrder: readonly ID[];
  readonly currentPageId?: ID;
}

export interface PageListCallbacks {
  readonly onSelect: (pageId: ID) => void;
  readonly onEditPage: (pageId: ID) => void;
  readonly onDeletePage: (pageId: ID) => void;
  readonly onAddPageToFolder: (folderId: ID) => void;
  readonly onAddFolderToFolder: (folderId: ID) => void;
  readonly onEditFolder: (folderId: ID) => void;
  readonly onDeleteFolder: (folderId: ID) => void;
  readonly onToggleFolder: (folderId: ID) => void;
  readonly onReorder?: (
    sourceId: ID,
    targetId: ID,
    position: PageTreeInsertPosition,
  ) => void;
}

export interface PageListMountOptions extends PageListCallbacks, PageListTreeState {
  readonly container: HTMLElement;
}

export interface PageListMountResult {
  readonly root: HTMLElement;
  readonly list: HTMLUListElement;
  update(state: PageListTreeState): void;
  destroy(): void;
}

function ensurePageListStyles(doc: Document): void {
  const existing = doc.getElementById(PAGE_LIST_STYLES_ID);
  if (existing) {
    existing.textContent = PAGE_LIST_CSS;
    return;
  }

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

function actionButton(
  doc: Document,
  title: string,
  html: string,
  onClick: () => void,
  danger = false,
): HTMLButtonElement {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = danger
    ? "wm-page-tree-action-btn is-danger"
    : "wm-page-tree-action-btn";
  button.title = title;
  button.setAttribute("aria-label", title);
  button.innerHTML = html;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick();
  });
  return button;
}

function createPageActions(
  doc: Document,
  pageId: ID,
  callbacks: PageListCallbacks,
): HTMLElement {
  const actions = doc.createElement("div");
  actions.className = "wm-page-tree-actions";
  actions.append(
    actionButton(doc, "Düzenle", ICON_EDIT, () => callbacks.onEditPage(pageId)),
    actionButton(doc, "Sil", ICON_DELETE, () => callbacks.onDeletePage(pageId), true),
  );
  return actions;
}

function createFolderActions(
  doc: Document,
  folderId: ID,
  callbacks: PageListCallbacks,
): HTMLElement {
  const actions = doc.createElement("div");
  actions.className = "wm-page-tree-actions";
  actions.append(
    actionButton(doc, "Sayfa ekle", ICON_ADD, () =>
      callbacks.onAddPageToFolder(folderId),
    ),
    actionButton(doc, "Alt klasör ekle", ICON_SUBFOLDER, () =>
      callbacks.onAddFolderToFolder(folderId),
    ),
    actionButton(doc, "Düzenle", ICON_EDIT, () =>
      callbacks.onEditFolder(folderId),
    ),
    actionButton(doc, "Sil", ICON_DELETE, () =>
      callbacks.onDeleteFolder(folderId),
      true,
    ),
  );
  return actions;
}

function createTreeRow(doc: Document): HTMLDivElement {
  const row = doc.createElement("div");
  row.className = "wm-page-tree-row";
  return row;
}

function createChevronSpacer(doc: Document): HTMLSpanElement {
  const spacer = doc.createElement("span");
  spacer.className = "wm-page-tree-chevron-spacer";
  spacer.setAttribute("aria-hidden", "true");
  return spacer;
}

function createPageLabel(
  doc: Document,
  page: Page,
  onSelect: () => void,
): HTMLButtonElement {
  const label = doc.createElement("button");
  label.type = "button";
  label.className = "wm-page-tree-label";
  label.title = `${page.title} (${page.route})`;

  const name = doc.createElement("span");
  name.className = "wm-page-tree-name";
  name.textContent = page.title;

  const route = doc.createElement("span");
  route.className = "wm-page-tree-route";
  route.textContent = page.route;

  label.append(name, route);
  label.addEventListener("click", onSelect);
  return label;
}

function createDragHandle(
  doc: Document,
  id: ID,
  kind: "page" | "folder",
): HTMLSpanElement {
  const handle = doc.createElement("span");
  handle.className = "wm-page-tree-drag-handle";
  handle.title = "Sürükleyerek sırala";
  handle.draggable = true;
  handle.dataset.dragId = id;
  handle.dataset.dragKind = kind;
  handle.innerHTML = ICON_GRIP;
  return handle;
}

function renderPageRow(
  doc: Document,
  page: Page,
  currentPageId: ID | undefined,
  callbacks: PageListCallbacks,
  nested = false,
): HTMLLIElement {
  const item = doc.createElement("li");
  item.className = PAGE_LIST_ITEM_CLASS;
  item.dataset.pageId = page.id;

  const row = createTreeRow(doc);
  if (currentPageId === page.id) {
    row.classList.add(PAGE_LIST_ITEM_ACTIVE_CLASS);
  }

  if (!nested) {
    row.appendChild(createChevronSpacer(doc));
  }

  const icon = doc.createElement("span");
  icon.className = "wm-page-tree-icon is-page";
  icon.innerHTML = ICON_PAGE;

  row.append(
    createDragHandle(doc, page.id, "page"),
    icon,
    createPageLabel(doc, page, () => callbacks.onSelect(page.id)),
    createPageActions(doc, page.id, callbacks),
  );
  item.appendChild(row);
  return item;
}

function folderContainsActivePage(
  folder: PageFolder,
  pageId: ID | undefined,
  folders: readonly PageFolder[],
): boolean {
  if (!pageId) {
    return false;
  }

  for (const childId of folder.childOrder) {
    if (childId === pageId) {
      return true;
    }
    if (isPageFolderId(childId, folders)) {
      const childFolder = folders.find((entry) => entry.id === childId);
      if (childFolder && folderContainsActivePage(childFolder, pageId, folders)) {
        return true;
      }
    }
  }

  return false;
}

function renderFolderBlock(
  doc: Document,
  folder: PageFolder,
  pages: readonly Page[],
  folders: readonly PageFolder[],
  currentPageId: ID | undefined,
  callbacks: PageListCallbacks,
): HTMLLIElement {
  const item = doc.createElement("li");
  item.className = `${PAGE_LIST_FOLDER_CLASS} ${PAGE_LIST_ITEM_CLASS}`;
  item.dataset.folderId = folder.id;
  item.classList.toggle("is-open", !folder.collapsed);

  const row = createTreeRow(doc);
  if (folderContainsActivePage(folder, currentPageId, folders)) {
    row.classList.add("has-active-child");
  }

  const chevron = doc.createElement("button");
  chevron.type = "button";
  chevron.className = "wm-page-tree-chevron";
  chevron.title = folder.collapsed ? "Genişlet" : "Daralt";
  chevron.setAttribute("aria-expanded", String(!folder.collapsed));
  chevron.innerHTML = ICON_CHEVRON;
  chevron.addEventListener("click", (event) => {
    event.stopPropagation();
    callbacks.onToggleFolder(folder.id);
  });

  const icon = doc.createElement("span");
  icon.className = "wm-page-tree-icon is-folder";
  icon.innerHTML = ICON_FOLDER;

  const label = doc.createElement("button");
  label.type = "button";
  label.className = "wm-page-tree-label";
  label.addEventListener("click", () => callbacks.onToggleFolder(folder.id));

  const name = doc.createElement("span");
  name.className = "wm-page-tree-name";
  name.textContent = folder.name;

  const badge = doc.createElement("span");
  badge.className = "wm-page-tree-badge";
  badge.textContent = String(folder.childOrder.length);

  label.append(name, badge);
  row.append(
    createDragHandle(doc, folder.id, "folder"),
    chevron,
    icon,
    label,
    createFolderActions(doc, folder.id, callbacks),
  );

  const children = doc.createElement("ul");
  children.className = "wm-page-tree-children";

  for (const childId of folder.childOrder) {
    if (isPageFolderId(childId, folders)) {
      const childFolder = folders.find((entry) => entry.id === childId);
      if (childFolder) {
        children.appendChild(
          renderFolderBlock(
            doc,
            childFolder,
            pages,
            folders,
            currentPageId,
            callbacks,
          ),
        );
      }
      continue;
    }

    const page = pages.find((entry) => entry.id === childId);
    if (!page) {
      continue;
    }
    children.appendChild(
      renderPageRow(doc, page, currentPageId, callbacks, true),
    );
  }

  item.append(row, children);
  return item;
}

function renderTree(
  list: HTMLUListElement,
  state: PageListTreeState,
  callbacks: PageListCallbacks,
): void {
  list.replaceChildren();

  const pages = state.pages;
  const folders = state.folders;
  const orphans = collectOrphanPageIds(pages, state.treeOrder, folders);
  const order = [...state.treeOrder, ...orphans];

  if (order.length === 0) {
    const empty = list.ownerDocument.createElement("li");
    empty.className = "wm-page-list-empty";
    empty.textContent = "Henüz sayfa yok";
    list.appendChild(empty);
    return;
  }

  for (const id of order) {
    if (isPageFolderId(id, folders)) {
      const folder = folders.find((entry) => entry.id === id);
      if (folder) {
        list.appendChild(
          renderFolderBlock(
            list.ownerDocument,
            folder,
            pages,
            folders,
            state.currentPageId,
            callbacks,
          ),
        );
      }
      continue;
    }

    const page = pages.find((entry) => entry.id === id);
    if (page) {
      list.appendChild(
        renderPageRow(
          list.ownerDocument,
          page,
          state.currentPageId,
          callbacks,
        ),
      );
    }
  }
}

const DRAG_MIME = "application/x-wm-page-tree" as const;

interface DragPayload {
  readonly id: ID;
  readonly kind: "page" | "folder";
}

function readDragPayload(event: DragEvent): DragPayload | null {
  const raw = event.dataTransfer?.getData(DRAG_MIME);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as DragPayload;
    if (parsed?.id && (parsed.kind === "page" || parsed.kind === "folder")) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

function resolveDropPosition(
  row: HTMLElement,
  clientY: number,
  isFolder: boolean,
): PageTreeInsertPosition {
  const rect = row.getBoundingClientRect();
  if (!rect.height) {
    return "after";
  }

  const ratio = (clientY - rect.top) / rect.height;
  if (isFolder && ratio > 0.28 && ratio < 0.72) {
    return "inside";
  }

  return ratio < 0.5 ? "before" : "after";
}

function findDropTarget(
  list: HTMLUListElement,
  clientY: number,
): { item: HTMLLIElement; row: HTMLDivElement; kind: "page" | "folder" } | null {
  const rows = list.querySelectorAll<HTMLDivElement>(".wm-page-tree-row");

  for (const row of rows) {
    const item = row.closest(`.${PAGE_LIST_ITEM_CLASS}`);
    if (!(item instanceof HTMLLIElement)) {
      continue;
    }

    const rect = row.getBoundingClientRect();
    if (clientY >= rect.top && clientY <= rect.bottom) {
      const kind = item.classList.contains(PAGE_LIST_FOLDER_CLASS) ? "folder" : "page";
      return { item, row, kind };
    }
  }

  return null;
}

function clearDropMarkers(list: HTMLUListElement): void {
  for (const row of list.querySelectorAll(".wm-page-tree-row")) {
    row.classList.remove("is-dragging", "is-drop-before", "is-drop-after");
  }

  for (const folder of list.querySelectorAll(`.${PAGE_LIST_FOLDER_CLASS}`)) {
    folder.classList.remove("is-drop-inside");
  }
}

function attachPageTreeDragDrop(
  list: HTMLUListElement,
  callbacks: PageListCallbacks,
): () => void {
  let draggingId: ID | null = null;

  const onDragStart = (event: DragEvent) => {
    const handle = (event.target as HTMLElement | null)?.closest(
      ".wm-page-tree-drag-handle[data-drag-id]",
    );
    if (!(handle instanceof HTMLElement)) {
      return;
    }

    const id = handle.dataset.dragId as ID | undefined;
    const kind = handle.dataset.dragKind as DragPayload["kind"] | undefined;
    if (!id || !kind) {
      return;
    }

    draggingId = id;
    event.dataTransfer?.setData(DRAG_MIME, JSON.stringify({ id, kind }));
    event.dataTransfer!.effectAllowed = "move";

    const row = handle.closest(".wm-page-tree-row");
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

    clearDropMarkers(list);

    const target = findDropTarget(list, event.clientY);
    if (!target) {
      return;
    }

    const targetId =
      (target.item.dataset.pageId as ID | undefined) ??
      (target.item.dataset.folderId as ID | undefined);
    if (!targetId || targetId === draggingId) {
      return;
    }

    const position = resolveDropPosition(target.row, event.clientY, target.kind === "folder");
    if (position === "inside" && target.kind === "folder") {
      target.item.classList.add("is-drop-inside");
      return;
    }

    target.row.classList.add(
      position === "before" ? "is-drop-before" : "is-drop-after",
    );
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();

    const payload = readDragPayload(event) ?? (draggingId
      ? { id: draggingId, kind: "page" as const }
      : null);

    const target = findDropTarget(list, event.clientY);
    clearDropMarkers(list);
    draggingId = null;

    if (!payload || !target || !callbacks.onReorder) {
      return;
    }

    const targetId =
      (target.item.dataset.pageId as ID | undefined) ??
      (target.item.dataset.folderId as ID | undefined);
    if (!targetId || payload.id === targetId) {
      return;
    }

    const position = resolveDropPosition(target.row, event.clientY, target.kind === "folder");
    callbacks.onReorder(payload.id, targetId, position);
  };

  const onDragEnd = () => {
    draggingId = null;
    clearDropMarkers(list);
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
    clearDropMarkers(list);
  };
}

export namespace PageListController {
  export function mount(options: PageListMountOptions): PageListMountResult {
    const doc = options.container.ownerDocument;
    ensurePageListStyles(doc);

    const target = resolveMountTarget(options.container);

    let root = target.querySelector(`.${PAGE_LIST_ROOT_CLASS}`) as HTMLElement | null;
    let list = target.querySelector(`.${PAGE_LIST_CLASS}`) as HTMLUListElement | null;

    if (!root) {
      root = doc.createElement("div");
      root.className = PAGE_LIST_ROOT_CLASS;
      list = doc.createElement("ul");
      list.className = PAGE_LIST_CLASS;
      root.appendChild(list);
      target.appendChild(root);
    } else if (list) {
      list.className = PAGE_LIST_CLASS;
    }

    if (!list) {
      list = doc.createElement("ul");
      list.className = PAGE_LIST_CLASS;
      root.appendChild(list);
    }

    const callbacks: PageListCallbacks = {
      onSelect: options.onSelect,
      onEditPage: options.onEditPage,
      onDeletePage: options.onDeletePage,
      onAddPageToFolder: options.onAddPageToFolder,
      onAddFolderToFolder: options.onAddFolderToFolder,
      onEditFolder: options.onEditFolder,
      onDeleteFolder: options.onDeleteFolder,
      onToggleFolder: options.onToggleFolder,
      onReorder: options.onReorder,
    };

    const initialState: PageListTreeState = {
      pages: options.pages,
      folders: options.folders,
      treeOrder: options.treeOrder,
      currentPageId: options.currentPageId,
    };

    renderTree(list, initialState, callbacks);
    const cleanupDragDrop = attachPageTreeDragDrop(list, callbacks);

    return {
      root,
      list,
      update(state) {
        renderTree(list, state, callbacks);
      },
      destroy() {
        cleanupDragDrop();
        root?.remove();
      },
    };
  }
}
