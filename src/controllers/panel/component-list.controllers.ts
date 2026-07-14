/**
 * @fileoverview Component yöneticisi — Sayfalar paneli gibi ağaç görünümü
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
import {
  PANEL_LIST_ROOT_CLASS,
  PANEL_LIST_TOOLBAR_CLASS,
  PANEL_LIST_SEARCH_CLASS,
  PANEL_LIST_EMPTY_CLASS,
} from "./panel-list.base";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { filterOutDisabledExtensionContent } from "../extension/extension-content-visibility.helpers";

export const COMPONENT_TREE_CLASS = "wm-component-tree" as const;

const ICON_CHEVRON = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_FOLDER = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.75 3.5A1.25 1.25 0 0 1 3 2.25h3.1L7.4 4H13a1.25 1.25 0 0 1 1.25 1.25v7.5A1.25 1.25 0 0 1 13 14H3a1.25 1.25 0 0 1-1.25-1.25V3.5z" fill="currentColor" opacity="0.92"/></svg>`;
const ICON_COMPONENT = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.75 13.25 4.75v6.5L8 14.25 2.75 11.25v-6.5L8 1.75z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M8 8.25 13.25 4.75M8 8.25 2.75 4.75M8 8.25v6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
const ICON_EDIT = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2l3 3-8 8H3v-3l8-8z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export interface ComponentListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (componentId: ID) => void;
  /**
   * Klasör satırına tıklanınca — yeni component formu için bağlam.
   * `clearSelection: true` iken aktif component seçimi temizlenir (klasör odaklı).
   */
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

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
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

type SourceFilter = "all" | "project" | `ext:${string}`;

function resolveComponentSource(
  component: Component,
  extensions: readonly { readonly id: string; readonly name: string }[],
): { readonly kind: "project" | "extension"; readonly label: string; readonly extensionId?: string } {
  const extId = component.extensionId?.trim();
  if (!extId) {
    return { kind: "project", label: "Proje" };
  }
  const match = extensions.find((e) => e.id === extId);
  return {
    kind: "extension",
    label: match?.name ?? extId,
    extensionId: extId,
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
    /** Kapalı gruplar — varsayılan açık */
    const collapsedGroups = new Set<string>();

    const root = doc.createElement("div");
    root.className = `${PANEL_LIST_ROOT_CLASS} wm-component-list-root`;

    const toolbar = doc.createElement("div");
    toolbar.className = PANEL_LIST_TOOLBAR_CLASS;

    const searchInput = doc.createElement("input");
    searchInput.type = "search";
    searchInput.className = PANEL_LIST_SEARCH_CLASS;
    searchInput.placeholder = "Component ara…";
    toolbar.appendChild(searchInput);

    const sourceFilterSelect = doc.createElement("select");
    sourceFilterSelect.className = "wm-component-source-filter";
    sourceFilterSelect.title = "Kaynak filtresi — Proje veya kurulu eklenti";
    sourceFilterSelect.setAttribute("aria-label", "Component kaynağı");
    toolbar.appendChild(sourceFilterSelect);

    const tree = doc.createElement("ul");
    tree.className = `wm-page-tree ${COMPONENT_TREE_CLASS}`;
    tree.setAttribute("role", "tree");

    root.append(toolbar, tree);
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
      const hasExtContent = allComponents.some((c) => Boolean(c.extensionId?.trim()));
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
        const count = allComponents.filter((c) => c.extensionId === ext.id).length;
        if (count === 0) continue;
        addOption(`ext:${ext.id}`, `${ext.name} (${count})`);
      }

      // Orphan extensionId (uninstall + keepContent)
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

    const selectComponent = (componentId: ID, openDesign = false) => {
      activeId = componentId;
      const component = allComponents.find((c) => c.id === componentId);
      if (component) focusSection(resolveComponentListSection(component));
      options.onSelect?.(componentId);
      if (openDesign) options.onDesign?.(componentId);
      onSearchInput();
    };

    const renderComponentRow = (component: Component): HTMLLIElement => {
      const item = doc.createElement("li");
      item.className = "wm-page-tree-node";
      item.dataset.componentId = component.id;
      item.setAttribute("role", "treeitem");

      const row = doc.createElement("div");
      row.className = "wm-page-tree-row";
      if (component.id === activeId) {
        row.classList.add("is-active");
      }

      const icon = doc.createElement("span");
      icon.className = "wm-page-tree-icon is-component";
      icon.innerHTML = ICON_COMPONENT;

      const source = resolveComponentSource(component, listExtensions());
      const label = doc.createElement("button");
      label.type = "button";
      label.className = "wm-page-tree-label";
      label.title = `${component.name} · ${getElementCategoryLabel(component.category)} · ${source.label}`;

      const name = doc.createElement("span");
      name.className = "wm-page-tree-name";
      name.textContent = component.name;

      const meta = doc.createElement("span");
      meta.className = "wm-page-tree-route";
      meta.textContent = getElementCategoryLabel(component.category);

      const sourceChip = doc.createElement("span");
      sourceChip.className = `wm-component-source is-${source.kind}`;
      sourceChip.textContent = source.label;
      if (source.extensionId) {
        sourceChip.title = source.extensionId;
      }

      label.append(name, meta, sourceChip);
      label.addEventListener("click", () => {
        selectComponent(component.id, false);
      });
      label.addEventListener("dblclick", () => {
        selectComponent(component.id, true);
      });

      const actions = doc.createElement("div");
      actions.className = "wm-page-tree-actions";
      const designBtn = doc.createElement("button");
      designBtn.type = "button";
      designBtn.className = "wm-page-tree-action-btn";
      designBtn.title = "Tasarımı düzenle";
      designBtn.innerHTML = ICON_EDIT;
      designBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        selectComponent(component.id, true);
      });
      actions.appendChild(designBtn);

      row.append(icon, label, actions);
      item.appendChild(row);
      return item;
    };

    const renderGroup = (
      groupTitle: string,
      sectionItems: readonly Component[],
    ): HTMLLIElement => {
      const isOpen = !collapsedGroups.has(groupTitle);
      const folder = doc.createElement("li");
      folder.className = "wm-page-tree-folder wm-page-tree-node";
      folder.classList.toggle("is-open", isOpen);
      folder.dataset.group = groupTitle;
      folder.setAttribute("role", "treeitem");
      folder.setAttribute("aria-expanded", String(isOpen));

      const row = doc.createElement("div");
      row.className = "wm-page-tree-row";
      if (sectionItems.some((c) => c.id === activeId)) {
        row.classList.add("has-active-child");
      }
      if (focusedSection === groupTitle && !sectionItems.some((c) => c.id === activeId)) {
        row.classList.add("is-active");
      }

      const chevron = doc.createElement("button");
      chevron.type = "button";
      chevron.className = "wm-page-tree-chevron";
      chevron.title = isOpen ? "Daralt" : "Genişlet";
      chevron.innerHTML = ICON_CHEVRON;
      chevron.addEventListener("click", (event) => {
        event.stopPropagation();
        if (collapsedGroups.has(groupTitle)) collapsedGroups.delete(groupTitle);
        else collapsedGroups.add(groupTitle);
        onSearchInput();
      });

      const icon = doc.createElement("span");
      icon.className = "wm-page-tree-icon is-folder";
      icon.innerHTML = ICON_FOLDER;

      const label = doc.createElement("button");
      label.type = "button";
      label.className = "wm-page-tree-label";
      label.addEventListener("click", () => {
        focusSection(groupTitle, true);
        if (collapsedGroups.has(groupTitle)) collapsedGroups.delete(groupTitle);
        else collapsedGroups.add(groupTitle);
        onSearchInput();
      });

      const name = doc.createElement("span");
      name.className = "wm-page-tree-name";
      name.textContent = groupTitle;

      const badge = doc.createElement("span");
      badge.className = "wm-page-tree-badge";
      badge.textContent = String(sectionItems.length);

      label.append(name, badge);
      row.append(chevron, icon, label);

      const children = doc.createElement("ul");
      children.className = "wm-page-tree-children";
      children.setAttribute("role", "group");
      for (const component of sectionItems) {
        children.appendChild(renderComponentRow(component));
      }

      folder.append(row, children);
      return folder;
    };

    const render = (components: readonly Component[]) => {
      tree.replaceChildren();

      if (components.length === 0) {
        const empty = doc.createElement("li");
        empty.className = PANEL_LIST_EMPTY_CLASS;
        empty.textContent = "Component yok";
        tree.appendChild(empty);
        return;
      }

      const groups = groupComponents(components);
      // Arama sırasında tüm grupları açık tut
      const searching = searchInput.value.trim().length > 0;

      for (const [sectionTitle, sectionItems] of groups) {
        if (searching) collapsedGroups.delete(sectionTitle);
        tree.appendChild(renderGroup(sectionTitle, sectionItems));
      }
    };

    const onSearchInput = () => {
      rebuildSourceFilterOptions();
      const query = searchInput.value.trim().toLowerCase();
      const filtered = allComponents.filter((component) => {
        if (!matchesSourceFilter(component, sourceFilter)) return false;
        if (!query) return true;
        return componentMatchesQuery(component, query);
      });
      render(filtered);
    };

    searchInput.addEventListener("input", onSearchInput);
    sourceFilterSelect.addEventListener("change", () => {
      sourceFilter = sourceFilterSelect.value as SourceFilter;
      onSearchInput();
    });
    onSearchInput();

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
        onSearchInput();
      },
      destroy() {
        searchInput.removeEventListener("input", onSearchInput);
        root.remove();
      },
    };
  }
}
