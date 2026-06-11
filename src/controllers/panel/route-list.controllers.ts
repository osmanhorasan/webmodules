/**
 * @fileoverview Route ağacı paneli
 * @module panel/route-list
 */
import type { ID } from "../../modules/common/index";
import type { Route } from "../../modules/route/index";
import type Editor from "../editor/editor.controllers";
import { PanelListBase } from "./panel-list.base";

export const ROUTE_TREE_STYLES_ID = "wm-route-tree-styles" as const;

const CSS = `
.wm-route-tree-item {
  padding-left: calc(0.5rem + var(--depth, 0) * 0.75rem);
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(ROUTE_TREE_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = ROUTE_TREE_STYLES_ID;
  style.textContent = CSS;
  doc.head.appendChild(style);
}

function flattenRoutes(
  routes: readonly Route[],
  depth = 0,
): { id: string; title: string; subtitle: string; depth: number }[] {
  const out: { id: string; title: string; subtitle: string; depth: number }[] = [];
  for (const route of routes) {
    const target = route.page ?? route.redirect ?? route.component ?? "—";
    out.push({
      id: route.id,
      title: route.path,
      subtitle: `${route.name} → ${target}`,
      depth,
    });
    if (route.children?.length) {
      out.push(...flattenRoutes(route.children, depth + 1));
    }
  }
  return out;
}

export interface RouteListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (routeId: ID) => void;
}

export interface RouteListMountResult {
  readonly root: HTMLElement;
  update(routes?: readonly Route[], activeId?: ID): void;
  destroy(): void;
}

export namespace RouteListController {
  export function mount(options: RouteListMountOptions): RouteListMountResult {
    ensureStyles(options.container.ownerDocument);
    let activeId: ID | undefined;

    const routes = options.editor.getProject().routes ?? [];
    const flat = flattenRoutes(routes);

    const list = PanelListBase.mount({
      container: options.container,
      emptyLabel: "Route yok",
      searchPlaceholder: "Route ara…",
      items: flat.map((r) => ({ id: r.id, title: r.title, subtitle: r.subtitle })),
      onSelect: (id) => {
        activeId = id;
        options.onSelect?.(id);
        options.editor.setInspectorContext({ type: "route", id });
      },
    });

    return {
      root: list.root,
      update(routes?, nextActiveId?) {
        const source = routes ?? options.editor.getProject().routes ?? [];
        if (nextActiveId !== undefined) activeId = nextActiveId;
        const items = flattenRoutes(source).map((r) => ({
          id: r.id,
          title: r.title,
          subtitle: r.subtitle,
        }));
        list.update(items, activeId);
      },
      destroy() {
        list.destroy();
      },
    };
  }
}

export { syncRouteWithPage } from "../editor/page-sync.helpers";
