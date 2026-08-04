/**
 * @fileoverview Navigation listesi — Sayfalar klasör ağaçlı öğeler (tek ağaç)
 * @module panel/navigation-list
 */
import type { ID } from "../../modules/common/index";
import type { Navigation, NavigationItem } from "../../modules/navigation/index";
import type Editor from "../editor/editor.controllers";
import { navigationItemIdForPage } from "../editor/page-sync.helpers";
import { resolvePageTree } from "../page/page-tree.helpers";
import {
  PanelTreeController,
  type PanelTreeMountResult,
  type PanelTreeNode,
} from "./panel-tree.controllers";
import {
  buildNodesFromPageFolders,
  isPageFolderPanelId,
} from "./page-folder-panel-tree.helpers";

export const NAV_LIST_ROOT_CLASS = "wm-panel-tree-root" as const;
export const NAV_LIST_STYLES_ID = "wm-nav-list-styles" as const;
export const NAV_TREE_CLASS = "wm-panel-tree-list" as const;
export const NAV_TREE_NODE_CLASS = "wm-panel-tree-node" as const;
export const NAV_TREE_ACTIVE_CLASS = "is-selected" as const;

const ICON_PAGE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.25 2.25h5.1L11.75 4.7v8.05A1 1 0 0 1 10.75 13.75h-6.5a1 1 0 0 1-1-1V3.25a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M9.15 2.35V4.9h2.45" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M5.5 8h5M5.5 10.25h3.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_HOME = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.75 7.25 8 2.75l5.25 4.5V13a.75.75 0 0 1-.75.75H9.25v-3.5H6.75v3.5H3.5A.75.75 0 0 1 2.75 13V7.25z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>`;

function itemIcon(href: string): string {
  return href.trim() === "/" ? ICON_HOME : ICON_PAGE;
}

function sortItems(items: readonly NavigationItem[]): NavigationItem[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function findNavItem(
  items: readonly NavigationItem[],
  id: ID,
): NavigationItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children?.length) {
      const nested = findNavItem(item.children, id);
      if (nested) return nested;
    }
  }
  return undefined;
}

function resolveDefaultNavigation(
  navigations: readonly Navigation[],
): Navigation | undefined {
  return (
    navigations.find((nav) => nav.type === "header") ?? navigations[0]
  );
}

function itemLeafNode(item: NavigationItem): PanelTreeNode {
  const href = item.route ?? item.url ?? "";
  return {
    id: item.id,
    label: item.label,
    title: href ? `${item.label} · ${href}` : item.label,
    iconHtml: itemIcon(href),
    data: {
      kind: "item",
      route: item.route ?? "",
      url: item.url ?? "",
    },
  };
}

function itemToNode(item: NavigationItem): PanelTreeNode {
  const children = item.children?.length
    ? sortItems(item.children).map(itemToNode)
    : undefined;
  return {
    ...itemLeafNode(item),
    acceptDropInside: Boolean(children?.length),
    expandable: Boolean(children?.length),
    children,
  };
}

function buildItemTreeNodes(
  editor: Editor,
  items: readonly NavigationItem[],
): PanelTreeNode[] {
  const tree = resolvePageTree(editor.getProject());
  const sorted = sortItems(items);
  const placed = new Set<string>();

  const fromPages = buildNodesFromPageFolders(tree, (page) => {
    const item = findNavItem(sorted, navigationItemIdForPage(page.id));
    if (!item) return undefined;
    placed.add(item.id);
    return itemLeafNode(item);
  });

  const orphans = sorted
    .filter((item) => !placed.has(item.id))
    .map(itemToNode);

  return [...fromPages, ...orphans];
}

export interface NavigationListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onNavigationSelect?: (navigationId: ID) => void;
  readonly onReorder?: (
    sourceId: ID,
    targetId: ID,
    position: "before" | "after" | "inside",
  ) => void;
}

export interface NavigationListMountResult {
  readonly root: HTMLElement;
  update(navigations?: readonly Navigation[]): void;
  destroy(): void;
}

export namespace NavigationListController {
  export function mount(
    options: NavigationListMountOptions,
  ): NavigationListMountResult {
    let selectedItemId: ID | undefined;
    let navigations: readonly Navigation[] =
      options.editor.getProject().navigations ?? [];

    const resolveNav = (): Navigation | undefined =>
      resolveDefaultNavigation(navigations);

    const activeNavId = (): ID | undefined => resolveNav()?.id;

    const itemsNodes = (): PanelTreeNode[] => {
      const nav = resolveNav();
      return nav ? buildItemTreeNodes(options.editor, nav.items) : [];
    };

    const notifyNav = (): void => {
      const id = activeNavId();
      if (id) options.onNavigationSelect?.(id);
    };

    notifyNav();

    const tree: PanelTreeMountResult = PanelTreeController.mount({
      container: options.container,
      nodes: itemsNodes(),
      selectedId: selectedItemId,
      searchPlaceholder: "Öğe ara…",
      emptyText: "Öğe yok",
      emptyFilteredText: "Sonuç yok",
      expandAllByDefault: true,
      draggable: false,
      matchQuery: (node, query) => {
        const hay = [
          node.id,
          node.label,
          node.data?.route,
          node.data?.url,
          node.data?.kind,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(query);
      },
      onSelect: (id, node) => {
        if (node.data?.kind === "folder" || isPageFolderPanelId(id)) {
          return;
        }
        selectedItemId = id as ID;
        const parentId = activeNavId();
        if (parentId) {
          options.editor.setInspectorContext({
            type: "navItem",
            id: selectedItemId,
            parentId,
          });
        }
      },
    });

    const treeContainsId = (
      nodes: readonly PanelTreeNode[],
      id: string,
    ): boolean =>
      nodes.some(
        (node) =>
          node.id === id ||
          (node.children ? treeContainsId(node.children, id) : false),
      );

    return {
      root: tree.root,
      update(next) {
        navigations = next ?? options.editor.getProject().navigations ?? [];
        notifyNav();
        const nodes = itemsNodes();
        if (selectedItemId && !treeContainsId(nodes, selectedItemId)) {
          selectedItemId = undefined;
        }
        tree.update({
          nodes,
          selectedId: selectedItemId,
        });
      },
      destroy() {
        tree.destroy();
      },
    };
  }
}
