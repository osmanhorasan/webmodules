/**
 * @fileoverview Blocks (palette) panel mount
 * @module panel/blocks
 */
import type { ID } from "../../modules/common/index";
import type { ElementCategory } from "../../modules/element/index";
import { ELEMENT_CATEGORY_LABELS } from "../../modules/component/component-category.registry";
import type { BlockDefinition, BlockLibrary } from "../../modules/block/index";
import { BlockControllers } from "../block/block.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { getMessages } from "../../i18n";

export const BLOCKS_ROOT_CLASS = "wm-blocks-root" as const;
export const BLOCKS_LIST_CLASS = "wm-blocks-list" as const;
export const BLOCKS_SECTION_CLASS = "wm-blocks-section" as const;
export const BLOCKS_ITEM_CLASS = "wm-block-item" as const;
export const BLOCKS_STYLES_ID = "wm-blocks-styles" as const;

const CATEGORY_LABELS = ELEMENT_CATEGORY_LABELS;

type SourceFilter = "all" | "builtin" | "project" | `ext:${string}`;
type SourceKey = Exclude<SourceFilter, "all">;

type ExtensionRef = { readonly id: string; readonly name: string };

type BlockSource = {
  readonly key: SourceKey;
  readonly kind: "builtin" | "project" | "extension";
  readonly label: string;
  readonly extensionId?: string;
};

export interface BlocksMountOptions {
  readonly container: HTMLElement;
  readonly library: BlockLibrary;
  readonly onInsert: (blockId: ID) => void;
  readonly onDragStart: (blockId: ID) => void;
  /** Kurulu eklenti adları — kaynak bölüm başlıkları / filtre */
  readonly listExtensions?: () => readonly ExtensionRef[];
}

export interface BlocksMountResult {
  readonly root: HTMLElement;
  update(library: BlockLibrary): void;
  destroy(): void;
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) {
    return body;
  }
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) {
    return container;
  }
  return container;
}

function getBlockIcon(definition: BlockDefinition): string {
  if (definition.icon) return definition.icon.slice(0, 2).toUpperCase();
  return definition.label.slice(0, 1).toUpperCase();
}

function resolveBlockSource(
  definition: BlockDefinition,
  extensions: readonly ExtensionRef[],
): BlockSource {
  const extId = definition.extensionId?.trim();
  if (extId) {
    const match = extensions.find((e) => e.id === extId);
    return {
      key: `ext:${extId}`,
      kind: "extension",
      label: match?.name ?? extId,
      extensionId: extId,
    };
  }
  const t = getMessages().blocks;
  if (definition.sourceType === "component") {
    return { key: "project", kind: "project", label: t.sourceProject };
  }
  return { key: "builtin", kind: "builtin", label: t.sourceBuiltin };
}

function matchesSourceFilter(
  definition: BlockDefinition,
  filter: SourceFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "builtin") {
    return !definition.extensionId?.trim() && definition.sourceType === "html";
  }
  if (filter === "project") {
    return (
      !definition.extensionId?.trim() && definition.sourceType === "component"
    );
  }
  return definition.extensionId === filter.slice(4);
}

function sourceSortRank(key: string): number {
  if (key === "builtin") return 0;
  if (key === "project") return 1;
  return 2;
}

function groupBySourceThenCategory(
  definitions: readonly BlockDefinition[],
  extensions: readonly ExtensionRef[],
): Array<{
  readonly source: BlockSource;
  readonly categories: Array<{
    readonly category: ElementCategory;
    readonly items: BlockDefinition[];
  }>;
}> {
  const bySource = new Map<
    string,
    { source: BlockSource; byCategory: Map<ElementCategory, BlockDefinition[]> }
  >();

  for (const def of definitions) {
    const source = resolveBlockSource(def, extensions);
    let bucket = bySource.get(source.key);
    if (!bucket) {
      bucket = { source, byCategory: new Map() };
      bySource.set(source.key, bucket);
    }
    const catItems = bucket.byCategory.get(def.category) ?? [];
    catItems.push(def);
    bucket.byCategory.set(def.category, catItems);
  }

  return [...bySource.values()]
    .sort((a, b) => {
      const rankDiff =
        sourceSortRank(a.source.key) - sourceSortRank(b.source.key);
      if (rankDiff !== 0) return rankDiff;
      return a.source.label.localeCompare(b.source.label, "tr");
    })
    .map(({ source, byCategory }) => ({
      source,
      categories: [...byCategory.entries()].map(([category, items]) => ({
        category,
        items,
      })),
    }));
}

function bindBlockButton(
  button: HTMLButtonElement,
  def: BlockDefinition,
  onInsert: (blockId: ID) => void,
  onDragStart: (blockId: ID) => void,
): void {
  let dragActive = false;

  button.addEventListener("dragstart", (event) => {
    dragActive = true;
    event.dataTransfer?.setData("text/plain", def.id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "copy";
    }
    onDragStart(def.id);
  });

  button.addEventListener("dragend", () => {
    window.setTimeout(() => {
      dragActive = false;
    }, 0);
  });

  button.addEventListener("click", () => {
    if (dragActive) return;
    onInsert(def.id);
  });
}

function renderLibrary(
  list: HTMLElement,
  library: BlockLibrary,
  onInsert: (blockId: ID) => void,
  onDragStart: (blockId: ID) => void,
  extensions: readonly ExtensionRef[],
  sourceFilter: SourceFilter,
): void {
  list.replaceChildren();
  const definitions = BlockControllers.getDefinitions(library).filter((def) =>
    matchesSourceFilter(def, sourceFilter),
  );

  const doc = list.ownerDocument;

  if (definitions.length === 0) {
    const empty = doc.createElement("p");
    empty.className = "wm-blocks-empty";
    const t = getMessages().blocks;
    empty.textContent =
      sourceFilter === "all" ? t.emptyAll : t.emptyFiltered;
    list.appendChild(empty);
    return;
  }

  const groups = groupBySourceThenCategory(definitions, extensions);
  const showSourceHeaders = groups.length > 1 || sourceFilter === "all";

  for (const group of groups) {
    const sourceEl = doc.createElement("section");
    sourceEl.className = `wm-blocks-source is-${group.source.kind}`;
    sourceEl.dataset.sourceKey = group.source.key;

    if (showSourceHeaders) {
      const sourceTitle = doc.createElement("h2");
      sourceTitle.className = "wm-blocks-source-title";
      sourceTitle.textContent = group.source.label;
      if (group.source.extensionId) {
        sourceTitle.title = group.source.extensionId;
      }
      const count = doc.createElement("span");
      count.className = "wm-blocks-source-count";
      count.textContent = String(
        group.categories.reduce((n, c) => n + c.items.length, 0),
      );
      sourceTitle.appendChild(count);
      sourceEl.appendChild(sourceTitle);
    }

    for (const { category, items } of group.categories) {
      const section = doc.createElement("section");
      section.className = BLOCKS_SECTION_CLASS;

      const title = doc.createElement("h3");
      title.className = "wm-blocks-section-title";
      title.textContent = CATEGORY_LABELS[category] ?? category;
      section.appendChild(title);

      const itemsWrap = doc.createElement("div");
      itemsWrap.className = "wm-blocks-section-items";

      for (const def of items) {
        const button = doc.createElement("button");
        button.type = "button";
        button.className = BLOCKS_ITEM_CLASS;
        button.draggable = true;
        button.dataset.blockId = def.id;
        button.title = def.description ?? def.label;

        const icon = doc.createElement("span");
        icon.className = "wm-block-icon";
        if (def.palettePreview?.length) {
          icon.classList.add("wm-block-palette-preview");
          for (const ratio of def.palettePreview) {
            const col = doc.createElement("span");
            col.className = "wm-block-palette-col";
            col.style.flex = `${ratio} 1 0`;
            icon.appendChild(col);
          }
        } else {
          icon.textContent = getBlockIcon(def);
        }

        const label = doc.createElement("span");
        label.className = "wm-block-label";
        label.textContent = def.label;

        button.append(icon, label);
        bindBlockButton(button, def, onInsert, onDragStart);
        itemsWrap.appendChild(button);
      }

      section.appendChild(itemsWrap);
      sourceEl.appendChild(section);
    }

    list.appendChild(sourceEl);
  }
}

export namespace BlocksController {
  export function mount(options: BlocksMountOptions): BlocksMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const target = resolveMountTarget(options.container);
    const root = doc.createElement("div");
    root.className = BLOCKS_ROOT_CLASS;

    const toolbar = doc.createElement("div");
    toolbar.className = "wm-blocks-toolbar";

    const sourceFilterSelect = doc.createElement("select");
    sourceFilterSelect.className = "wm-component-source-filter";
    const tBlocks = () => getMessages().blocks;
    sourceFilterSelect.title = tBlocks().filterTitle;
    sourceFilterSelect.setAttribute("aria-label", tBlocks().filterAria);
    toolbar.appendChild(sourceFilterSelect);

    const list = doc.createElement("div");
    list.className = BLOCKS_LIST_CLASS;
    root.append(toolbar, list);
    target.appendChild(root);

    const onInsert = options.onInsert;
    const onDragStart = options.onDragStart;

    let currentLibrary = options.library;
    let sourceFilter: SourceFilter = "all";

    const listExtensions = () => {
      try {
        return options.listExtensions?.() ?? [];
      } catch {
        return [];
      }
    };

    const rebuildSourceFilterOptions = () => {
      const previous = sourceFilter;
      const definitions = BlockControllers.getDefinitions(currentLibrary);
      const extensions = listExtensions();
      const hasBuiltin = definitions.some(
        (d) => !d.extensionId?.trim() && d.sourceType === "html",
      );
      const hasProject = definitions.some(
        (d) => !d.extensionId?.trim() && d.sourceType === "component",
      );
      const extIdsInLibrary = new Set(
        definitions
          .map((d) => d.extensionId?.trim())
          .filter((id): id is string => Boolean(id)),
      );
      const hasExtContent = extIdsInLibrary.size > 0;

      sourceFilterSelect.replaceChildren();
      const addOption = (value: string, label: string) => {
        const opt = doc.createElement("option");
        opt.value = value;
        opt.textContent = label;
        sourceFilterSelect.appendChild(opt);
      };

      const labels = tBlocks();
      addOption("all", labels.filterAll);
      if (hasBuiltin) addOption("builtin", labels.filterBuiltin);
      if (hasProject) addOption("project", labels.filterProject);
      for (const ext of extensions) {
        if (!extIdsInLibrary.has(ext.id)) continue;
        addOption(`ext:${ext.id}`, ext.name);
      }
      for (const orphanId of extIdsInLibrary) {
        if (extensions.some((e) => e.id === orphanId)) continue;
        addOption(`ext:${orphanId}`, orphanId);
      }

      toolbar.hidden = !hasExtContent && !hasProject;
      if (
        previous !== "all" &&
        ![...sourceFilterSelect.options].some((o) => o.value === previous)
      ) {
        sourceFilter = "all";
      } else {
        sourceFilter = previous;
      }
      sourceFilterSelect.value = sourceFilter;
    };

    const paint = () => {
      rebuildSourceFilterOptions();
      renderLibrary(
        list,
        currentLibrary,
        onInsert,
        onDragStart,
        listExtensions(),
        sourceFilter,
      );
    };

    sourceFilterSelect.addEventListener("change", () => {
      sourceFilter = sourceFilterSelect.value as SourceFilter;
      renderLibrary(
        list,
        currentLibrary,
        onInsert,
        onDragStart,
        listExtensions(),
        sourceFilter,
      );
    });

    paint();

    return {
      root,
      update(library: BlockLibrary) {
        currentLibrary = library;
        paint();
      },
      destroy() {
        root.remove();
      },
    };
  }
}
