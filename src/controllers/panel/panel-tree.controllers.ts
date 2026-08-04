/**
 * @fileoverview Ortak panel ağacı — Katmanlar / Sayfalar / diğer listeler
 * @module panel/panel-tree
 */
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";

export const PANEL_TREE_ROOT_CLASS = "wm-panel-tree-root" as const;
export const PANEL_TREE_SEARCH_CLASS = "wm-panel-tree-search" as const;
export const PANEL_TREE_LIST_CLASS = "wm-panel-tree-list" as const;

const CHEVRON_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export type PanelTreeDropPosition = "before" | "after" | "inside";

export interface PanelTreeNode {
  readonly id: string;
  readonly label: string;
  /** SVG markup for leading icon */
  readonly iconHtml?: string;
  /** Secondary muted text (route, tag, …) — satırda gösterilir */
  readonly meta?: string;
  /** Hover title; yoksa label (+ meta) */
  readonly title?: string;
  readonly children?: readonly PanelTreeNode[];
  /** data-* attributes on the item button */
  readonly data?: Readonly<Record<string, string>>;
  /** Başlangıçta açık mı (yoksa children varsa varsayılan açık) */
  readonly defaultExpanded?: boolean;
  /** Klasör gibi: drop inside kabul eder */
  readonly acceptDropInside?: boolean;
  /**
   * Chevron göster (boş klasörler).
   * Yoksa yalnızca children varken gösterilir — acceptDropInside tek başına yetmez.
   */
  readonly expandable?: boolean;
}

export interface PanelTreeMountOptions {
  readonly container: HTMLElement;
  readonly nodes: readonly PanelTreeNode[];
  readonly selectedId?: string;
  readonly searchPlaceholder?: string;
  readonly emptyText?: string;
  readonly emptyFilteredText?: string;
  /** true → tüm düğümler başlangıçta açık */
  readonly expandAllByDefault?: boolean;
  readonly showSearch?: boolean;
  readonly draggable?: boolean;
  readonly onSelect?: (id: string, node: PanelTreeNode) => void;
  readonly onToggle?: (id: string, expanded: boolean) => void;
  readonly onHover?: (id: string | undefined, node?: PanelTreeNode) => void;
  readonly renderActions?: (
    node: PanelTreeNode,
    doc: Document,
  ) => HTMLElement | null | undefined;
  readonly matchQuery?: (node: PanelTreeNode, query: string) => boolean;
  /** Sürükle-bırak: varsayılan yalnızca aynı parent kardeşleri */
  readonly canReorderPair?: (
    source: PanelTreeNode,
    target: PanelTreeNode,
  ) => boolean;
  readonly onReorder?: (
    sourceId: string,
    targetId: string,
    position: PanelTreeDropPosition,
  ) => void;
}

export interface PanelTreeMountResult {
  readonly root: HTMLElement;
  update(
    next: Partial<
      Pick<
        PanelTreeMountOptions,
        "nodes" | "selectedId" | "searchPlaceholder" | "emptyText" | "emptyFilteredText"
      >
    >,
  ): void;
  setSelectedId(id?: string): void;
  expand(ids: readonly string[]): void;
  collapse(ids: readonly string[]): void;
  destroy(): void;
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function defaultMatch(node: PanelTreeNode, query: string): boolean {
  const hay = [node.id, node.label, node.meta]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(query);
}

function filterTree(
  nodes: readonly PanelTreeNode[],
  query: string,
  match: (node: PanelTreeNode, query: string) => boolean,
): PanelTreeNode[] {
  if (!query) return [...nodes];
  const result: PanelTreeNode[] = [];
  for (const node of nodes) {
    const children = node.children?.length
      ? filterTree(node.children, query, match)
      : [];
    if (match(node, query) || children.length > 0) {
      result.push({ ...node, children });
    }
  }
  return result;
}

function flatten(
  nodes: readonly PanelTreeNode[],
  parentId: string | null = null,
  depth = 0,
  out: Array<{ node: PanelTreeNode; parentId: string | null; depth: number }> = [],
): Array<{ node: PanelTreeNode; parentId: string | null; depth: number }> {
  for (const node of nodes) {
    out.push({ node, parentId, depth });
    if (node.children?.length) {
      flatten(node.children, node.id, depth + 1, out);
    }
  }
  return out;
}

function collectAncestorIds(
  nodes: readonly PanelTreeNode[],
  targetId: string,
  trail: string[] = [],
): string[] | null {
  for (const node of nodes) {
    if (node.id === targetId) return trail;
    if (node.children?.length) {
      const found = collectAncestorIds(node.children, targetId, [
        ...trail,
        node.id,
      ]);
      if (found) return found;
    }
  }
  return null;
}

function resolveRowDropPosition(
  row: HTMLElement,
  clientY: number,
  allowInside: boolean,
): PanelTreeDropPosition {
  const rect = row.getBoundingClientRect();
  if (!rect.height) return "after";
  const ratio = (clientY - rect.top) / rect.height;
  if (allowInside && ratio > 0.28 && ratio < 0.72) return "inside";
  return ratio < 0.5 ? "before" : "after";
}

export namespace PanelTreeController {
  export function mount(options: PanelTreeMountOptions): PanelTreeMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);
    const target = resolveMountTarget(options.container);
    target.replaceChildren();

    const root = doc.createElement("div");
    root.className = PANEL_TREE_ROOT_CLASS;

    const showSearch = options.showSearch !== false;
    let search: HTMLInputElement | undefined;
    if (showSearch) {
      search = doc.createElement("input");
      search.type = "search";
      search.className = PANEL_TREE_SEARCH_CLASS;
      search.placeholder = options.searchPlaceholder ?? "Ara…";
      search.setAttribute("aria-label", options.searchPlaceholder ?? "Ara");
      root.appendChild(search);
    }

    const list = doc.createElement("div");
    list.className = PANEL_TREE_LIST_CLASS;
    list.setAttribute("role", "tree");
    root.appendChild(list);
    target.appendChild(root);

    let nodes = options.nodes;
    let selectedId = options.selectedId;
    let emptyText = options.emptyText ?? "Henüz öğe yok";
    let emptyFilteredText = options.emptyFilteredText ?? "Eşleşen öğe yok";
    let searchPlaceholder = options.searchPlaceholder ?? "Ara…";

    const expandedIds = new Set<string>();
    let seeded = false;
    let hoverId: string | undefined;
    let draggedId: string | undefined;
    let dropTargetId: string | undefined;
    let dropPosition: PanelTreeDropPosition | undefined;

    const matchFn = options.matchQuery ?? defaultMatch;

    const isExpandableNode = (item: PanelTreeNode): boolean =>
      Boolean(item.children?.length) || item.expandable === true;

    /** İlk mount veya nodes değişince — paint sırasında çağırma (chevron ile çakışır) */
    const applyExpansionDefaults = (
      tree: readonly PanelTreeNode[],
      previousExpandableIds: ReadonlySet<string> | null,
    ) => {
      const walk = (items: readonly PanelTreeNode[]) => {
        for (const item of items) {
          if (isExpandableNode(item)) {
            if (item.defaultExpanded === false) {
              expandedIds.delete(item.id);
            } else if (item.defaultExpanded === true) {
              expandedIds.add(item.id);
            } else if (
              !seeded ||
              (previousExpandableIds && !previousExpandableIds.has(item.id))
            ) {
              if (options.expandAllByDefault !== false) {
                expandedIds.add(item.id);
              }
            }
            if (item.children?.length) walk(item.children);
          }
        }
      };
      walk(tree);
      seeded = true;
    };

    const collectExpandableIds = (
      tree: readonly PanelTreeNode[],
    ): Set<string> => {
      const ids = new Set<string>();
      const walk = (items: readonly PanelTreeNode[]) => {
        for (const item of items) {
          if (isExpandableNode(item)) {
            ids.add(item.id);
            if (item.children?.length) walk(item.children);
          }
        }
      };
      walk(tree);
      return ids;
    };

    const clearDropIndicators = () => {
      list.querySelectorAll(".wm-panel-tree-item").forEach((el) => {
        el.classList.remove(
          "is-drop-before",
          "is-drop-after",
          "is-drop-inside",
          "is-dragging",
        );
      });
      dropTargetId = undefined;
      dropPosition = undefined;
    };

    const canReorder = () =>
      Boolean(options.draggable && options.onReorder && !search?.value.trim());

    const defaultCanPair = (source: PanelTreeNode, target: PanelTreeNode) => {
      const flat = flatten(nodes);
      const s = flat.find((e) => e.node.id === source.id);
      const t = flat.find((e) => e.node.id === target.id);
      return Boolean(s && t && s.parentId === t.parentId);
    };

    const renderNode = (
      node: PanelTreeNode,
      depth: number,
      parentId: string | null,
      forceExpanded: boolean,
      byId: Map<string, { node: PanelTreeNode; parentId: string | null }>,
    ): HTMLElement => {
      const childCount = node.children?.length ?? 0;
      const canExpand = childCount > 0 || node.expandable === true;
      const isExpanded =
        forceExpanded || !canExpand || expandedIds.has(node.id);

      const wrap = doc.createElement("div");
      wrap.className = "wm-panel-tree-node";
      wrap.setAttribute("role", "none");

      const row = doc.createElement("div");
      row.className = "wm-panel-tree-row";
      row.style.setProperty("--wm-panel-tree-depth", String(depth));

      const toggle = doc.createElement("button");
      toggle.type = "button";
      toggle.className = "wm-panel-tree-toggle";
      toggle.innerHTML = CHEVRON_ICON;
      toggle.setAttribute(
        "aria-label",
        isExpanded ? "Daralt" : "Genişlet",
      );

      if (canExpand) {
        toggle.classList.toggle("is-expanded", isExpanded);
        toggle.addEventListener("click", (event) => {
          event.stopPropagation();
          const next = !expandedIds.has(node.id);
          if (next) expandedIds.add(node.id);
          else expandedIds.delete(node.id);
          options.onToggle?.(node.id, next);
          paint();
        });
      } else {
        toggle.classList.add("is-spacer");
        toggle.disabled = true;
        toggle.tabIndex = -1;
      }

      const item = doc.createElement("button");
      item.type = "button";
      item.className = "wm-panel-tree-item";
      if (node.id === selectedId) item.classList.add("is-selected");
      item.setAttribute("role", "treeitem");
      item.setAttribute("aria-selected", String(node.id === selectedId));
      if (canExpand) item.setAttribute("aria-expanded", String(isExpanded));
      item.dataset.nodeId = node.id;
      if (parentId) item.dataset.parentId = parentId;
      if (node.acceptDropInside) item.dataset.acceptInside = "true";
      for (const [key, value] of Object.entries(node.data ?? {})) {
        item.dataset[key] = value;
      }
      item.title =
        node.title ??
        (node.meta ? `${node.label} · ${node.meta}` : node.label);

      if (node.iconHtml) {
        const icon = doc.createElement("span");
        icon.className = "wm-panel-tree-icon";
        icon.innerHTML = node.iconHtml;
        item.appendChild(icon);
      }

      const label = doc.createElement("span");
      label.className = "wm-panel-tree-label";
      label.textContent = node.label;
      item.appendChild(label);

      if (node.meta) {
        const meta = doc.createElement("span");
        meta.className = "wm-panel-tree-meta";
        meta.textContent = node.meta;
        item.appendChild(meta);
      }

      const actions = options.renderActions?.(node, doc);
      if (actions) {
        actions.classList.add("wm-panel-tree-actions");
        item.appendChild(actions);
      }

      item.addEventListener("click", () => {
        selectedId = node.id;
        options.onSelect?.(node.id, node);
        paint();
      });
      item.addEventListener("mouseenter", () => {
        hoverId = node.id;
        options.onHover?.(node.id, node);
      });
      item.addEventListener("mouseleave", () => {
        if (hoverId === node.id) {
          hoverId = undefined;
          options.onHover?.(undefined);
        }
      });

      if (canReorder()) {
        item.draggable = true;
        item.addEventListener("dragstart", (event) => {
          if (!canReorder()) {
            event.preventDefault();
            return;
          }
          draggedId = node.id;
          item.classList.add("is-dragging");
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", node.id);
          }
        });
        item.addEventListener("dragend", () => {
          draggedId = undefined;
          clearDropIndicators();
        });
        item.addEventListener("dragover", (event) => {
          if (!draggedId || draggedId === node.id || !canReorder()) return;
          const sourceEntry = byId.get(draggedId);
          const targetEntry = byId.get(node.id);
          if (!sourceEntry || !targetEntry) return;
          const pairOk = (
            options.canReorderPair ?? defaultCanPair
          )(sourceEntry.node, targetEntry.node);
          const insideOk =
            node.acceptDropInside &&
            (options.canReorderPair
              ? options.canReorderPair(sourceEntry.node, targetEntry.node)
              : true);
          if (!pairOk && !insideOk) return;

          event.preventDefault();
          if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
          const position = resolveRowDropPosition(
            item,
            event.clientY,
            Boolean(node.acceptDropInside),
          );
          if (position === "inside" && !node.acceptDropInside) return;
          if (position !== "inside" && !pairOk) return;

          clearDropIndicators();
          dropTargetId = node.id;
          dropPosition = position;
          item.classList.add(
            position === "before"
              ? "is-drop-before"
              : position === "after"
                ? "is-drop-after"
                : "is-drop-inside",
          );
        });
        item.addEventListener("drop", (event) => {
          event.preventDefault();
          if (!draggedId || draggedId === node.id || !options.onReorder) {
            clearDropIndicators();
            return;
          }
          const position =
            dropTargetId === node.id && dropPosition
              ? dropPosition
              : resolveRowDropPosition(
                  item,
                  event.clientY,
                  Boolean(node.acceptDropInside),
                );
          options.onReorder(draggedId, node.id, position);
          clearDropIndicators();
          draggedId = undefined;
        });
      }

      row.append(toggle, item);
      wrap.appendChild(row);

      if (childCount > 0 && isExpanded) {
        const group = doc.createElement("div");
        group.className = "wm-panel-tree-children";
        group.setAttribute("role", "group");
        for (const child of node.children ?? []) {
          group.appendChild(
            renderNode(child, depth + 1, node.id, forceExpanded, byId),
          );
        }
        wrap.appendChild(group);
      }

      return wrap;
    };

    const paint = () => {
      list.replaceChildren();
      clearDropIndicators();
      draggedId = undefined;

      if (search) search.placeholder = searchPlaceholder;

      const query = search?.value.trim().toLowerCase() ?? "";

      if (selectedId) {
        const ancestors = collectAncestorIds(nodes, selectedId);
        if (ancestors) for (const id of ancestors) expandedIds.add(id);
      }

      const visible = query ? filterTree(nodes, query, matchFn) : nodes;
      const flat = flatten(nodes);
      const byId = new Map(
        flat.map((entry) => [
          entry.node.id,
          { node: entry.node, parentId: entry.parentId },
        ]),
      );
      const forceExpanded = Boolean(query);

      if (!visible.length) {
        const empty = doc.createElement("p");
        empty.className = "wm-panel-tree-empty";
        empty.textContent = query ? emptyFilteredText : emptyText;
        list.appendChild(empty);
        return;
      }

      for (const node of visible) {
        list.appendChild(renderNode(node, 0, null, forceExpanded, byId));
      }
    };

    search?.addEventListener("input", paint);
    applyExpansionDefaults(nodes, null);
    paint();

    return {
      root,
      update(next) {
        if (next.nodes) {
          const previousExpandable = collectExpandableIds(nodes);
          nodes = next.nodes;
          applyExpansionDefaults(nodes, previousExpandable);
        }
        if (next.selectedId !== undefined) selectedId = next.selectedId;
        if (next.emptyText !== undefined) emptyText = next.emptyText;
        if (next.emptyFilteredText !== undefined) {
          emptyFilteredText = next.emptyFilteredText;
        }
        if (next.searchPlaceholder !== undefined) {
          searchPlaceholder = next.searchPlaceholder;
        }
        paint();
      },
      setSelectedId(id) {
        selectedId = id;
        paint();
      },
      expand(ids) {
        for (const id of ids) expandedIds.add(id);
        paint();
      },
      collapse(ids) {
        for (const id of ids) expandedIds.delete(id);
        paint();
      },
      destroy() {
        options.onHover?.(undefined);
        root.remove();
      },
    };
  }
}
