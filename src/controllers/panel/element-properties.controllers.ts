/**
 * @fileoverview Seçili element özellikleri paneli
 * @module panel/element-properties
 */
import type Editor from "../editor/editor.controllers";
import { ElementSchemaController } from "../html/element-schema.controllers";
import { getElementId } from "../editor/element-tree";
import {
  getAssetTypesForAttributePath,
  resolveAssetUrl,
} from "../asset/media-asset.helpers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import {
  PropertyFormController,
  type PropertyFormMountResult,
} from "../ui/property-form/property-form.controllers";

export const ELEMENT_PROPERTIES_ROOT_CLASS = "wm-element-properties-root" as const;
export const ELEMENT_PROPERTIES_HEADER_CLASS = "wm-element-properties-header" as const;
export const ELEMENT_PROPERTIES_ACTIONS_CLASS = "wm-element-properties-actions" as const;
export const ELEMENT_PROPERTIES_STYLES_ID = "wm-element-properties-styles" as const;

const ELEMENT_PROPERTIES_CSS = `
.${ELEMENT_PROPERTIES_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden;
}
.${ELEMENT_PROPERTIES_HEADER_CLASS} {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border-bottom: 1px solid var(--color-border, #eee);
  flex-shrink: 0;
}
.wm-element-properties-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--color-text, #222);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.wm-element-properties-subtitle {
  margin: 0.125rem 0 0;
  font-size: 0.6875rem;
  color: var(--color-textMuted, #888);
  font-family: ui-monospace, monospace;
}
.${ELEMENT_PROPERTIES_ACTIONS_CLASS} {
  display: flex;
  gap: 0.375rem;
}
.wm-element-delete-btn {
  border: 1px solid color-mix(in srgb, var(--color-error, #dc2626) 35%, transparent);
  background: color-mix(in srgb, var(--color-error, #dc2626) 8%, var(--color-background, #fff));
  color: var(--color-error, #b33);
  border-radius: 5px;
  padding: 0.3125rem 0.625rem;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}
.wm-element-delete-btn:hover {
  background: color-mix(in srgb, var(--color-error, #dc2626) 14%, var(--color-background, #fff));
}
.wm-element-promote-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--color-border, #eee);
  flex-shrink: 0;
}
.wm-element-promote-btn {
  flex: 1 1 auto;
  min-width: 7rem;
  border: 1px solid var(--color-border, #ddd);
  background: var(--color-background, #fff);
  color: var(--color-text, #222);
  border-radius: 5px;
  padding: 0.375rem 0.5rem;
  font-size: 0.6875rem;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
}
.wm-element-promote-btn:hover {
  border-color: var(--color-primary, #6366f1);
  color: var(--color-primary, #6366f1);
  background: color-mix(in srgb, var(--color-primary, #6366f1) 6%, var(--color-background, #fff));
}
.wm-element-properties-body {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
}
`;

export interface ElementPropertiesMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
}

export interface ElementPropertiesMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  destroy(): void;
}

function ensureStyles(doc: Document): void {
  if (doc.getElementById(ELEMENT_PROPERTIES_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = ELEMENT_PROPERTIES_STYLES_ID;
  style.textContent = ELEMENT_PROPERTIES_CSS;
  doc.head.appendChild(style);
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function formatTitle(tag: string, elementId?: string): { title: string; subtitle: string } {
  const shortId = elementId ? elementId.slice(-8) : "—";
  return {
    title: tag.toUpperCase(),
    subtitle: elementId ? `${elementId}` : shortId,
  };
}

export namespace ElementPropertiesController {
  export function mount(
    options: ElementPropertiesMountOptions,
  ): ElementPropertiesMountResult {
    const doc = options.container.ownerDocument;
    ensureStyles(doc);

    const target = resolveMountTarget(options.container);
    const root = doc.createElement("div");
    root.className = ELEMENT_PROPERTIES_ROOT_CLASS;
    target.appendChild(root);

    const header = doc.createElement("div");
    header.className = ELEMENT_PROPERTIES_HEADER_CLASS;

    const titleWrap = doc.createElement("div");
    const titleEl = doc.createElement("p");
    titleEl.className = "wm-element-properties-title";
    const subtitleEl = doc.createElement("p");
    subtitleEl.className = "wm-element-properties-subtitle";
    titleWrap.append(titleEl, subtitleEl);

    const actions = doc.createElement("div");
    actions.className = ELEMENT_PROPERTIES_ACTIONS_CLASS;

    const deleteBtn = doc.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "wm-element-delete-btn";
    deleteBtn.textContent = "Sil";
    deleteBtn.addEventListener("click", () => {
      options.editor.deleteElement();
    });
    actions.appendChild(deleteBtn);

    header.append(titleWrap, actions);

    const promoteBar = doc.createElement("div");
    promoteBar.className = "wm-element-promote-bar";
    promoteBar.hidden = true;

    const saveAsComponentBtn = doc.createElement("button");
    saveAsComponentBtn.type = "button";
    saveAsComponentBtn.className = "wm-element-promote-btn";
    saveAsComponentBtn.textContent = "Component yap";
    saveAsComponentBtn.addEventListener("click", () => {
      options.editor.promptSaveSelectionAsComponent();
    });

    const saveAsLayoutBtn = doc.createElement("button");
    saveAsLayoutBtn.type = "button";
    saveAsLayoutBtn.className = "wm-element-promote-btn";
    saveAsLayoutBtn.textContent = "Layout yap";
    saveAsLayoutBtn.addEventListener("click", () => {
      options.editor.promptSaveSelectionAsLayout();
    });

    promoteBar.append(saveAsComponentBtn, saveAsLayoutBtn);

    const body = doc.createElement("div");
    body.className = "wm-element-properties-body";

    root.append(header, promoteBar, body);

    let formMount: PropertyFormMountResult | undefined;
    let activeElementId: string | undefined;

    const render = () => {
      const element = options.editor.getSelectedElement();
      if (!element) {
        activeElementId = undefined;
        promoteBar.hidden = true;
        formMount?.destroy();
        formMount = undefined;
        body.replaceChildren();
        return;
      }

      promoteBar.hidden = false;

      const elementId = getElementId(element);
      const fields = ElementSchemaController.buildFieldsForElement(element);
      const values = ElementSchemaController.getValuesForElement(element, fields);
      const { title, subtitle } = formatTitle(String(element.tag), elementId);

      titleEl.textContent = title;
      const isLayoutPart = elementId?.startsWith("lyt-");
      subtitleEl.textContent = isLayoutPart
        ? `${subtitle} · layout (tüm sayfalarda)`
        : subtitle;

      const onChange = (path: string, value: unknown) => {
        const patch = ElementSchemaController.buildPatchFromPath(path, value);
        options.editor.updateSelectedElement(patch);
      };

      const onAssetPick = (path: string) => {
        const current = options.editor.getSelectedElement();
        if (!current) return;

        const tag = String(current.tag).toLowerCase();
        options.editor.openAssetPicker({
          types: getAssetTypesForAttributePath(tag, path),
          onSelect: (assetId) => {
            const asset = options.editor.getAsset(assetId);
            const url = asset ? resolveAssetUrl(asset) : undefined;
            if (!url) return;
            onChange(path, url);
          },
        });
      };

      if (!formMount || elementId !== activeElementId) {
        formMount?.destroy();
        body.replaceChildren();
        formMount = PropertyFormController.mount({
          container: body,
          fields,
          values,
          onChange,
          onAssetPick,
        });
        activeElementId = elementId;
        return;
      }

      formMount.update(fields, values);
    };

    render();

    return {
      root,
      refresh: render,
      destroy() {
        formMount?.destroy();
        root.remove();
      },
    };
  }
}
