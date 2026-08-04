/**
 * @fileoverview Layout listesi — ortak PanelTree (Sayfalar / Bileşenler görünümü)
 * @module panel/layout-list
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import {
  getElementCategoryLabel,
  normalizeComponentGroup,
} from "../../modules/component/index";
import type Editor from "../editor/editor.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { filterOutDisabledExtensionContent } from "../extension/extension-content-visibility.helpers";
import {
  PanelTreeController,
  type PanelTreeMountResult,
  type PanelTreeNode,
} from "./panel-tree.controllers";
import { PAGE_FOLDER_ICON_HTML } from "./page-folder-panel-tree.helpers";

export const LAYOUT_LIST_ROOT_CLASS = "wm-panel-tree-root" as const;

const SECTION_ID_PREFIX = "layout-section:" as const;

const ICON_LAYOUT = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.25"/><path d="M2.5 6.5h11M6.5 6.5v7" fill="none" stroke="currentColor" stroke-width="1.25"/></svg>`;

export interface LayoutListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (layoutId: ID) => void;
  readonly onDesign?: (layoutId: ID) => void;
}

export interface LayoutListMountResult {
  readonly root: HTMLElement;
  update(layouts?: readonly Layout[], activeId?: ID): void;
  destroy(): void;
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function sectionPanelId(title: string): string {
  return `${SECTION_ID_PREFIX}${title}`;
}

function isSectionPanelId(id: string): boolean {
  return id.startsWith(SECTION_ID_PREFIX);
}

function resolveListSection(layout: Layout): string {
  const group = normalizeComponentGroup(layout.group);
  if (group) return group;
  if (layout.category) return getElementCategoryLabel(layout.category);
  return "Layout";
}

function layoutMatchesQuery(layout: Layout, query: string): boolean {
  const haystack = [
    layout.name,
    layout.description,
    layout.group,
    layout.category,
    layout.category ? getElementCategoryLabel(layout.category) : "",
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function groupLayouts(layouts: readonly Layout[]): Map<string, Layout[]> {
  const sections = new Map<string, Layout[]>();
  for (const layout of layouts) {
    const key = resolveListSection(layout);
    const items = sections.get(key) ?? [];
    items.push(layout);
    sections.set(key, items);
  }
  for (const [, items] of sections) {
    items.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }
  return new Map(
    [...sections.entries()].sort(([a], [b]) => a.localeCompare(b, "tr")),
  );
}

function buildLayoutTreeNodes(layouts: readonly Layout[]): PanelTreeNode[] {
  const groups = groupLayouts(layouts);
  const nodes: PanelTreeNode[] = [];

  for (const [sectionTitle, sectionItems] of groups) {
    const children = sectionItems.map(
      (layout): PanelTreeNode => ({
        id: layout.id,
        label: layout.name,
        title: layout.description?.trim()
          ? `${layout.name} · ${layout.description}`
          : layout.name,
        iconHtml: ICON_LAYOUT,
        data: {
          kind: "layout",
          section: sectionTitle,
        },
      }),
    );

    nodes.push({
      id: sectionPanelId(sectionTitle),
      label: sectionTitle,
      iconHtml: PAGE_FOLDER_ICON_HTML,
      expandable: true,
      defaultExpanded: true,
      data: { kind: "folder", section: sectionTitle },
      children,
    });
  }

  return nodes;
}

export namespace LayoutListController {
  export function mount(options: LayoutListMountOptions): LayoutListMountResult {
    const target = resolveMountTarget(options.container);
    ensureWebmodulesStyles(target.ownerDocument);

    let activeId: ID | undefined;
    let allLayouts: readonly Layout[] = filterOutDisabledExtensionContent(
      options.editor.getProject().layouts,
      options.editor.getProject(),
    );

    const buildNodes = (): PanelTreeNode[] =>
      buildLayoutTreeNodes(allLayouts);

    const tree: PanelTreeMountResult = PanelTreeController.mount({
      container: target,
      nodes: buildNodes(),
      selectedId: activeId,
      searchPlaceholder: "Layout ara…",
      emptyText: "Layout yok — toolbar'dan ekleyin",
      emptyFilteredText: "Eşleşen layout yok",
      expandAllByDefault: true,
      draggable: false,
      matchQuery: (node, query) => {
        if (node.data?.kind === "folder") {
          const hay = [node.id, node.label, node.data.section]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(query);
        }
        const layout = allLayouts.find((entry) => entry.id === node.id);
        if (!layout) {
          return [node.id, node.label]
            .join(" ")
            .toLowerCase()
            .includes(query);
        }
        return layoutMatchesQuery(layout, query);
      },
      onSelect: (id, node) => {
        if (node.data?.kind === "folder" || isSectionPanelId(id)) {
          return;
        }
        activeId = id as ID;
        options.onSelect?.(activeId);
        options.onDesign?.(activeId);
      },
    });

    return {
      root: tree.root,
      update(layouts?, nextActiveId?) {
        allLayouts =
          layouts ??
          filterOutDisabledExtensionContent(
            options.editor.getProject().layouts,
            options.editor.getProject(),
          );
        if (nextActiveId !== undefined) activeId = nextActiveId;
        tree.update({
          nodes: buildNodes(),
          selectedId: activeId,
        });
      },
      destroy() {
        tree.destroy();
      },
    };
  }
}
