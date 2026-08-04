/**
 * @fileoverview Canvas DOM katmanları paneli (ortak PanelTree)
 * @module panel/dom-layers
 */
import type Editor from "../editor/editor.controllers";
import { getElementId } from "../editor/element-tree";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { ID } from "../../modules/common/index";
import {
  PanelTreeController,
  type PanelTreeMountResult,
  type PanelTreeNode,
} from "./panel-tree.controllers";

export interface DomLayersMountResult {
  refresh(): void;
  destroy(): void;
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
  parentId: string | null = null,
): PanelTreeNode[] {
  const result: PanelTreeNode[] = [];
  for (const node of nodes) {
    const id = getElementId(node);
    if (!id) continue;
    const tag = String(node.tag);
    result.push({
      id,
      label: resolveLayerLabel(node, tag),
      iconHtml: tagIcon(tag),
      data: { tag, parentId: parentId ?? "" },
      children: node.children?.length
        ? buildLayerTree(node.children, id)
        : undefined,
    });
  }
  return result;
}

export namespace DomLayersListController {
  export function mount(
    container: HTMLElement,
    editor: Editor,
  ): DomLayersMountResult {
    let tree: PanelTreeMountResult | undefined;

    const highlight = (elementId?: string) => {
      const canvas = editor.getCanvasContainer();
      canvas.querySelectorAll(".wm-dom-layer-hover").forEach((el) => {
        el.classList.remove("wm-dom-layer-hover");
      });
      if (!elementId) return;
      const node = canvas.querySelector(`[data-wm-element-id="${elementId}"]`);
      if (node instanceof HTMLElement) node.classList.add("wm-dom-layer-hover");
    };

    const resolveContent = (): readonly HTMLElementTypes[] => {
      const componentId = editor.getState().componentEditMode;
      if (componentId) {
        const component = editor
          .getProject()
          .components?.find((c) => c.id === componentId);
        return component ? [component.element] : [];
      }
      const pageId = editor.getState().currentPage;
      const page = pageId
        ? editor.getProject().pages?.find((entry) => entry.id === pageId)
        : undefined;
      return page?.content ?? [];
    };

    const refresh = () => {
      const nodes = buildLayerTree(resolveContent());
      const selectedId = editor.getState().selectedElement;

      if (!tree) {
        tree = PanelTreeController.mount({
          container,
          nodes,
          selectedId,
          searchPlaceholder: "Katman ara…",
          emptyText: "Henüz katman yok",
          emptyFilteredText: "Eşleşen katman yok",
          expandAllByDefault: true,
          draggable: true,
          onSelect: (id) => editor.selectElement(id),
          onHover: (id) => highlight(id),
          canReorderPair: (source, target) =>
            (source.data?.parentId ?? "") === (target.data?.parentId ?? ""),
          onReorder: (sourceId, targetId, position) => {
            if (position === "inside") return;
            editor.moveElement(sourceId as ID, targetId as ID, position);
          },
        });
        return;
      }

      tree.update({ nodes, selectedId });
    };

    refresh();

    return {
      refresh,
      destroy() {
        highlight(undefined);
        tree?.destroy();
        tree = undefined;
      },
    };
  }
}
