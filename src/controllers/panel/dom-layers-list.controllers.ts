/**
 * @fileoverview Canvas DOM katmanları paneli
 * @module panel/dom-layers
 */
import type Editor from "../editor/editor.controllers";
import { getElementId } from "../editor/element-tree";
import type { HTMLElementTypes } from "../../modules/html/index";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export interface DomLayersMountResult {
  refresh(): void;
  destroy(): void;
}

interface LayerNode {
  readonly id: string;
  readonly tag: string;
  readonly depth: number;
  readonly children: readonly LayerNode[];
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function buildLayerTree(nodes: readonly HTMLElementTypes[], depth = 0): LayerNode[] {
  const result: LayerNode[] = [];
  for (const node of nodes) {
    const id = getElementId(node);
    if (!id) continue;
    result.push({
      id,
      tag: String(node.tag),
      depth,
      children: node.children?.length ? buildLayerTree(node.children, depth + 1) : [],
    });
  }
  return result;
}

function flattenLayers(nodes: readonly LayerNode[]): LayerNode[] {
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

    let hoverId: string | undefined;

    const highlight = (elementId?: string) => {
      const canvas = editor.getCanvasContainer();
      canvas.querySelectorAll(".wm-dom-layer-hover").forEach((el) => {
        el.classList.remove("wm-dom-layer-hover");
      });
      if (!elementId) return;
      const node = canvas.querySelector(`[data-wm-element-id="${elementId}"]`);
      if (node instanceof HTMLElement) node.classList.add("wm-dom-layer-hover");
    };

    const render = () => {
      list.replaceChildren();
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

      const tree = buildLayerTree(content);
      const flat = flattenLayers(tree).filter((node) => {
        if (!query) return true;
        return (
          node.id.toLowerCase().includes(query) ||
          node.tag.toLowerCase().includes(query)
        );
      });

      if (!flat.length) {
        const empty = doc.createElement("p");
        empty.className = "wm-dom-layers-empty";
        empty.textContent = query ? "Eşleşen katman yok" : "Henüz katman yok";
        list.appendChild(empty);
        return;
      }

      const selectedId = editor.getState().selectedElement;

      for (const node of flat) {
        const row = doc.createElement("button");
        row.type = "button";
        row.className = "wm-dom-layers-item";
        row.dataset.depth = String(node.depth);
        row.style.paddingLeft = `${0.5 + node.depth * 0.75}rem`;
        if (node.id === selectedId) row.classList.add("is-selected");
        row.setAttribute("role", "treeitem");
        row.innerHTML = `<span class="wm-dom-layers-tag">${node.tag.toUpperCase()}</span><span class="wm-dom-layers-id">${node.id}</span>`;

        row.addEventListener("click", () => {
          editor.selectElement(node.id);
        });
        row.addEventListener("mouseenter", () => {
          hoverId = node.id;
          highlight(node.id);
        });
        row.addEventListener("mouseleave", () => {
          if (hoverId === node.id) {
            hoverId = undefined;
            highlight(undefined);
          }
        });

        list.appendChild(row);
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
