/**
 * @fileoverview Typography stil bölümü
 * @module panel/style-typography-section
 */
import type Editor from "../editor/editor.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import {
  ElementStyleController,
  TYPOGRAPHY_FIELDS,
  type StyleFieldDef,
} from "../html/element-style.controllers";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import { isFieldModified, isSectionModified } from "../ui/style-controls/style-field-state.helpers";
import {
  createStyleFieldCell,
  createStyleFieldGrid,
} from "../ui/style-controls/style-field-grid.helpers";
import { createSegmentedControl } from "../ui/style-controls/segmented-control.helpers";
import {
  ICON_TEXT_CENTER,
  ICON_TEXT_JUSTIFY,
  ICON_TEXT_LEFT,
  ICON_TEXT_RIGHT,
} from "../ui/style-controls/style-control-icons";
import { createStyleFieldHeader } from "../ui/style-controls/style-field-header.helpers";
import {
  createColorControl,
  createDimensionControl,
  GS_CONTROL_CLASSES,
} from "../ui/form-controls/form-controls.helpers";
import { UnitPickerController } from "../ui/unit-picker/unit-picker.controllers";
import { getStyleFieldLabel, getStyleSectionTitle } from "./style-panel-i18n.helpers";
import { mountFontFamilyField } from "../ui/style-controls/style-font-picker.helpers";
import { createStyleBindHandler, isFieldBindActive } from "../ui/style-controls/style-bind-mount.helpers";
import { getMessages } from "../../i18n";

function buildTextAlignOptions() {
  const f = getMessages().stylePanel.fields;
  return [
    { value: "left", label: f.alignLeft, icon: ICON_TEXT_LEFT },
    { value: "center", label: f.alignCenter, icon: ICON_TEXT_CENTER },
    { value: "right", label: f.alignRight, icon: ICON_TEXT_RIGHT },
    { value: "justify", label: f.alignJustify, icon: ICON_TEXT_JUSTIFY },
  ];
}

const TYPO_PAIRS: [string, string][] = [
  ["font-size", "font-weight"],
  ["line-height", "letter-spacing"],
  ["text-decoration", "color"],
];

export interface StyleTypographySectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onBindElement?: (element: import("../../modules/html/index").HTMLElementTypes) => void;
  readonly openStyleBindPicker?: import("../ui/style-controls/style-bind-mount.helpers").StyleBindPickerOpener;
  readonly previewScope?: Element | null;
  readonly open?: boolean;
}

export interface StyleTypographySectionMountResult {
  readonly section: HTMLElement;
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleTypographySectionController {
  export function mount(
    options: StyleTypographySectionMountOptions,
  ): StyleTypographySectionMountResult | undefined {
    const element = options.editor.getSelectedElement();
    if (!element) return undefined;

    const fields = ElementStyleController.buildStyleFields(element).filter(
      (f) => f.sectionId === "typography" || f.cssProp === "color",
    );
    if (!fields.length) return undefined;

    const doc = options.container.ownerDocument;
    const preset = options.getEditPreset();
    const values = ElementStyleController.getStyleValues(element, preset);

    const shell = createStyleSectionShell({
      doc,
      title: getStyleSectionTitle("typography"),
      open: options.open ?? false,
      modified: isSectionModified(element, preset, fields),
    });

    const grid = createStyleFieldGrid({ doc, columns: 2 });
    const refreshers: Array<() => void> = [];
    const themeRefreshers: Array<() => void> = [];

    const onBindElement = (next: typeof element) => {
      options.onBindElement?.(next);
    };

    const mountSelectCell = (field: StyleFieldDef) => {
      const header = createStyleFieldHeader({
        doc,
        label: getStyleFieldLabel(field.cssProp),
        modified: isFieldModified(element, preset, field),
        onReset: () => options.onChange(field.path, undefined),
      });
      const select = doc.createElement("select");
      select.className = "wm-sp-select wm-gs-select";
      for (const opt of field.options ?? []) {
        const option = doc.createElement("option");
        option.value = opt.value;
        option.textContent = opt.label;
        select.appendChild(option);
      }
      select.value = String(values[field.path] ?? "");
      select.addEventListener("change", () => {
        options.onChange(field.path, select.value === "" ? undefined : select.value);
        header.setModified(true);
      });
      refreshers.push(() => {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const p = options.getEditPreset();
        const vals = ElementStyleController.getStyleValues(current, p);
        select.value = String(vals[field.path] ?? "");
        header.setModified(isFieldModified(current, p, field));
      });
      return createStyleFieldCell(doc, header.root, select);
    };

    const mountDimensionCell = (field: StyleFieldDef, presetId: "typography" | "lineHeight" = "typography") => {
      const presetConfig = UnitPickerController.toDimensionFieldExtra(presetId);
      const header = createStyleFieldHeader({
        doc,
        label: getStyleFieldLabel(field.cssProp),
        modified: isFieldModified(element, preset, field),
        onReset: () => options.onChange(field.path, undefined),
      });
      const dimension = createDimensionControl({
        doc,
        classes: GS_CONTROL_CLASSES,
        preset: presetId,
        compact: true,
        placeholder: field.placeholder,
        units: field.dimensionUnits ?? presetConfig.dimensionUnits,
        keywords: field.dimensionKeywords ?? presetConfig.dimensionKeywords,
        defaultUnit: field.dimensionDefaultUnit ?? presetConfig.dimensionDefaultUnit,
        allowUnitless: field.dimensionAllowUnitless ?? presetConfig.dimensionAllowUnitless,
        themeTokens: field.themeTokens ?? presetConfig.themeTokens,
        getTheme: () => options.editor.getTheme(),
        previewScope: options.previewScope,
        onChange: () => {
          const raw = dimension.readValue();
          options.onChange(field.path, raw === "" ? undefined : raw);
          header.setModified(true);
        },
      });
      dimension.root.classList.add("wm-sp-dimension");
      dimension.writeValue(values[field.path] ?? "");
      refreshers.push(() => {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const p = options.getEditPreset();
        const vals = ElementStyleController.getStyleValues(current, p);
        dimension.writeValue(vals[field.path] ?? "");
        header.setModified(isFieldModified(current, p, field));
      });
      themeRefreshers.push(() => dimension.refreshTokenPreview());
      return createStyleFieldCell(doc, header.root, dimension.root);
    };

    const mountColorCell = (field: StyleFieldDef) => {
      const header = createStyleFieldHeader({
        doc,
        label: getStyleFieldLabel(field.cssProp),
        modified: isFieldModified(element, preset, field),
        bound: isFieldBindActive(element, field.cssProp),
        onReset: () => options.onChange(field.path, undefined),
        onBind: createStyleBindHandler({
          getElement: () => options.editor.getSelectedElement() ?? element,
          cssProp: field.cssProp,
          onElementUpdate: onBindElement,
          openBindPicker: options.openStyleBindPicker,
        }),
      });
      const color = createColorControl({
        doc,
        classes: GS_CONTROL_CLASSES,
        themeTokens: "colors",
        getTheme: () => options.editor.getTheme(),
        previewScope: options.previewScope,
        onChange: () => {
          options.onChange(field.path, color.readValue());
          header.setModified(true);
        },
      });
      color.writeValue(values[field.path] ?? "");
      refreshers.push(() => {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const p = options.getEditPreset();
        const vals = ElementStyleController.getStyleValues(current, p);
        color.writeValue(vals[field.path] ?? "");
        header.setModified(isFieldModified(current, p, field));
        header.setBound(isFieldBindActive(current, field.cssProp));
      });
      themeRefreshers.push(() => color.refreshTokenPreview());
      return createStyleFieldCell(doc, header.root, color.root);
    };

    for (const [left, right] of TYPO_PAIRS) {
      const leftField = fields.find((f) => f.cssProp === left);
      const rightField = fields.find((f) => f.cssProp === right);
      if (!leftField || !rightField) continue;

      if (leftField.type === "dimension") {
        grid.append(
          mountDimensionCell(leftField, left === "line-height" ? "lineHeight" : "typography"),
          rightField.type === "color"
            ? mountColorCell(rightField)
            : mountSelectCell(rightField),
        );
        continue;
      }

      if (leftField.type === "select" && rightField.type === "color") {
        grid.append(mountSelectCell(leftField), mountColorCell(rightField));
      }
    }

    const alignField = fields.find((f) => f.cssProp === "text-align");
    if (alignField) {
      const alignBlock = doc.createElement("div");
      alignBlock.className = "wm-sp-control-block wm-sp-align-block";
      const header = createStyleFieldHeader({
        doc,
        label: getStyleFieldLabel("text-align"),
        modified: isFieldModified(element, preset, alignField),
        onReset: () => options.onChange(alignField.path, undefined),
      });
      const segment = createSegmentedControl({
        doc,
        name: "text-align",
        ariaLabel: "Text align",
        allowEmpty: true,
        options: buildTextAlignOptions(),
        value: String(values[alignField.path] ?? ""),
        onChange: (value) => {
          options.onChange(alignField.path, value === "" ? undefined : value);
          header.setModified(value !== "");
        },
      });
      alignBlock.append(header.root, segment.root);
      shell.body.appendChild(alignBlock);
      refreshers.push(() => {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const p = options.getEditPreset();
        const vals = ElementStyleController.getStyleValues(current, p);
        segment.writeValue(String(vals[alignField.path] ?? ""));
        header.setModified(isFieldModified(current, p, alignField));
      });
    }

    const fontFamilyField = fields.find((f) => f.cssProp === "font-family");
    if (fontFamilyField) {
      const fontBlock = doc.createElement("div");
      fontBlock.className = "wm-sp-control-block wm-sp-font-family";
      const fontMount = mountFontFamilyField({
        doc,
        element,
        field: fontFamilyField,
        editPreset: preset,
        value: String(values[fontFamilyField.path] ?? ""),
        getTheme: () => options.editor.getTheme(),
        onChange: (value) => options.onChange(fontFamilyField.path, value),
        onReset: () => options.onChange(fontFamilyField.path, undefined),
        onBind: createStyleBindHandler({
          getElement: () => options.editor.getSelectedElement() ?? element,
          cssProp: fontFamilyField.cssProp,
          onElementUpdate: onBindElement,
          openBindPicker: options.openStyleBindPicker,
        }),
      });
      fontBlock.appendChild(fontMount.root);
      shell.body.prepend(fontBlock);
      refreshers.push(() => {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const vals = ElementStyleController.getStyleValues(
          current,
          options.getEditPreset(),
        );
        fontMount.refresh(
          current,
          String(vals[fontFamilyField.path] ?? ""),
          options.getEditPreset(),
        );
      });
    }

    shell.body.prepend(grid);
    options.container.appendChild(shell.section);

    return {
      section: shell.section,
      refresh() {
        for (const fn of refreshers) fn();
        const current = options.editor.getSelectedElement();
        if (current) {
          shell.setModified(
            isSectionModified(current, options.getEditPreset(), fields),
          );
        }
      },
      refreshThemePreviews() {
        for (const fn of themeRefreshers) fn();
      },
      destroy() {
        shell.section.remove();
      },
    };
  }
}
