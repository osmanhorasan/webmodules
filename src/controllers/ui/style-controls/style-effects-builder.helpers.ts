/**
 * @fileoverview Box-shadow çoklu katman + filter/transition UI
 * @module ui/style-controls/effects-builder
 */
import type { Theme } from "../../../modules/theme/index";
import { createStyleFieldHeader } from "./style-field-header.helpers";
import { getStyleFieldLabel } from "../../panel/style-panel-i18n.helpers";
import type { StyleFieldDef } from "../../html/element-style.controllers";
import type { StyleEditPreset } from "../../html/responsive-style.helpers";
import type { HTMLElementTypes } from "../../../modules/html/index";
import { isFieldInherited, isFieldModified } from "./style-field-state.helpers";
import {
  GS_CONTROL_CLASSES,
  mountThemeTokenSelect,
} from "../form-controls/form-controls.helpers";

function splitShadowLayers(value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return [""];
  return trimmed.split(/,(?![^(]*\))/).map((s) => s.trim());
}

function joinShadowLayers(layers: readonly string[]): string {
  return layers.map((s) => s.trim()).filter(Boolean).join(", ");
}

export interface MountShadowLayersBuilderOptions {
  readonly doc: Document;
  readonly element: HTMLElementTypes;
  readonly field: StyleFieldDef;
  readonly editPreset: StyleEditPreset;
  readonly value: string;
  readonly getTheme: () => Theme | null | undefined;
  readonly previewScope?: Element | null;
  readonly onChange: (value: string | undefined) => void;
  readonly onReset: () => void;
  readonly onBind?: () => void;
}

export function mountShadowLayersBuilder(
  options: MountShadowLayersBuilderOptions,
): {
  root: HTMLElement;
  refresh(el: HTMLElementTypes, value: string, preset: StyleEditPreset): void;
  refreshThemePreviews(): void;
} {
  const { doc, field } = options;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block wm-sp-shadow-builder";

  const header = createStyleFieldHeader({
    doc,
    label: getStyleFieldLabel(field.cssProp),
    modified: isFieldModified(options.element, options.editPreset, field),
    inherited: isFieldInherited(options.element, options.editPreset, field),
    onReset: options.onReset,
    onBind: options.onBind,
  });

  let layers = splitShadowLayers(options.value);
  const layersWrap = doc.createElement("div");
  layersWrap.className = "wm-sp-shadow-layers";

  const tokenRefreshers: Array<() => void> = [];

  const emit = () => {
    const next = joinShadowLayers(layers);
    options.onChange(next === "" ? undefined : next);
    header.setModified(next !== "");
    header.setInherited(false);
  };

  const renderLayers = () => {
    layersWrap.replaceChildren();
    tokenRefreshers.length = 0;

    layers.forEach((layer, index) => {
      const row = doc.createElement("div");
      row.className = "wm-sp-shadow-layer";

      const input = doc.createElement("input");
      input.type = "text";
      input.className = "wm-sp-input wm-gs-input";
      input.placeholder = options.field.placeholder ?? "";
      input.value = layer;

      const stack = doc.createElement("div");
      stack.className = "wm-sp-token-string";
      stack.appendChild(input);

      const tokenMount = mountThemeTokenSelect(doc, stack, {
        category: "shadows",
        getTheme: options.getTheme,
        classes: GS_CONTROL_CLASSES,
        previewScope: options.previewScope,
        onPick: (tokenValue) => {
          input.value = tokenValue;
          layers = layers.map((l, i) => (i === index ? tokenValue : l));
          emit();
        },
      });
      if (tokenMount) {
        stack.classList.add("has-token-select");
        tokenRefreshers.push(() => tokenMount.rebuild());
      }

      input.addEventListener("change", () => {
        layers = layers.map((l, i) => (i === index ? input.value.trim() : l));
        emit();
      });

      const removeBtn = doc.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "wm-sp-shadow-remove";
      removeBtn.textContent = "×";
      removeBtn.disabled = layers.length <= 1;
      removeBtn.addEventListener("click", () => {
        if (layers.length <= 1) {
          layers = [""];
        } else {
          layers = layers.filter((_, i) => i !== index);
        }
        emit();
        renderLayers();
      });

      row.append(stack, removeBtn);
      layersWrap.appendChild(row);
    });
  };

  const addBtn = doc.createElement("button");
  addBtn.type = "button";
  addBtn.className = "wm-sp-shadow-add";
  addBtn.textContent = "+ Gölge katmanı";
  addBtn.addEventListener("click", () => {
    layers = [...layers, ""];
    renderLayers();
  });

  renderLayers();
  root.append(header.root, layersWrap, addBtn);

  return {
    root,
    refresh(el, value, preset) {
      layers = splitShadowLayers(value);
      renderLayers();
      const modified = isFieldModified(el, preset, field);
      header.setModified(modified);
      header.setInherited(!modified && isFieldInherited(el, preset, field));
    },
    refreshThemePreviews() {
      for (const fn of tokenRefreshers) fn();
    },
  };
}

export interface MountSimpleEffectFieldOptions {
  readonly doc: Document;
  readonly element: HTMLElementTypes;
  readonly field: StyleFieldDef;
  readonly editPreset: StyleEditPreset;
  readonly value: string;
  readonly onChange: (value: string | undefined) => void;
  readonly onReset: () => void;
  readonly onBind?: () => void;
}

export function mountSimpleEffectField(
  options: MountSimpleEffectFieldOptions,
): { root: HTMLElement; refresh(el: HTMLElementTypes, value: string, preset: StyleEditPreset): void } {
  return mountEffectLayersBuilder({
    ...options,
    addLayerLabel: "+ Katman",
  });
}

export interface MountEffectLayersBuilderOptions extends MountSimpleEffectFieldOptions {
  readonly addLayerLabel?: string;
}

function splitEffectLayers(value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return [""];
  return trimmed.split(/,(?![^(]*\))/).map((s) => s.trim());
}

function joinEffectLayers(layers: readonly string[]): string {
  return layers.map((s) => s.trim()).filter(Boolean).join(", ");
}

export function mountEffectLayersBuilder(
  options: MountEffectLayersBuilderOptions,
): { root: HTMLElement; refresh(el: HTMLElementTypes, value: string, preset: StyleEditPreset): void } {
  const { doc, field } = options;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block wm-sp-effect-layers-builder";

  const header = createStyleFieldHeader({
    doc,
    label: getStyleFieldLabel(field.cssProp),
    modified: isFieldModified(options.element, options.editPreset, field),
    inherited: isFieldInherited(options.element, options.editPreset, field),
    onReset: options.onReset,
    onBind: options.onBind,
  });

  let layers = splitEffectLayers(options.value);
  const layersWrap = doc.createElement("div");
  layersWrap.className = "wm-sp-effect-layers";

  const emit = () => {
    const next = joinEffectLayers(layers);
    options.onChange(next === "" ? undefined : next);
    header.setModified(next !== "");
    header.setInherited(false);
  };

  const renderLayers = () => {
    layersWrap.replaceChildren();

    layers.forEach((layer, index) => {
      const row = doc.createElement("div");
      row.className = "wm-sp-effect-layer";

      const input = doc.createElement("input");
      input.type = "text";
      input.className = "wm-sp-input wm-gs-input";
      input.placeholder = options.field.placeholder ?? "";
      input.value = layer;

      input.addEventListener("change", () => {
        layers = layers.map((l, i) => (i === index ? input.value.trim() : l));
        emit();
      });

      const removeBtn = doc.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "wm-sp-effect-layer-remove";
      removeBtn.textContent = "×";
      removeBtn.disabled = layers.length <= 1;
      removeBtn.addEventListener("click", () => {
        if (layers.length <= 1) {
          layers = [""];
        } else {
          layers = layers.filter((_, i) => i !== index);
        }
        emit();
        renderLayers();
      });

      row.append(input, removeBtn);
      layersWrap.appendChild(row);
    });
  };

  const addBtn = doc.createElement("button");
  addBtn.type = "button";
  addBtn.className = "wm-sp-effect-layer-add";
  addBtn.textContent = options.addLayerLabel ?? "+ Katman";
  addBtn.addEventListener("click", () => {
    layers = [...layers, ""];
    renderLayers();
  });

  renderLayers();
  root.append(header.root, layersWrap, addBtn);

  return {
    root,
    refresh(el, value, preset) {
      layers = splitEffectLayers(value);
      renderLayers();
      const modified = isFieldModified(el, preset, field);
      header.setModified(modified);
      header.setInherited(!modified && isFieldInherited(el, preset, field));
    },
  };
}
