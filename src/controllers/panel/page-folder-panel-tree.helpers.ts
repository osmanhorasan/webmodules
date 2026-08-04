/**
 * @fileoverview Sayfa klasör ağacını Rotalar / Navigation panellerine yansıtma
 * @module panel/page-folder-panel-tree
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";
import {
  collectOrphanPageIds,
  isPageFolderId,
} from "../page/page-tree.helpers";
import type { PanelTreeNode } from "./panel-tree.controllers";

export const PAGE_FOLDER_PANEL_ID_PREFIX = "page-folder:" as const;

export const PAGE_FOLDER_ICON_HTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.25A1.25 1.25 0 0 1 3.25 3h2.7l1.2 1.35H12.75A1.25 1.25 0 0 1 14 5.6v6.15A1.25 1.25 0 0 1 12.75 13H3.25A1.25 1.25 0 0 1 2 11.75V4.25z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>`;

export interface PageFolderTreeInput {
  readonly pages: readonly Page[];
  readonly folders: readonly PageFolder[];
  readonly treeOrder: readonly ID[];
}

export function pageFolderPanelId(folderId: ID): string {
  return `${PAGE_FOLDER_PANEL_ID_PREFIX}${folderId}`;
}

export function isPageFolderPanelId(id: string): boolean {
  return id.startsWith(PAGE_FOLDER_PANEL_ID_PREFIX);
}

function buildFolderNode(
  folder: PageFolder,
  pages: readonly Page[],
  folders: readonly PageFolder[],
  mapPage: (page: Page) => PanelTreeNode | undefined,
): PanelTreeNode {
  const children: PanelTreeNode[] = [];
  for (const childId of folder.childOrder) {
    if (isPageFolderId(childId, folders)) {
      const child = folders.find((entry) => entry.id === childId);
      if (child) {
        children.push(buildFolderNode(child, pages, folders, mapPage));
      }
      continue;
    }
    const page = pages.find((entry) => entry.id === childId);
    if (!page) continue;
    const leaf = mapPage(page);
    if (leaf) children.push(leaf);
  }

  return {
    id: pageFolderPanelId(folder.id),
    label: folder.name,
    iconHtml: PAGE_FOLDER_ICON_HTML,
    expandable: true,
    acceptDropInside: false,
    defaultExpanded: !folder.collapsed,
    data: { kind: "folder", folderId: folder.id },
    children,
  };
}

/**
 * Sayfalar paneliyle aynı klasör yuvalaması.
 * `mapPage` undefined dönerse o sayfa atlanır (bağlı route/nav yok).
 */
export function buildNodesFromPageFolders(
  tree: PageFolderTreeInput,
  mapPage: (page: Page) => PanelTreeNode | undefined,
  trailingNodes: readonly PanelTreeNode[] = [],
): PanelTreeNode[] {
  const { pages, folders, treeOrder } = tree;
  const orphans = collectOrphanPageIds(pages, treeOrder, folders);
  const order = [...treeOrder, ...orphans].filter(
    (id, index, all) => all.indexOf(id) === index,
  );

  const nodes: PanelTreeNode[] = [];
  for (const id of order) {
    if (isPageFolderId(id, folders)) {
      const folder = folders.find((entry) => entry.id === id);
      if (folder) {
        nodes.push(buildFolderNode(folder, pages, folders, mapPage));
      }
      continue;
    }
    const page = pages.find((entry) => entry.id === id);
    if (!page) continue;
    const leaf = mapPage(page);
    if (leaf) nodes.push(leaf);
  }

  return [...nodes, ...trailingNodes];
}
