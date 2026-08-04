/**
 * @fileoverview Component listesi — ortak PanelTree (Sayfalar görünümü)
 * @module panel/component-list
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import {
  getElementCategoryLabel,
  resolveComponentListSection,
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

export const COMPONENT_TREE_CLASS = "wm-panel-tree-list" as const;
export const COMPONENT_LIST_ROOT_CLASS = "wm-component-list-root" as const;

const SECTION_ID_PREFIX = "comp-section:" as const;

const ICON_COMPONENT = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.75 13.25 4.75v6.5L8 14.25 2.75 11.25v-6.5L8 1.75z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M8 8.25 13.25 4.75M8 8.25 2.75 4.75M8 8.25v6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;

export interface ComponentListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (componentId: ID) => void;
  readonly onFocusSection?: (
    sectionTitle: string,
    options?: { readonly clearSelection?: boolean },
  ) => void;
  readonly onDesign?: (componentId: ID) => void;
}

export interface ComponentListMountResult {
  readonly root: HTMLElement;
  update(components?: readonly Component[], activeId?: ID): void;
  destroy(): void;
}

type SourceFilter = "all" | "project" | `ext:${string}`;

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

function sectionTitleFromId(id: string): string {
  return id.slice(SECTION_ID_PREFIX.length);
}

function componentMatchesQuery(component: Component, query: string): boolean {
  const haystack = [
    component.name,
    component.group,
    component.category,
    getElementCategoryLabel(component.category),
    component.extensionId,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function resolveComponentSource(
  component: Component,
  extensions: readonly { readonly id: string; readonly name: string }[],
): { readonly kind: "project" | "extension"; readonly label: string } {
  const extId = component.extensionId?.trim();
  if (!extId) {
    return { kind: "project", label: "Proje" };
  }
  const match = extensions.find((e) => e.id === extId);
  return {
    kind: "extension",
    label: match?.name ?? extId,
  };
}

function matchesSourceFilter(
  component: Component,
  filter: SourceFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "project") return !component.extensionId?.trim();
  const extId = filter.slice(4);
  return component.extensionId === extId;
}

function groupComponents(
  components: readonly Component[],
): Map<string, Component[]> {
  const sections = new Map<string, Component[]>();
  for (const component of components) {
    const key = resolveComponentListSection(component);
    const items = sections.get(key) ?? [];
    items.push(component);
    sections.set(key, items);
  }
  for (const [, items] of sections) {
    items.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }
  return new Map(
    [...sections.entries()].sort(([a], [b]) => a.localeCompare(b, "tr")),
  );
}

function buildComponentTreeNodes(
  components: readonly Component[],
  extensions: readonly { readonly id: string; readonly name: string }[],
): PanelTreeNode[] {
  const groups = groupComponents(components);
  const nodes: PanelTreeNode[] = [];

  for (const [sectionTitle, sectionItems] of groups) {
    const children = sectionItems.map((component) => {
      const source = resolveComponentSource(component, extensions);
      const category = getElementCategoryLabel(component.category);
      return {
        id: component.id,
        label: component.name,
        title: `${component.name} · ${category} · ${source.label}`,
        iconHtml: ICON_COMPONENT,
        data: {
          kind: "component",
          section: sectionTitle,
          category,
          source: source.label,
        },
      } satisfies PanelTreeNode;
    });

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

export namespace ComponentListController {
  export function mount(
    options: ComponentListMountOptions,
  ): ComponentListMountResult {
    const target = resolveMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureWebmodulesStyles(doc);

    let activeId: ID | undefined;
    let focusedSection: string | undefined;
    let sourceFilter: SourceFilter = "all";
    let allComponents: readonly Component[] =
      filterOutDisabledExtensionContent(
        options.editor.getProject().components,
        options.editor.getProject(),
      );

    const root = doc.createElement("div");
    root.className = COMPONENT_LIST_ROOT_CLASS;

    const sourceFilterSelect = doc.createElement("select");
    sourceFilterSelect.className = "wm-component-source-filter";
    sourceFilterSelect.title = "Kaynak filtresi — Proje veya kurulu eklenti";
    sourceFilterSelect.setAttribute("aria-label", "Component kaynağı");
    root.appendChild(sourceFilterSelect);

    const treeHost = doc.createElement("div");
    treeHost.className = "wm-component-list-tree-host";
    root.appendChild(treeHost);
    target.replaceChildren(root);

    const listExtensions = () => {
      try {
        return options.editor.listExtensions() ?? [];
      } catch {
        return [];
      }
    };

    const rebuildSourceFilterOptions = () => {
      const previous = sourceFilter;
      const extensions = listExtensions();
      const hasExtContent = allComponents.some((c) =>
        Boolean(c.extensionId?.trim()),
      );
      sourceFilterSelect.replaceChildren();

      const addOption = (value: SourceFilter, label: string) => {
        const opt = doc.createElement("option");
        opt.value = value;
        opt.textContent = label;
        sourceFilterSelect.appendChild(opt);
      };

      addOption("all", "Tümü");
      addOption("project", "Proje");
      for (const ext of extensions) {
        const count = allComponents.filter((c) => c.extensionId === ext.id)
          .length;
        if (count === 0) continue;
        addOption(`ext:${ext.id}`, `${ext.name} (${count})`);
      }

      const known = new Set(extensions.map((e) => e.id));
      const orphans = new Set(
        allComponents
          .map((c) => c.extensionId?.trim())
          .filter(
            (id): id is string =>
              typeof id === "string" && id.length > 0 && !known.has(id),
          ),
      );
      for (const id of orphans) {
        addOption(`ext:${id}`, id);
      }

      sourceFilterSelect.hidden = !hasExtContent && extensions.length === 0;
      if (
        previous !== "all" &&
        previous !== "project" &&
        ![...sourceFilterSelect.options].some((o) => o.value === previous)
      ) {
        sourceFilter = "all";
      } else {
        sourceFilter = previous;
      }
      sourceFilterSelect.value = sourceFilter;
    };

    const filteredComponents = (): Component[] =>
      allComponents.filter((component) =>
        matchesSourceFilter(component, sourceFilter),
      );

    const resolveSelectedId = (): string | undefined => {
      if (activeId) return activeId;
      if (focusedSection) return sectionPanelId(focusedSection);
      return undefined;
    };

    const buildNodes = (): PanelTreeNode[] =>
      buildComponentTreeNodes(filteredComponents(), listExtensions());

    const focusSection = (
      sectionTitle: string,
      clearComponentSelection = false,
    ) => {
      focusedSection = sectionTitle;
      if (clearComponentSelection) {
        activeId = undefined;
      }
      options.onFocusSection?.(sectionTitle, {
        clearSelection: clearComponentSelection,
      });
    };

    const tree: PanelTreeMountResult = PanelTreeController.mount({
      container: treeHost,
      nodes: buildNodes(),
      selectedId: resolveSelectedId(),
      searchPlaceholder: "Component ara…",
      emptyText: "Component yok",
      emptyFilteredText: "Eşleşen component yok",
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
        const component = allComponents.find((c) => c.id === node.id);
        if (!component) {
          const hay = [node.id, node.label, node.meta, node.data?.source]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(query);
        }
        return componentMatchesQuery(component, query);
      },
      onSelect: (id, node) => {
        if (node.data?.kind === "folder" || isSectionPanelId(id)) {
          const title =
            node.data?.section ??
            (isSectionPanelId(id) ? sectionTitleFromId(id) : id);
          focusSection(title, true);
          tree.update({ selectedId: sectionPanelId(title) });
          return;
        }
        activeId = id as ID;
        const component = allComponents.find((c) => c.id === activeId);
        if (component) {
          focusSection(resolveComponentListSection(component));
        }
        options.onSelect?.(activeId);
      },
    });

    rebuildSourceFilterOptions();
    tree.update({
      nodes: buildNodes(),
      selectedId: resolveSelectedId(),
    });

    sourceFilterSelect.addEventListener("change", () => {
      sourceFilter = sourceFilterSelect.value as SourceFilter;
      tree.update({
        nodes: buildNodes(),
        selectedId: resolveSelectedId(),
      });
    });

    return {
      root,
      update(components?, nextActiveId?) {
        allComponents =
          components ??
          filterOutDisabledExtensionContent(
            options.editor.getProject().components,
            options.editor.getProject(),
          );
        if (nextActiveId !== undefined) activeId = nextActiveId;
        rebuildSourceFilterOptions();
        tree.update({
          nodes: buildNodes(),
          selectedId: resolveSelectedId(),
        });
      },
      destroy() {
        tree.destroy();
        root.remove();
      },
    };
  }
}
