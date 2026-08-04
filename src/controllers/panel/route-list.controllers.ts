/**
 * @fileoverview Route listesi — Sayfalar klasör ağacı + ortak PanelTree
 * @module panel/route-list
 */
import type { ID } from "../../modules/common/index";
import type { Route } from "../../modules/route/index";
import type Editor from "../editor/editor.controllers";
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

export const ROUTE_LIST_ROOT_CLASS = "wm-panel-tree-root" as const;
export const ROUTE_LIST_STYLES_ID = "wm-route-list-styles" as const;
export const ROUTE_TREE_CLASS = "wm-panel-tree-list" as const;
export const ROUTE_TREE_NODE_CLASS = "wm-panel-tree-node" as const;
export const ROUTE_TREE_ACTIVE_CLASS = "is-selected" as const;

const ICON_PAGE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.25 2.25h5.1L11.75 4.7v8.05A1 1 0 0 1 10.75 13.75h-6.5a1 1 0 0 1-1-1V3.25a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M9.15 2.35V4.9h2.45" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="M5.5 8h5M5.5 10.25h3.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_HOME = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.75 7.25 8 2.75l5.25 4.5V13a.75.75 0 0 1-.75.75H9.25v-3.5H6.75v3.5H3.5A.75.75 0 0 1 2.75 13V7.25z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>`;

function routeIcon(path: string): string {
  return path.trim() === "/" ? ICON_HOME : ICON_PAGE;
}

function routeLeafNode(route: Route): PanelTreeNode {
  const label = route.name?.trim() || route.path;
  return {
    id: route.id,
    label,
    title: `${label} · ${route.path}`,
    iconHtml: routeIcon(route.path),
    data: {
      kind: "route",
      name: route.name,
      path: route.path,
      page: route.page ?? "",
      redirect: route.redirect ?? "",
    },
  };
}

function routeToNode(route: Route): PanelTreeNode {
  const children = route.children?.length
    ? route.children.map(routeToNode)
    : undefined;
  return {
    ...routeLeafNode(route),
    acceptDropInside: Boolean(children?.length),
    expandable: Boolean(children?.length),
    children,
  };
}

function buildRouteTreeNodes(
  editor: Editor,
  routes: readonly Route[],
): PanelTreeNode[] {
  const tree = resolvePageTree(editor.getProject());
  const placed = new Set<string>();

  const fromPages = buildNodesFromPageFolders(tree, (page) => {
    const route = routes.find((entry) => entry.page === page.id);
    if (!route) return undefined;
    placed.add(route.id);
    return routeLeafNode(route);
  });

  const orphans = routes
    .filter((route) => !placed.has(route.id))
    .map(routeToNode);

  return [...fromPages, ...orphans];
}

export interface RouteListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (routeId: ID) => void;
  readonly onReorder?: (
    sourceId: ID,
    targetId: ID,
    position: "before" | "after" | "inside",
  ) => void;
}

export interface RouteListMountResult {
  readonly root: HTMLElement;
  update(routes?: readonly Route[], activeId?: ID): void;
  destroy(): void;
}

export namespace RouteListController {
  export function mount(options: RouteListMountOptions): RouteListMountResult {
    let activeId: ID | undefined;
    let routes: readonly Route[] =
      options.editor.getProject().routes ?? [];

    const tree: PanelTreeMountResult = PanelTreeController.mount({
      container: options.container,
      nodes: buildRouteTreeNodes(options.editor, routes),
      selectedId: activeId,
      searchPlaceholder: "Route ara…",
      emptyText: "Route yok",
      emptyFilteredText: "Sonuç yok",
      expandAllByDefault: true,
      // Klasör sırası Sayfalar’dan gelir; route sürükleme görsel ağacı bozar
      draggable: false,
      matchQuery: (node, query) => {
        const hay = [
          node.id,
          node.label,
          node.data?.name,
          node.data?.path,
          node.data?.page,
          node.data?.redirect,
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
        activeId = id as ID;
        options.onSelect?.(activeId);
        options.editor.setInspectorContext({ type: "route", id: activeId });
      },
    });

    return {
      root: tree.root,
      update(nextRoutes?, nextActiveId?) {
        if (nextRoutes) routes = nextRoutes;
        else routes = options.editor.getProject().routes ?? [];
        if (nextActiveId !== undefined) activeId = nextActiveId;
        tree.update({
          nodes: buildRouteTreeNodes(options.editor, routes),
          selectedId: activeId,
        });
      },
      destroy() {
        tree.destroy();
      },
    };
  }
}

export { syncRouteWithPage } from "../editor/page-sync.helpers";
