/**
 * @fileoverview Medya kütüphanesi paneli
 * @module panel/asset-library
 */
import type { ID } from "../../modules/common/index";
import type { Asset, AssetType } from "../../modules/asset/index";
import type { AssetPickerOptions } from "../../modules/editor/editor.types";
import type Editor from "../editor/editor.controllers";
import { resolvePanelListMountTarget } from "./panel-list.base";

export const ASSET_LIBRARY_STYLES_ID = "wm-asset-library-styles" as const;
export const ASSET_LIBRARY_ROOT_CLASS = "wm-asset-library" as const;
export const ASSET_GRID_CLASS = "wm-asset-grid" as const;
export const ASSET_CARD_CLASS = "wm-asset-card" as const;
export const ASSET_CARD_ACTIVE_CLASS = "is-active" as const;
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

const CSS = `
.${ASSET_LIBRARY_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  height: 100%;
  flex: 1 1 0;
  box-sizing: border-box;
}
.wm-asset-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.5rem 0.625rem;
  border-bottom: 1px solid var(--color-border, #e5e5e5);
}
.wm-asset-filter-btn {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 999px;
  background: var(--color-background, #fff);
  font-size: 0.6875rem;
  cursor: pointer;
  color: var(--color-textMuted, #666);
}
.wm-asset-filter-btn.is-active {
  border-color: var(--color-primary, #6366f1);
  color: var(--color-primary, #6366f1);
  background: color-mix(in srgb, var(--color-primary, #6366f1) 10%, transparent);
}
.${ASSET_DROPZONE_CLASS} {
  margin: 0.5rem 0.625rem;
  padding: 0.75rem;
  border: 1px dashed var(--color-border, #ccc);
  border-radius: 8px;
  text-align: center;
  font-size: 0.75rem;
  color: var(--color-textMuted, #888);
  cursor: pointer;
}
.${ASSET_DROPZONE_CLASS}.is-dragover {
  border-color: var(--color-primary, #6366f1);
  background: color-mix(in srgb, var(--color-primary, #6366f1) 8%, transparent);
}
.${ASSET_GRID_CLASS} {
  flex: 1;
  min-height: 0;
  min-width: 0;
  width: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0.5rem 0.625rem;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.75rem, 1fr));
  gap: 0.5rem;
  align-content: start;
  box-sizing: border-box;
}
.${ASSET_CARD_CLASS} {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  background: var(--color-background, #fff);
  text-align: left;
  padding: 0;
  font: inherit;
  box-sizing: border-box;
}
.${ASSET_CARD_CLASS}.${ASSET_CARD_ACTIVE_CLASS} {
  border-color: var(--color-primary, #6366f1);
  box-shadow: 0 0 0 1px var(--color-primary, #6366f1);
}
.wm-asset-thumb {
  aspect-ratio: 1;
  background: var(--color-surface, #f3f4f6);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.wm-asset-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.wm-asset-meta {
  padding: 0.375rem 0.5rem;
}
.wm-asset-name {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text, #222);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wm-asset-type {
  font-size: 0.625rem;
  color: var(--color-textMuted, #888);
  text-transform: uppercase;
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(ASSET_LIBRARY_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = ASSET_LIBRARY_STYLES_ID;
  style.textContent = CSS;
  doc.head.appendChild(style);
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
    const target = resolvePanelListMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureStyles(doc);

    const root = doc.createElement("div");
    root.className = ASSET_LIBRARY_ROOT_CLASS;

    const filters = doc.createElement("div");
    filters.className = "wm-asset-filters";

    const dropzone = doc.createElement("div");
    dropzone.className = ASSET_DROPZONE_CLASS;
    dropzone.textContent = "Dosya sürükleyin veya tıklayın";

    const grid = doc.createElement("div");
    grid.className = ASSET_GRID_CLASS;
    if (options.gridColumns) {
      grid.style.gridTemplateColumns = `repeat(${options.gridColumns}, minmax(0, 1fr))`;
    }

    root.append(filters, dropzone, grid);
    target.appendChild(root);

    const visibleTypes = options.allowedTypes?.length
      ? ASSET_TYPES.filter((type) => options.allowedTypes!.includes(type))
      : [...ASSET_TYPES];

    let activeFilter: AssetType | "all" =
      visibleTypes.length === 1 ? visibleTypes[0]! : "all";
    let activeId: ID | undefined;

    const filterBtn = (label: string, value: AssetType | "all") => {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "wm-asset-filter-btn";
      btn.textContent = label;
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
      filterBtn("Tümü", "all");
    }
    for (const t of visibleTypes) {
      filterBtn(t, t);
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
      const assets = options.editor.getProject().assets ?? [];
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
        empty.style.gridColumn = "1 / -1";
        empty.style.textAlign = "center";
        empty.style.color = "var(--color-textMuted, #888)";
        empty.style.fontSize = "0.875rem";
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
        if (asset.type === "image" && asset.url) {
          const img = doc.createElement("img");
          img.src = asset.url;
          img.alt = asset.name;
          thumb.appendChild(img);
        } else {
          thumb.textContent = asset.type.slice(0, 2).toUpperCase();
        }

        const meta = doc.createElement("div");
        meta.className = "wm-asset-meta";
        const name = doc.createElement("div");
        name.className = "wm-asset-name";
        name.textContent = asset.name;
        const type = doc.createElement("div");
        type.className = "wm-asset-type";
        type.textContent = asset.type;
        meta.append(name, type);
        card.append(thumb, meta);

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
    "position:absolute;inset:0;z-index:1000;background:color-mix(in srgb,var(--color-background,#fff) 92%,transparent);display:flex;flex-direction:column;padding:1rem;";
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
