/**
 * @fileoverview Borders stil bölümü
 * @module panel/style-border-section
 */
import type Editor from "../editor/editor.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import {
  ElementStyleController,
  BORDER_FIELDS,
  type StyleFieldDef,
} from "../html/element-style.controllers";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import { isSectionModified } from "../ui/style-controls/style-field-state.helpers";
import { createStyleFieldHeader } from "../ui/style-controls/style-field-header.helpers";
import {
  mountColorField,
  mountDimensionField,
  mountSelectField,
  refreshMountedThemePreviews,
  type MountedStyleField,
  type StyleFieldMountContext,
} from "../ui/style-controls/style-field-mount.helpers";

export interface StyleBorderSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly previewScope?: Element | null;
  readonly open?: boolean;
}

export interface StyleBorderSectionMountResult {
  readonly section: HTMLElement;
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleBorderSectionController {
  export function mount(
    options: StyleBorderSectionMountOptions,
  ): StyleBorderSectionMountResult | undefined {
    const element = options.editor.getSelectedElement();
    if (!element) return undefined;

    const doc = options.container.ownerDocument;
    const preset = options.getEditPreset();
    const values = ElementStyleController.getStyleValues(element, preset);

    const shell = createStyleSectionShell({
      doc,
      title: "Borders",
      open: options.open ?? false,
      modified: isSectionModified(element, preset, BORDER_FIELDS),
    });

    const mounted: MountedStyleField[] = [];
    const makeCtx = (): StyleFieldMountContext => ({
      doc,
      element,
      editPreset: options.getEditPreset(),
      values,
      onChange: options.onChange,
      onReset: (path) => options.onChange(path, undefined),
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    });

    const mountField = (field: StyleFieldDef) => {
      if (field.type === "dimension") {
        const presetId = field.cssProp === "border-radius" ? "radius" : "border";
        return mountDimensionField(makeCtx(), field, presetId);
      }
      if (field.type === "color") return mountColorField(makeCtx(), field);
      return mountSelectField(makeCtx(), field);
    };

    const order = ["border-radius", "border-width", "border-style", "border-color"];
    for (const prop of order) {
      const field = BORDER_FIELDS.find((f) => f.cssProp === prop);
      if (!field) continue;
      const control = mountField(field);
      mounted.push(control);
      shell.body.appendChild(control.root);
    }

    options.container.appendChild(shell.section);

    return {
      section: shell.section,
      refresh() {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const p = options.getEditPreset();
        const vals = ElementStyleController.getStyleValues(current, p);
        for (const m of mounted) m.refresh(current, vals, p);
        shell.setModified(isSectionModified(current, p, BORDER_FIELDS));
      },
      refreshThemePreviews() {
        refreshMountedThemePreviews(mounted);
      },
      destroy() {
        for (const m of mounted) m.destroy();
        shell.section.remove();
      },
    };
  }
}
