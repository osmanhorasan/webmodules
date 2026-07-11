/**
 * @fileoverview Ortak stil alanı mount yardımcıları
 * @module ui/style-controls/field-mount
 */
import type { HTMLElementTypes } from "../../../modules/html/index";
import type { Theme } from "../../../modules/theme/index";
import type { ThemeTokenCategory } from "../../theme/theme-token.helpers";
import type { StyleEditPreset } from "../../html/responsive-style.helpers";
import type { StyleFieldDef } from "../../html/element-style.controllers";
import {
  createColorControl,
  createDimensionControl,
  GS_CONTROL_CLASSES,
  mountThemeTokenSelect,
} from "../form-controls/form-controls.helpers";
import { UnitPickerController } from "../unit-picker/unit-picker.controllers";
import { createStyleFieldHeader } from "./style-field-header.helpers";
import { isFieldInherited, isFieldModified } from "./style-field-state.helpers";
import { getStyleFieldLabel } from "../../panel/style-panel-i18n.helpers";
import { createStyleBindHandler, isFieldBindActive, type StyleBindPickerOpener } from "./style-bind-mount.helpers";

export interface StyleFieldMountContext {
  readonly doc: Document;
  readonly element: HTMLElementTypes;
  readonly getElement?: () => HTMLElementTypes | undefined;
  readonly editPreset: StyleEditPreset;
  readonly values: Record<string, unknown>;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onReset: (path: string) => void;
  readonly onBindElement?: (element: HTMLElementTypes) => void;
  readonly openStyleBindPicker?: StyleBindPickerOpener;
  readonly getTheme?: () => Theme | null | undefined;
  readonly previewScope?: Element | null;
}

export interface MountedStyleField {
  readonly root: HTMLElement;
  refresh(element: HTMLElementTypes, values: Record<string, unknown>, preset: StyleEditPreset): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

function pathValue(values: Record<string, unknown>, path: string): string {
  const raw = values[path];
  return raw == null ? "" : String(raw);
}

const noopThemeRefresh = () => undefined;

function createFieldHeader(
  ctx: StyleFieldMountContext,
  field: StyleFieldDef,
): ReturnType<typeof createStyleFieldHeader> {
  const el = ctx.getElement?.() ?? ctx.element;
  return createStyleFieldHeader({
    doc: ctx.doc,
    label: getStyleFieldLabel(field.cssProp),
    modified: isFieldModified(el, ctx.editPreset, field),
    inherited: isFieldInherited(el, ctx.editPreset, field),
    bound: isFieldBindActive(el, field.cssProp),
    onReset: () => ctx.onReset(field.path),
    onBind: ctx.onBindElement
      ? createStyleBindHandler({
          getElement: () => ctx.getElement?.() ?? ctx.element,
          cssProp: field.cssProp,
          onElementUpdate: ctx.onBindElement,
          openBindPicker: ctx.openStyleBindPicker,
        })
      : undefined,
  });
}

function syncFieldHeader(
  header: ReturnType<typeof createStyleFieldHeader>,
  element: HTMLElementTypes,
  preset: StyleEditPreset,
  field: StyleFieldDef,
): void {
  const modified = isFieldModified(element, preset, field);
  header.setModified(modified);
  header.setInherited(!modified && isFieldInherited(element, preset, field));
  header.setBound(isFieldBindActive(element, field.cssProp));
}

export function mountSelectField(
  ctx: StyleFieldMountContext,
  field: StyleFieldDef,
): MountedStyleField {
  const { doc } = ctx;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block";

  const header = createFieldHeader(ctx, field);

  const select = doc.createElement("select");
  select.className = "wm-sp-select wm-gs-select";
  for (const opt of field.options ?? []) {
    const option = doc.createElement("option");
    option.value = opt.value;
    option.textContent = opt.label;
    select.appendChild(option);
  }

  const write = (value: string) => {
    select.value = value;
    syncFieldHeader(header, ctx.element, ctx.editPreset, field);
  };

  write(pathValue(ctx.values, field.path));

  select.addEventListener("change", () => {
    ctx.onChange(field.path, select.value === "" ? undefined : select.value);
    header.setModified(true);
  });

  root.append(header.root, select);

  return {
    root,
    refresh(element, values, preset) {
      write(pathValue(values, field.path));
      syncFieldHeader(header, element, preset, field);
    },
    refreshThemePreviews: noopThemeRefresh,
    destroy() {
      root.remove();
    },
  };
}

export function mountDimensionField(
  ctx: StyleFieldMountContext,
  field: StyleFieldDef,
  presetId?: Parameters<typeof UnitPickerController.toDimensionFieldExtra>[0],
): MountedStyleField {
  const { doc } = ctx;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block";

  const header = createFieldHeader(ctx, field);

  const presetConfig = presetId
    ? UnitPickerController.toDimensionFieldExtra(presetId)
    : undefined;

  const dimension = createDimensionControl({
    doc,
    classes: GS_CONTROL_CLASSES,
    preset: presetId ?? "size",
    compact: true,
    placeholder: field.placeholder,
    units: field.dimensionUnits ?? presetConfig?.dimensionUnits,
    keywords: field.dimensionKeywords ?? presetConfig?.dimensionKeywords,
    defaultUnit: field.dimensionDefaultUnit ?? presetConfig?.dimensionDefaultUnit,
    allowUnitless: field.dimensionAllowUnitless ?? presetConfig?.dimensionAllowUnitless,
    themeTokens: field.themeTokens ?? presetConfig?.themeTokens,
    getTheme: ctx.getTheme,
    previewScope: ctx.previewScope,
    onChange: () => {
      const raw = dimension.readValue();
      ctx.onChange(field.path, raw === "" ? undefined : raw);
      header.setModified(true);
    },
  });
  dimension.root.classList.add("wm-sp-dimension");

  dimension.writeValue(pathValue(ctx.values, field.path));

  root.append(header.root, dimension.root);

  return {
    root,
    refresh(element, values, preset) {
      dimension.writeValue(pathValue(values, field.path));
      syncFieldHeader(header, element, preset, field);
    },
    refreshThemePreviews() {
      dimension.refreshTokenPreview();
    },
    destroy() {
      root.remove();
    },
  };
}

export function mountTextField(
  ctx: StyleFieldMountContext,
  field: StyleFieldDef,
  inputType: "text" | "number" = "text",
): MountedStyleField {
  const { doc } = ctx;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block";

  const header = createFieldHeader(ctx, field);

  const input = doc.createElement("input");
  input.type = inputType;
  input.className = "wm-sp-input wm-gs-input";
  input.placeholder = field.placeholder ?? "";
  input.value = pathValue(ctx.values, field.path);

  input.addEventListener("change", () => {
    const raw = input.value.trim();
    ctx.onChange(field.path, raw === "" ? undefined : raw);
    header.setModified(true);
  });

  root.append(header.root, input);

  return {
    root,
    refresh(element, values, preset) {
      input.value = pathValue(values, field.path);
      syncFieldHeader(header, element, preset, field);
    },
    refreshThemePreviews: noopThemeRefresh,
    destroy() {
      root.remove();
    },
  };
}

export function mountThemeStringField(
  ctx: StyleFieldMountContext,
  field: StyleFieldDef,
  tokenCategory: ThemeTokenCategory,
): MountedStyleField {
  const { doc } = ctx;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block";

  const header = createFieldHeader(ctx, field);

  const stack = doc.createElement("div");
  stack.className = "wm-sp-token-string";

  const input = doc.createElement("input");
  input.type = "text";
  input.className = "wm-sp-input wm-gs-input";
  input.placeholder = field.placeholder ?? "";
  input.value = pathValue(ctx.values, field.path);
  input.addEventListener("change", () => {
    const raw = input.value.trim();
    ctx.onChange(field.path, raw === "" ? undefined : raw);
    header.setModified(true);
  });

  stack.appendChild(input);

  const tokenMount = mountThemeTokenSelect(doc, stack, {
    category: tokenCategory,
    getTheme: ctx.getTheme,
    classes: GS_CONTROL_CLASSES,
    previewScope: ctx.previewScope,
    onPick: (tokenValue) => {
      input.value = tokenValue;
      ctx.onChange(field.path, tokenValue);
      header.setModified(true);
    },
  });
  if (tokenMount) {
    stack.classList.add("has-token-select");
  }

  root.append(header.root, stack);

  return {
    root,
    refresh(element, values, preset) {
      input.value = pathValue(values, field.path);
      syncFieldHeader(header, element, preset, field);
    },
    refreshThemePreviews() {
      tokenMount?.rebuild();
    },
    destroy() {
      root.remove();
    },
  };
}

export function mountColorField(
  ctx: StyleFieldMountContext,
  field: StyleFieldDef,
): MountedStyleField {
  const { doc } = ctx;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block";

  const header = createFieldHeader(ctx, field);

  const color = createColorControl({
    doc,
    classes: GS_CONTROL_CLASSES,
    themeTokens: field.themeTokens ?? "colors",
    getTheme: ctx.getTheme,
    previewScope: ctx.previewScope,
    onChange: () => {
      const raw = color.readValue();
      ctx.onChange(field.path, raw);
      header.setModified(true);
    },
  });
  color.writeValue(pathValue(ctx.values, field.path));

  root.append(header.root, color.root);

  return {
    root,
    refresh(element, values, preset) {
      color.writeValue(pathValue(values, field.path));
      syncFieldHeader(header, element, preset, field);
    },
    refreshThemePreviews() {
      color.refreshTokenPreview();
    },
    destroy() {
      root.remove();
    },
  };
}

export function refreshMountedThemePreviews(fields: readonly MountedStyleField[]): void {
  for (const field of fields) {
    field.refreshThemePreviews();
  }
}
