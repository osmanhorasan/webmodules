/**
 * @fileoverview Editör sayfa listesi — ortak PanelTree (Katmanlar ile aynı görünüm)
 * @module panel/page-list
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";
import type { PageTreeInsertPosition } from "../page/page-tree.helpers";
import {
  collectOrphanPageIds,
  isPageFolderId,
} from "../page/page-tree.helpers";
import {
  PanelTreeController,
  type PanelTreeMountResult,
  type PanelTreeNode,
} from "./panel-tree.controllers";

export const PAGE_LIST_ROOT_CLASS = "wm-panel-tree-root" as const;
export const PAGE_LIST_CLASS = "wm-panel-tree-list" as const;
export const PAGE_LIST_ITEM_CLASS = "wm-panel-tree-item" as const;
export const PAGE_LIST_ITEM_ACTIVE_CLASS = "is-selected" as const;
export const PAGE_LIST_FOLDER_CLASS = "wm-page-tree-folder" as const;
export const PAGE_LIST_STYLES_ID = "wm-page-list-styles" as const;

/** İnce stroke — Katmanlar ikon diliyle uyumlu */
const ICON_FOLDER = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.25A1.25 1.25 0 0 1 3.25 3h2.7l1.2 1.35H12.75A1.25 1.25 0 0 1 14 5.6v6.15A1.25 1.25 0 0 1 12.75 13H3.25A1.25 1.25 0 0 1 2 11.75V4.25z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>`;
const ICON_PAGE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.25 2.25h5.1L11.75 4.7v8.05A1 1 0 0 1 10.75 13.75h-6.5a1 1 0 0 1-1-1V3.25a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M9.15 2.35V4.9h2.45" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M5.5 8h5M5.5 10.25h3.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_HOME = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.75 7.25 8 2.75l5.25 4.5V13a.75.75 0 0 1-.75.75H9.25v-3.5H6.75v3.5H3.5A.75.75 0 0 1 2.75 13V7.25z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>`;

function pageIcon(route: string): string {
  const normalized = route.trim() || "/";
  return normalized === "/" ? ICON_HOME : ICON_PAGE;
}

export interface PageListTreeState {
  readonly pages: readonly Page[];
  readonly folders: readonly PageFolder[];
  readonly treeOrder: readonly ID[];
  readonly currentPageId?: ID;
  /** Toolbar ekleme hedefi — klasör satırı seçiliyse */
  readonly selectedFolderId?: ID;
}

export interface PageListCallbacks {
  readonly onSelect: (pageId: ID) => void;
  readonly onSelectFolder: (folderId: ID) => void;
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
  readonly list: HTMLElement;
  update(state: PageListTreeState): void;
  destroy(): void;
}

function pageNode(page: Page): PanelTreeNode {
  const route = page.route ?? "";
  return {
    id: page.id,
    label: page.title,
    title: route ? `${page.title} · ${route}` : page.title,
    iconHtml: pageIcon(route),
    data: { kind: "page", route },
  };
}

function buildFolderNode(
  folder: PageFolder,
  pages: readonly Page[],
  folders: readonly PageFolder[],
): PanelTreeNode {
  const children: PanelTreeNode[] = [];
  for (const childId of folder.childOrder) {
    if (isPageFolderId(childId, folders)) {
      const child = folders.find((entry) => entry.id === childId);
      if (child) children.push(buildFolderNode(child, pages, folders));
      continue;
    }
    const page = pages.find((entry) => entry.id === childId);
    if (page) children.push(pageNode(page));
  }

  return {
    id: folder.id,
    label: folder.name,
    iconHtml: ICON_FOLDER,
    acceptDropInside: true,
    expandable: true,
    defaultExpanded: !folder.collapsed,
    data: { kind: "folder" },
    children,
  };
}

function buildPageTreeNodes(state: PageListTreeState): PanelTreeNode[] {
  const pages = state.pages;
  const folders = state.folders;
  const orphans = collectOrphanPageIds(pages, state.treeOrder, folders);
  const order = [...state.treeOrder, ...orphans].filter(
    (id, index, all) => all.indexOf(id) === index,
  );

  const nodes: PanelTreeNode[] = [];
  for (const id of order) {
    if (isPageFolderId(id, folders)) {
      const folder = folders.find((entry) => entry.id === id);
      if (folder) nodes.push(buildFolderNode(folder, pages, folders));
      continue;
    }
    const page = pages.find((entry) => entry.id === id);
    if (page) nodes.push(pageNode(page));
  }
  return nodes;
}

export namespace PageListController {
  export function mount(options: PageListMountOptions): PageListMountResult {
    const callbacks: PageListCallbacks = {
      onSelect: options.onSelect,
      onSelectFolder: options.onSelectFolder,
      onEditPage: options.onEditPage,
      onDeletePage: options.onDeletePage,
      onAddPageToFolder: options.onAddPageToFolder,
      onAddFolderToFolder: options.onAddFolderToFolder,
      onEditFolder: options.onEditFolder,
      onDeleteFolder: options.onDeleteFolder,
      onToggleFolder: options.onToggleFolder,
      onReorder: options.onReorder,
    };

    let state: PageListTreeState = {
      pages: options.pages,
      folders: options.folders,
      treeOrder: options.treeOrder,
      currentPageId: options.currentPageId,
      selectedFolderId: options.selectedFolderId,
    };

    const resolveSelectedId = (next: PageListTreeState): string | undefined =>
      next.selectedFolderId ?? next.currentPageId;

    const tree: PanelTreeMountResult = PanelTreeController.mount({
      container: options.container,
      nodes: buildPageTreeNodes(state),
      selectedId: resolveSelectedId(state),
      searchPlaceholder: "Sayfa ara…",
      emptyText: "Henüz sayfa yok",
      emptyFilteredText: "Eşleşen sayfa yok",
      expandAllByDefault: true,
      draggable: Boolean(callbacks.onReorder),
      matchQuery: (node, query) => {
        const hay = [node.id, node.label, node.data?.route, node.data?.kind]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(query);
      },
      onSelect: (id, node) => {
        if (node.data?.kind === "folder") {
          callbacks.onSelectFolder(id as ID);
          return;
        }
        if (node.data?.kind === "page") {
          callbacks.onSelect(id as ID);
        }
      },
      onToggle: (id) => {
        callbacks.onToggleFolder(id as ID);
      },
      canReorderPair: () => true,
      onReorder: (sourceId, targetId, position) => {
        callbacks.onReorder?.(
          sourceId as ID,
          targetId as ID,
          position as PageTreeInsertPosition,
        );
      },
    });

    return {
      root: tree.root,
      list: tree.root.querySelector(`.${PAGE_LIST_CLASS}`) as HTMLElement,
      update(next) {
        state = next;
        tree.update({
          nodes: buildPageTreeNodes(state),
          selectedId: resolveSelectedId(state),
        });
      },
      destroy() {
        tree.destroy();
      },
    };
  }
}
