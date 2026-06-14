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
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import {
  PropertyFormController,
  type PropertyFormMountResult,
} from "../ui/property-form/property-form.controllers";

export const ELEMENT_PROPERTIES_ROOT_CLASS = "wm-element-properties-root" as const;
export const ELEMENT_PROPERTIES_HEADER_CLASS = "wm-element-properties-header" as const;
export const ELEMENT_PROPERTIES_ACTIONS_CLASS = "wm-element-properties-actions" as const;
export const ELEMENT_PROPERTIES_STYLES_ID = "wm-element-properties-styles" as const;


export interface ElementPropertiesMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
}

export interface ElementPropertiesMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  destroy(): void;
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
    ensureWebmodulesStyles(doc);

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
