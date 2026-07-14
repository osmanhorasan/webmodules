/**
 * @fileoverview Medya kütüphanesi paneli
 * @module panel/asset-library
 */
import type { ID } from "../../modules/common/index";
import type { Asset, AssetType } from "../../modules/asset/index";
import type { AssetPickerOptions } from "../../modules/editor/editor.types";
import type Editor from "../editor/editor.controllers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { filterOutDisabledExtensionContent } from "../extension/extension-content-visibility.helpers";

export const ASSET_LIBRARY_STYLES_ID = "wm-asset-library-styles" as const;
export const ASSET_LIBRARY_ROOT_CLASS = "wm-asset-library" as const;
export const ASSET_GRID_CLASS = "wm-asset-grid" as const;
export const ASSET_CARD_CLASS = "wm-asset-card" as const;
export const ASSET_CARD_ACTIVE_CLASS = "wm-asset-is-active" as const;
export const ASSET_DROPZONE_CLASS = "wm-asset-dropzone" as const;

const ASSET_TYPES: readonly AssetType[] = [
  "image",
  "video",
  "audio",
  "style",
  "script",
  "font",
  "icon",
  "document",
  "other",
];

const ASSET_TYPE_LABELS: Record<AssetType | "all", string> = {
  all: "Tümü",
  image: "Görsel",
  video: "Video",
  audio: "Ses",
  style: "Stil",
  script: "Script",
  font: "Font",
  icon: "İkon",
  document: "Belge",
  other: "Diğer",
};

const ASSET_TYPE_ICONS: Record<AssetType | "all", string> = {
  all: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><rect x="9" y="9" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/></svg>`,
  image: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="5.5" cy="6.5" r="1.2" fill="currentColor"/><path d="M3.5 11.5l3-2.5 2.2 1.8L11.5 7 13.5 11.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  video: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3.5" width="9" height="9" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M11 6.5l3-1.75v6.5l-3-1.75V6.5z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>`,
  audio: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6.5v3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M6 5v6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M8.5 3.5v9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M11 6v4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M13.5 7.5v1" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  style: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4h10M3 8h7M3 12h10" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/><path d="M12.5 7.5l1.5 1.5-3 3H9v-2l3-3z" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>`,
  script: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 5L3 8l2.5 3M10.5 5L13 8l-2.5 3M9 4.5L7 11.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  font: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 13V4h3.2c1.65 0 2.55.85 2.55 2.15S8.85 8.3 7.2 8.3H6.2V13" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.2 6.4h.95c.75 0 1.15-.35 1.15-.95S7.9 4.5 7.15 4.5H6.2" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M11.5 13V9.5M10 11.25h3" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`,
  icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5l1.35 3.9h4.1l-3.3 2.4 1.25 3.9L8 10.3l-3.4 2.4 1.25-3.9-3.3-2.4h4.1L8 2.5z" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/></svg>`,
  document: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 1.75h4.6L12.25 5v8.25A1.25 1.25 0 0 1 11 14.5H4.5A1.25 1.25 0 0 1 3.25 13.25V3A1.25 1.25 0 0 1 4.5 1.75z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><path d="M9 2v3.25H12.25M6 8.5h4M6 11h4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`,
  other: `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="4" cy="8" r="1.1" fill="currentColor"/><circle cx="8" cy="8" r="1.1" fill="currentColor"/><circle cx="12" cy="8" r="1.1" fill="currentColor"/></svg>`,
};

const ICON_UPLOAD = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7M5.5 5 8 2.5 10.5 5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 11.5v1.25A1.25 1.25 0 0 0 4.25 14h7.5A1.25 1.25 0 0 0 13 12.75V11.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>`;
const ICON_CANVAS = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="3" width="11" height="10" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 6v4M6 8h4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
const ICON_GLOBAL_STYLE = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M2.5 8h11M8 2.5a8.5 8.5 0 0 1 0 11M8 2.5a8.5 8.5 0 0 0 0 11" fill="none" stroke="currentColor" stroke-width="1.05"/></svg>`;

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

function createCanvasActionButton(
  doc: Document,
  onClick: (event: MouseEvent) => void,
  title = "Canvas'a ekle",
): HTMLButtonElement {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "wm-asset-card-action-btn";
  button.title = title;
  button.innerHTML = ICON_CANVAS;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick(event);
  });
  return button;
}

function createGlobalStyleToggleButton(
  doc: Document,
  active: boolean,
  onClick: (event: MouseEvent) => void,
  labels?: { active: string; inactive: string },
): HTMLButtonElement {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "wm-asset-card-action-btn";
  button.title = active
    ? (labels?.active ?? "Proje geneli CSS (açık)")
    : (labels?.inactive ?? "Proje geneli CSS olarak uygula");
  button.setAttribute("aria-pressed", active ? "true" : "false");
  if (active) button.classList.add("is-active");
  button.innerHTML = ICON_GLOBAL_STYLE;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick(event);
  });
  return button;
}

export interface AssetLibraryMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly gridColumns?: number;
  readonly accept?: string;
  readonly allowedTypes?: readonly AssetType[];
  readonly onSelect?: (assetId: ID) => void;
}

export interface AssetLibraryMountResult {
  readonly root: HTMLElement;
  update(assets?: readonly Asset[], activeId?: ID): void;
  destroy(): void;
}

export namespace AssetLibraryController {
  export function mount(options: AssetLibraryMountOptions): AssetLibraryMountResult {
    const target = resolveMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureWebmodulesStyles(doc);

    const root = doc.createElement("div");
    root.className = ASSET_LIBRARY_ROOT_CLASS;

    const filtersScroll = doc.createElement("div");
    filtersScroll.className = "wm-asset-filters-scroll";
    const filters = doc.createElement("div");
    filters.className = "wm-asset-filters";
    filtersScroll.appendChild(filters);

    const dropzone = doc.createElement("div");
    dropzone.className = ASSET_DROPZONE_CLASS;
    dropzone.innerHTML = `<span class="wm-asset-dropzone-icon">${ICON_UPLOAD}</span><span>Dosya sürükleyin veya tıklayın</span>`;

    const main = doc.createElement("div");
    main.className = "wm-asset-main";

    const gridScroll = doc.createElement("div");
    gridScroll.className = "wm-asset-grid-scroll";
    const grid = doc.createElement("div");
    grid.className = ASSET_GRID_CLASS;
    if (options.gridColumns) {
      grid.style.gridTemplateColumns = `repeat(${options.gridColumns}, minmax(0, 1fr))`;
    }
    gridScroll.appendChild(grid);

    main.append(dropzone, gridScroll);
    root.append(filtersScroll, main);
    target.appendChild(root);

    const visibleTypes = options.allowedTypes?.length
      ? ASSET_TYPES.filter((type) => options.allowedTypes!.includes(type))
      : [...ASSET_TYPES];

    let activeFilter: AssetType | "all" =
      visibleTypes.length === 1 ? visibleTypes[0]! : "all";
    let activeId: ID | undefined;

    const filterBtn = (value: AssetType | "all") => {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "wm-asset-filter-btn";
      btn.title = ASSET_TYPE_LABELS[value];
      btn.setAttribute("aria-label", ASSET_TYPE_LABELS[value]);
      btn.innerHTML = ASSET_TYPE_ICONS[value];
      btn.dataset.filter = value;
      btn.addEventListener("click", () => {
        activeFilter = value;
        for (const b of filters.querySelectorAll(".wm-asset-filter-btn")) {
          b.classList.toggle("is-active", (b as HTMLElement).dataset.filter === value);
        }
        render();
      });
      if (value === activeFilter) btn.classList.add("is-active");
      filters.appendChild(btn);
    };

    if (visibleTypes.length > 1) {
      filterBtn("all");
    }
    for (const type of visibleTypes) {
      filterBtn(type);
    }

    const uploadFiles = async (files: FileList | File[]) => {
      for (const file of Array.from(files)) {
        await options.editor.uploadAsset(file);
      }
      render();
    };

    dropzone.addEventListener("click", () => {
      const input = doc.createElement("input");
      input.type = "file";
      input.multiple = true;
      if (options.accept) input.accept = options.accept;
      input.addEventListener("change", () => {
        if (input.files?.length) void uploadFiles(input.files);
      });
      input.click();
    });

    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
      if (e.dataTransfer?.files?.length) void uploadFiles(e.dataTransfer.files);
    });

    const render = () => {
      const assets = filterOutDisabledExtensionContent(
        options.editor.getProject().assets,
        options.editor.getProject(),
      );
      const pool = options.allowedTypes?.length
        ? assets.filter((asset) => options.allowedTypes!.includes(asset.type))
        : assets;
      const filtered =
        activeFilter === "all"
          ? pool
          : pool.filter((asset) => asset.type === activeFilter);

      grid.replaceChildren();
      if (filtered.length === 0) {
        const empty = doc.createElement("p");
        empty.className = "wm-asset-empty";
        empty.textContent = "Henüz medya yok";
        grid.appendChild(empty);
        return;
      }

      for (const asset of filtered) {
        const card = doc.createElement("button");
        card.type = "button";
        card.className = ASSET_CARD_CLASS;
        if (asset.id === activeId) card.classList.add(ASSET_CARD_ACTIVE_CLASS);

        const thumb = doc.createElement("div");
        thumb.className = "wm-asset-thumb";
        if ((asset.type === "image" || asset.type === "icon") && asset.url) {
          const img = doc.createElement("img");
          img.src = asset.url;
          img.alt = asset.name;
          thumb.appendChild(img);
        } else {
          const icon = doc.createElement("span");
          icon.className = "wm-asset-thumb-icon";
          icon.innerHTML = ASSET_TYPE_ICONS[asset.type];
          thumb.appendChild(icon);
        }

        const meta = doc.createElement("div");
        meta.className = "wm-asset-meta";
        const name = doc.createElement("div");
        name.className = "wm-asset-name";
        name.textContent = asset.name;
        const type = doc.createElement("div");
        type.className = "wm-asset-type";
        const isGlobalStyle =
          asset.type === "style" && options.editor.isAssetGlobalStyle(asset.id);
        const isGlobalScript =
          asset.type === "script" && options.editor.isAssetGlobalScript(asset.id);
        const isGlobal = isGlobalStyle || isGlobalScript;
        type.textContent = isGlobal
          ? `${ASSET_TYPE_LABELS[asset.type]} · Proje geneli`
          : ASSET_TYPE_LABELS[asset.type];
        meta.append(name, type);

        const actions = doc.createElement("span");
        actions.className = "wm-asset-card-actions";
        if (asset.type === "style") {
          actions.appendChild(
            createGlobalStyleToggleButton(doc, isGlobalStyle, () => {
              options.editor.setAssetGlobalStyle(asset.id, !isGlobalStyle);
              render();
            }),
          );
        }
        if (asset.type === "script") {
          actions.appendChild(
            createGlobalStyleToggleButton(
              doc,
              isGlobalScript,
              () => {
                options.editor.setAssetGlobalScript(asset.id, !isGlobalScript);
                render();
              },
              {
                active: "Proje geneli script (açık)",
                inactive: "Proje geneli script olarak uygula",
              },
            ),
          );
        }
        actions.appendChild(
          createCanvasActionButton(
            doc,
            () => {
              options.editor.insertAssetToPage(asset.id);
              render();
            },
            asset.type === "script" || asset.type === "style"
              ? "Projeye uygula"
              : "Canvas'a ekle",
          ),
        );

        card.append(thumb, meta, actions);

        card.addEventListener("click", () => {
          activeId = asset.id;
          options.onSelect?.(asset.id);
          options.editor.setInspectorContext({ type: "asset", id: asset.id });
          render();
        });

        grid.appendChild(card);
      }
    };

    render();

    return {
      root,
      update(_assets?, nextActiveId?) {
        if (nextActiveId !== undefined) activeId = nextActiveId;
        render();
      },
      destroy() {
        root.remove();
      },
    };
  }
}

export interface AssetPickerOverlayHandle {
  close(): void;
}

/** Global asset picker overlay */
export function openAssetPickerOverlay(
  editor: Editor,
  mountTarget: HTMLElement,
  options: AssetPickerOptions,
): AssetPickerOverlayHandle {
  const doc = mountTarget.ownerDocument;
  const overlay = doc.createElement("div");
  overlay.style.cssText =
    "position:absolute;inset:0;z-index:1000;background:color-mix(in srgb,var(--wm-color-bg) 92%,transparent);display:flex;flex-direction:column;padding:1rem;";
  const header = doc.createElement("div");
  header.style.cssText = "display:flex;justify-content:space-between;margin-bottom:0.5rem;";
  header.innerHTML = `<strong>Medya Seç</strong>`;
  const closeBtn = doc.createElement("button");
  closeBtn.type = "button";
  closeBtn.textContent = "Kapat";
  header.appendChild(closeBtn);
  const body = doc.createElement("div");
  body.style.flex = "1";
  body.style.minHeight = "0";
  overlay.append(header, body);
  mountTarget.appendChild(overlay);

  let closed = false;
  let libraryMount: AssetLibraryMountResult | undefined;

  const close = () => {
    if (closed) return;
    closed = true;
    libraryMount?.destroy();
    overlay.remove();
    options.onCancel?.();
  };

  closeBtn.addEventListener("click", close);

  libraryMount = AssetLibraryController.mount({
    container: body,
    editor,
    allowedTypes: options.types,
    onSelect: (id) => {
      options.onSelect(id);
      close();
    },
  });

  return { close };
}
