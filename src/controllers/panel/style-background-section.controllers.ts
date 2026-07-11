/**
 * @fileoverview Background stil bölümü
 * @module panel/style-background-section
 */
import type Editor from "../editor/editor.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import {
  ElementStyleController,
  COLOR_FIELDS,
} from "../html/element-style.controllers";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import { isSectionModified } from "../ui/style-controls/style-field-state.helpers";
import {
  mountColorField,
  type MountedStyleField,
  type StyleFieldMountContext,
} from "../ui/style-controls/style-field-mount.helpers";
import { getStyleSectionTitle } from "./style-panel-i18n.helpers";

const BG_FIELDS = COLOR_FIELDS.filter((f) => f.cssProp === "background-color");

export interface StyleBackgroundSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onBindElement?: (element: import("../../modules/html/index").HTMLElementTypes) => void;
  readonly openStyleBindPicker?: import("../ui/style-controls/style-bind-mount.helpers").StyleBindPickerOpener;
  readonly previewScope?: Element | null;
  readonly open?: boolean;
}

export interface StyleBackgroundSectionMountResult {
  readonly section: HTMLElement;
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleBackgroundSectionController {
  export function mount(
    options: StyleBackgroundSectionMountOptions,
  ): StyleBackgroundSectionMountResult | undefined {
    const element = options.editor.getSelectedElement();
    if (!element) return undefined;

    const doc = options.container.ownerDocument;
    const preset = options.getEditPreset();
    const values = ElementStyleController.getStyleValues(element, preset);
    const field = BG_FIELDS[0];
    if (!field) return undefined;

    const shell = createStyleSectionShell({
      doc,
      title: getStyleSectionTitle("colors"),
      open: options.open ?? false,
      modified: isSectionModified(element, preset, BG_FIELDS),
    });

    const ctx: StyleFieldMountContext = {
      doc,
      element,
      getElement: () => options.editor.getSelectedElement() ?? element,
      editPreset: preset,
      values,
      onChange: options.onChange,
      onReset: (path) => options.onChange(path, undefined),
      onBindElement: options.onBindElement,
      openStyleBindPicker: options.openStyleBindPicker,
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    };

    const control = mountColorField(ctx, field);
    shell.body.appendChild(control.root);
    options.container.appendChild(shell.section);

    return {
      section: shell.section,
      refresh() {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const p = options.getEditPreset();
        const vals = ElementStyleController.getStyleValues(current, p);
        control.refresh(current, vals, p);
        shell.setModified(isSectionModified(current, p, BG_FIELDS));
      },
      refreshThemePreviews() {
        control.refreshThemePreviews();
      },
      destroy() {
        control.destroy();
        shell.section.remove();
      },
    };
  }
}
