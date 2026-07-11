/**
 * @fileoverview Boyut (Size) stil bölümü — 2×3 grid
 * @module panel/style-size-section
 */
import type Editor from "../editor/editor.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import {
  ElementStyleController,
  SIZE_FIELDS,
  type StyleFieldDef,
} from "../html/element-style.controllers";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import { isFieldInherited, isFieldModified, isSectionModified } from "../ui/style-controls/style-field-state.helpers";
import {
  createStyleFieldCell,
  createStyleFieldGrid,
} from "../ui/style-controls/style-field-grid.helpers";
import { createStyleFieldHeader } from "../ui/style-controls/style-field-header.helpers";
import { createDimensionControl, GS_CONTROL_CLASSES } from "../ui/form-controls/form-controls.helpers";
import { getStyleSectionTitle, getStyleFieldLabel } from "./style-panel-i18n.helpers";
import { UnitPickerController } from "../ui/unit-picker/unit-picker.controllers";
import { createStyleBindHandler, isFieldBindActive } from "../ui/style-controls/style-bind-mount.helpers";

const SIZE_PAIRS: [string, string][] = [
  ["width", "height"],
  ["min-width", "min-height"],
  ["max-width", "max-height"],
];

interface SizeCellHandle {
  readonly refresh: (
    element: Parameters<typeof isFieldModified>[0],
    values: Record<string, unknown>,
    preset: StyleEditPreset,
    field: StyleFieldDef,
  ) => void;
  readonly refreshThemePreviews: () => void;
}

export interface StyleSizeSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onBindElement?: (element: import("../../modules/html/index").HTMLElementTypes) => void;
  readonly openStyleBindPicker?: import("../ui/style-controls/style-bind-mount.helpers").StyleBindPickerOpener;
  readonly previewScope?: Element | null;
  readonly open?: boolean;
}

export interface StyleSizeSectionMountResult {
  readonly section: HTMLElement;
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleSizeSectionController {
  export function mount(
    options: StyleSizeSectionMountOptions,
  ): StyleSizeSectionMountResult | undefined {
    const element = options.editor.getSelectedElement();
    if (!element) return undefined;

    const doc = options.container.ownerDocument;
    const preset = options.getEditPreset();
    const values = ElementStyleController.getStyleValues(element, preset);

    const shell = createStyleSectionShell({
      doc,
      title: getStyleSectionTitle("size"),
      open: options.open ?? true,
      modified: isSectionModified(element, preset, SIZE_FIELDS),
    });

    const grid = createStyleFieldGrid({ doc, columns: 2 });
    const handles: SizeCellHandle[] = [];

    const mountCell = (field: StyleFieldDef): HTMLElement => {
      const header = createStyleFieldHeader({
        doc,
        label: getStyleFieldLabel(field.cssProp),
        modified: isFieldModified(element, preset, field),
        inherited: isFieldInherited(element, preset, field),
        bound: isFieldBindActive(element, field.cssProp),
        onReset: () => options.onChange(field.path, undefined),
        onBind: options.onBindElement
          ? createStyleBindHandler({
              getElement: () => options.editor.getSelectedElement() ?? element,
              cssProp: field.cssProp,
              onElementUpdate: options.onBindElement,
              openBindPicker: options.openStyleBindPicker,
            })
          : undefined,
      });

      const sizePreset = UnitPickerController.toDimensionFieldExtra("size");

      const dimension = createDimensionControl({
        doc,
        classes: GS_CONTROL_CLASSES,
        preset: "size",
        compact: true,
        placeholder: field.placeholder,
        units: field.dimensionUnits ?? sizePreset.dimensionUnits,
        keywords: field.dimensionKeywords ?? sizePreset.dimensionKeywords,
        defaultUnit: field.dimensionDefaultUnit ?? sizePreset.dimensionDefaultUnit,
        allowUnitless: field.dimensionAllowUnitless ?? sizePreset.dimensionAllowUnitless,
        themeTokens: field.themeTokens ?? sizePreset.themeTokens,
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

      handles.push({
        refresh(el, vals, p, f) {
          dimension.writeValue(vals[f.path] ?? "");
          header.setModified(isFieldModified(el, p, f));
          header.setInherited(!isFieldModified(el, p, f) && isFieldInherited(el, p, f));
          header.setBound(isFieldBindActive(el, f.cssProp));
        },
        refreshThemePreviews() {
          dimension.refreshTokenPreview();
        },
      });

      return createStyleFieldCell(doc, header.root, dimension.root);
    };

    for (const [leftProp, rightProp] of SIZE_PAIRS) {
      const leftField = SIZE_FIELDS.find((f) => f.cssProp === leftProp);
      const rightField = SIZE_FIELDS.find((f) => f.cssProp === rightProp);
      if (!leftField || !rightField) continue;
      grid.append(mountCell(leftField), mountCell(rightField));
    }

    shell.body.appendChild(grid);
    options.container.appendChild(shell.section);

    const refresh = () => {
      const current = options.editor.getSelectedElement();
      if (!current) return;
      const p = options.getEditPreset();
      const vals = ElementStyleController.getStyleValues(current, p);
      let i = 0;
      for (const [leftProp, rightProp] of SIZE_PAIRS) {
        const leftField = SIZE_FIELDS.find((f) => f.cssProp === leftProp);
        const rightField = SIZE_FIELDS.find((f) => f.cssProp === rightProp);
        if (!leftField || !rightField) continue;
        handles[i]?.refresh(current, vals, p, leftField);
        handles[i + 1]?.refresh(current, vals, p, rightField);
        i += 2;
      }
      shell.setModified(isSectionModified(current, p, SIZE_FIELDS));
    };

    return {
      section: shell.section,
      refresh,
      refreshThemePreviews() {
        for (const handle of handles) handle.refreshThemePreviews();
      },
      destroy() {
        shell.section.remove();
      },
    };
  }
}
