/**
 * @fileoverview Canvas DOM katmanları paneli (ağaç görünümü)
 * @module panel/dom-layers
 */
import type Editor from "../editor/editor.controllers";
import { getElementId } from "../editor/element-tree";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { ID } from "../../modules/common/index";
import type { ElementMovePosition } from "../editor/element-tree";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export interface DomLayersMountResult {
  refresh(): void;
  destroy(): void;
}

interface LayerNode {
  readonly id: string;
  readonly tag: string;
  readonly label: string;
  readonly depth: number;
  readonly parentId: string | null;
  readonly children: readonly LayerNode[];
}

const TAG_LABELS: Record<string, string> = {
  div: "Container",
  section: "Section",
  article: "Article",
  header: "Header",
  footer: "Footer",
  nav: "Nav Bar",
  main: "Main",
  aside: "Aside",
  img: "Image",
  button: "Button",
  a: "Link",
  p: "Paragraph",
  span: "Text",
  h1: "Heading",
  h2: "Heading",
  h3: "Heading",
  h4: "Heading",
  h5: "Heading",
  h6: "Heading",
  ul: "List",
  ol: "List",
  li: "List Item",
  form: "Form",
  input: "Input",
  textarea: "Textarea",
  select: "Select",
  label: "Label",
  svg: "Svg Image",
};

const TAG_ICONS: Record<string, string> = {
  img: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5.5" cy="7" r="1.2" fill="currentColor"/><path d="M3 12l3-3 2 2 2-2 3 3" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>`,
  button: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="5" width="12" height="6" rx="3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`,
  svg: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2l1.8 4.5L14 8l-4.2 1.5L8 14l-1.8-4.5L2 8l4.2-1.5L8 2z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>`,
  nav: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5h10M3 8h10M3 11h6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  section: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`,
  header: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="2" y="9" width="12" height="4" rx="1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 1.5"/></svg>`,
  h1: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4v8M3 8h4.5M7.5 4v8M11 4v8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  h2: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4v8M3 8h4M7 4v8M11 4v8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  h3: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4v8M3 8h3.5M6.5 4v8M9.5 4v8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  p: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5h10M3 8h8M3 11h6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  span: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  a: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 10l4-4M7 6h3.5a2 2 0 1 1 0 4H8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
};

const DEFAULT_TAG_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`;
const CHEVRON_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function formatTagLabel(tag: string): string {
  return TAG_LABELS[tag.toLowerCase()] ?? tag.charAt(0).toUpperCase() + tag.slice(1);
}

function truncate(value: string, max = 36): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

function resolveLayerLabel(node: HTMLElementTypes, tag: string): string {
  const content = node.content?.trim();
  if (content) return truncate(content);

  const attrs = (node.attributes ?? {}) as Record<string, unknown>;
  const alt = attrs.alt;
  if (typeof alt === "string" && alt.trim()) return truncate(alt);

  const ariaLabel = attrs["aria-label"];
  if (typeof ariaLabel === "string" && ariaLabel.trim()) return truncate(ariaLabel);

  const title = attrs.title;
  if (typeof title === "string" && title.trim()) return truncate(title);

  return formatTagLabel(tag);
}

function tagIcon(tag: string): string {
  const key = tag.toLowerCase();
  if (TAG_ICONS[key]) return TAG_ICONS[key]!;
  if (/^h[1-6]$/.test(key)) return TAG_ICONS.h3!;
  return DEFAULT_TAG_ICON;
}

function buildLayerTree(
  nodes: readonly HTMLElementTypes[],
  depth = 0,
  parentId: string | null = null,
): LayerNode[] {
  const result: LayerNode[] = [];
  for (const node of nodes) {
    const id = getElementId(node);
    if (!id) continue;
    const tag = String(node.tag);
    result.push({
      id,
      tag,
      label: resolveLayerLabel(node, tag),
      depth,
      parentId,
      children: node.children?.length
        ? buildLayerTree(node.children, depth + 1, id)
        : [],
    });
  }
  return result;
}

function collectLayerNodes(nodes: readonly LayerNode[]): LayerNode[] {
  const flat: LayerNode[] = [];
  const walk = (items: readonly LayerNode[]) => {
    for (const item of items) {
      flat.push(item);
      if (item.children.length) walk(item.children);
    }
  };
  walk(nodes);
  return flat;
}

function nodeMatches(node: LayerNode, query: string): boolean {
  return (
    node.id.toLowerCase().includes(query) ||
    node.tag.toLowerCase().includes(query) ||
    node.label.toLowerCase().includes(query)
  );
}

function filterLayerTree(nodes: readonly LayerNode[], query: string): LayerNode[] {
  if (!query) return [...nodes];

  const result: LayerNode[] = [];
  for (const node of nodes) {
    const filteredChildren = filterLayerTree(node.children, query);
    if (nodeMatches(node, query) || filteredChildren.length > 0) {
      result.push({ ...node, children: filteredChildren });
    }
  }
  return result;
}

function collectAncestorIds(
  nodes: readonly LayerNode[],
  targetId: string,
  trail: string[] = [],
): string[] | null {
  for (const node of nodes) {
    if (node.id === targetId) return trail;
    if (node.children.length) {
      const found = collectAncestorIds(node.children, targetId, [...trail, node.id]);
      if (found) return found;
    }
  }
  return null;
}

function resolveRowDropPosition(
  row: HTMLElement,
  clientY: number,
): ElementMovePosition {
  const rect = row.getBoundingClientRect();
  const relativeY = rect.height ? (clientY - rect.top) / rect.height : 0.5;
  return relativeY < 0.5 ? "before" : "after";
}

export namespace DomLayersListController {
  export function mount(
    container: HTMLElement,
    editor: Editor,
  ): DomLayersMountResult {
    const doc = container.ownerDocument;
    ensureWebmodulesStyles(doc);
    const target = resolveMountTarget(container);

    const root = doc.createElement("div");
    root.className = "wm-dom-layers-root";
    target.appendChild(root);

    const search = doc.createElement("input");
    search.type = "search";
    search.className = "wm-dom-layers-search";
    search.placeholder = "Katman ara…";
    search.setAttribute("aria-label", "Katman ara");

    const list = doc.createElement("div");
    list.className = "wm-dom-layers-list";
    list.setAttribute("role", "tree");

    root.append(search, list);

    const expandedIds = new Set<string>();
    let hoverId: string | undefined;
    let draggedId: string | undefined;
    let dropTargetId: string | undefined;
    let dropPosition: ElementMovePosition | undefined;
    let seededExpansion = false;

    const clearDropIndicators = () => {
      list.querySelectorAll(".wm-dom-layers-item").forEach((el) => {
        el.classList.remove("is-drop-before", "is-drop-after", "is-dragging");
      });
      dropTargetId = undefined;
      dropPosition = undefined;
    };

    const highlight = (elementId?: string) => {
      const canvas = editor.getCanvasContainer();
      canvas.querySelectorAll(".wm-dom-layer-hover").forEach((el) => {
        el.classList.remove("wm-dom-layer-hover");
      });
      if (!elementId) return;
      const node = canvas.querySelector(`[data-wm-element-id="${elementId}"]`);
      if (node instanceof HTMLElement) node.classList.add("wm-dom-layer-hover");
    };

    const canReorder = () => !search.value.trim();

    const applyDropIndicator = (
      row: HTMLElement,
      targetId: string,
      position: ElementMovePosition,
    ) => {
      clearDropIndicators();
      dropTargetId = targetId;
      dropPosition = position;
      row.classList.add(position === "before" ? "is-drop-before" : "is-drop-after");
    };

    const seedExpansion = (nodes: readonly LayerNode[]) => {
      if (seededExpansion) return;
      for (const node of nodes) {
        if (node.children.length) expandedIds.add(node.id);
      }
      seededExpansion = true;
    };

    const ensureSelectionExpanded = (
      nodes: readonly LayerNode[],
      selectedId?: string,
    ) => {
      if (!selectedId) return;
      const ancestors = collectAncestorIds(nodes, selectedId);
      if (!ancestors) return;
      for (const id of ancestors) expandedIds.add(id);
    };

    const bindRowInteractions = (
      item: HTMLButtonElement,
      node: LayerNode,
      nodeById: Map<string, LayerNode>,
      reorderEnabled: boolean,
    ) => {
      item.dataset.elementId = node.id;
      item.title = `${formatTagLabel(node.tag)} · ${node.id}`;

      item.addEventListener("click", () => {
        editor.selectElement(node.id);
      });
      item.addEventListener("mouseenter", () => {
        hoverId = node.id;
        highlight(node.id);
      });
      item.addEventListener("mouseleave", () => {
        if (hoverId === node.id) {
          hoverId = undefined;
          highlight(undefined);
        }
      });

      if (!reorderEnabled) return;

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

        const draggedNode = nodeById.get(draggedId);
        if (!draggedNode || draggedNode.parentId !== node.parentId) return;

        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
        const position = resolveRowDropPosition(item, event.clientY);
        applyDropIndicator(item, node.id, position);
      });

      item.addEventListener("dragleave", (event) => {
        if (!(event.currentTarget instanceof HTMLElement)) return;
        const related = event.relatedTarget;
        if (related instanceof Node && event.currentTarget.contains(related)) return;
        if (dropTargetId === node.id) clearDropIndicators();
      });

      item.addEventListener("drop", (event) => {
        event.preventDefault();
        if (!draggedId || draggedId === node.id || !canReorder()) {
          clearDropIndicators();
          return;
        }

        const draggedNode = nodeById.get(draggedId);
        if (!draggedNode || draggedNode.parentId !== node.parentId) {
          clearDropIndicators();
          return;
        }

        const position =
          dropTargetId === node.id && dropPosition
            ? dropPosition
            : resolveRowDropPosition(item, event.clientY);

        editor.moveElement(draggedId as ID, node.id as ID, position);
        clearDropIndicators();
        draggedId = undefined;
      });
    };

    const renderNode = (
      node: LayerNode,
      nodeById: Map<string, LayerNode>,
      selectedId: string | undefined,
      reorderEnabled: boolean,
      forceExpanded: boolean,
    ): HTMLElement => {
      const hasChildren = node.children.length > 0;
      const isExpanded = forceExpanded || !hasChildren || expandedIds.has(node.id);

      const wrap = doc.createElement("div");
      wrap.className = "wm-dom-layers-node";
      wrap.setAttribute("role", "none");

      const row = doc.createElement("div");
      row.className = "wm-dom-layers-row";
      row.style.setProperty("--wm-layer-depth", String(node.depth));

      const toggle = doc.createElement("button");
      toggle.type = "button";
      toggle.className = "wm-dom-layers-toggle";
      toggle.innerHTML = CHEVRON_ICON;
      toggle.setAttribute("aria-label", isExpanded ? "Katmanı daralt" : "Katmanı genişlet");

      if (hasChildren) {
        toggle.classList.toggle("is-expanded", isExpanded);
        toggle.addEventListener("click", (event) => {
          event.stopPropagation();
          if (expandedIds.has(node.id)) expandedIds.delete(node.id);
          else expandedIds.add(node.id);
          render();
        });
      } else {
        toggle.classList.add("is-spacer");
        toggle.disabled = true;
        toggle.tabIndex = -1;
      }

      const item = doc.createElement("button");
      item.type = "button";
      item.className = "wm-dom-layers-item";
      if (node.id === selectedId) item.classList.add("is-selected");
      item.setAttribute("role", "treeitem");
      item.setAttribute("aria-selected", String(node.id === selectedId));
      if (hasChildren) item.setAttribute("aria-expanded", String(isExpanded));

      const icon = doc.createElement("span");
      icon.className = "wm-dom-layers-icon";
      icon.innerHTML = tagIcon(node.tag);

      const label = doc.createElement("span");
      label.className = "wm-dom-layers-label";
      label.textContent = node.label;

      item.append(icon, label);
      bindRowInteractions(item, node, nodeById, reorderEnabled);

      row.append(toggle, item);
      wrap.appendChild(row);

      if (hasChildren && isExpanded) {
        const group = doc.createElement("div");
        group.className = "wm-dom-layers-children";
        group.setAttribute("role", "group");
        for (const child of node.children) {
          group.appendChild(
            renderNode(child, nodeById, selectedId, reorderEnabled, forceExpanded),
          );
        }
        wrap.appendChild(group);
      }

      return wrap;
    };

    const render = () => {
      list.replaceChildren();
      clearDropIndicators();
      draggedId = undefined;

      const query = search.value.trim().toLowerCase();
      const componentId = editor.getState().componentEditMode;
      let content: readonly HTMLElementTypes[] = [];
      if (componentId) {
        const component = editor.getProject().components?.find((c) => c.id === componentId);
        content = component ? [component.element] : [];
      } else {
        const pageId = editor.getState().currentPage;
        const page = pageId
          ? editor.getProject().pages?.find((entry) => entry.id === pageId)
          : undefined;
        content = page?.content ?? [];
      }

      const fullTree = buildLayerTree(content);
      seedExpansion(fullTree);

      const selectedId = editor.getState().selectedElement;
      ensureSelectionExpanded(fullTree, selectedId);

      const visibleTree = query ? filterLayerTree(fullTree, query) : fullTree;
      const nodeById = new Map(collectLayerNodes(fullTree).map((node) => [node.id, node]));
      const reorderEnabled = canReorder();
      const forceExpanded = Boolean(query);

      if (!visibleTree.length) {
        const empty = doc.createElement("p");
        empty.className = "wm-dom-layers-empty";
        empty.textContent = query ? "Eşleşen katman yok" : "Henüz katman yok";
        list.appendChild(empty);
        return;
      }

      for (const node of visibleTree) {
        list.appendChild(
          renderNode(node, nodeById, selectedId, reorderEnabled, forceExpanded),
        );
      }
    };

    search.addEventListener("input", render);
    render();

    return {
      refresh: render,
      destroy() {
        highlight(undefined);
        root.remove();
      },
    };
  }
}
