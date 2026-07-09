/**
 * @fileoverview Effects stil bölümü
 * @module panel/style-effects-section
 */
import type Editor from "../editor/editor.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import {
  ElementStyleController,
  EFFECT_FIELDS,
  type StyleFieldDef,
} from "../html/element-style.controllers";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import { isSectionModified } from "../ui/style-controls/style-field-state.helpers";
import {
  mountSelectField,
  mountTextField,
  mountThemeStringField,
  refreshMountedThemePreviews,
  type MountedStyleField,
  type StyleFieldMountContext,
} from "../ui/style-controls/style-field-mount.helpers";

const EFFECTS_WITH_OPACITY = [
  ...EFFECT_FIELDS,
] as StyleFieldDef[];

export interface StyleEffectsSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly previewScope?: Element | null;
  readonly open?: boolean;
}

export interface StyleEffectsSectionMountResult {
  readonly section: HTMLElement;
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleEffectsSectionController {
  export function mount(
    options: StyleEffectsSectionMountOptions,
  ): StyleEffectsSectionMountResult | undefined {
    const element = options.editor.getSelectedElement();
    if (!element) return undefined;

    const doc = options.container.ownerDocument;
    const preset = options.getEditPreset();
    const values = ElementStyleController.getStyleValues(element, preset);

    const fields = ElementStyleController.buildStyleFields(element).filter(
      (f) => f.sectionId === "effects" || f.cssProp === "opacity",
    );
    if (!fields.length) return undefined;

    const shell = createStyleSectionShell({
      doc,
      title: "Effects",
      open: options.open ?? false,
      modified: isSectionModified(element, preset, fields),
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

    const opacityField = fields.find((f) => f.cssProp === "opacity");
    if (opacityField) {
      const opacity = mountTextField(makeCtx(), opacityField, "number");
      mounted.push(opacity);
      shell.body.appendChild(opacity.root);
    }

    for (const field of EFFECTS_WITH_OPACITY) {
      if (field.cssProp === "opacity") continue;
      const control =
        field.cssProp === "box-shadow"
          ? mountThemeStringField(makeCtx(), field, "shadows")
          : field.type === "select"
            ? mountSelectField(makeCtx(), field)
            : mountTextField(makeCtx(), field);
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
        shell.setModified(isSectionModified(current, p, fields));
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
