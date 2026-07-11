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
  refreshMountedThemePreviews,
  type MountedStyleField,
  type StyleFieldMountContext,
} from "../ui/style-controls/style-field-mount.helpers";
import {
  mountShadowLayersBuilder,
  mountEffectLayersBuilder,
} from "../ui/style-controls/style-effects-builder.helpers";
import { createStyleBindHandler } from "../ui/style-controls/style-bind-mount.helpers";
import { getStyleSectionTitle } from "./style-panel-i18n.helpers";

export interface StyleEffectsSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onBindElement?: (element: import("../../modules/html/index").HTMLElementTypes) => void;
  readonly openStyleBindPicker?: import("../ui/style-controls/style-bind-mount.helpers").StyleBindPickerOpener;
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
      title: getStyleSectionTitle("effects"),
      open: options.open ?? false,
      modified: isSectionModified(element, preset, fields),
    });

    const mounted: MountedStyleField[] = [];
    const customRefreshers: Array<() => void> = [];
    const themeRefreshers: Array<() => void> = [];

    const onBindElement = (next: typeof element) => {
      options.onBindElement?.(next);
    };

    const makeCtx = (): StyleFieldMountContext => ({
      doc,
      element,
      getElement: () => options.editor.getSelectedElement() ?? element,
      editPreset: options.getEditPreset(),
      values,
      onChange: options.onChange,
      onReset: (path) => options.onChange(path, undefined),
      onBindElement,
      openStyleBindPicker: options.openStyleBindPicker,
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    });

    const opacityField = fields.find((f) => f.cssProp === "opacity");
    if (opacityField) {
      const opacity = mountTextField(makeCtx(), opacityField, "number");
      mounted.push(opacity);
      shell.body.appendChild(opacity.root);
    }

    for (const field of EFFECT_FIELDS) {
      if (field.cssProp === "opacity") continue;

      if (field.cssProp === "box-shadow") {
        const shadow = mountShadowLayersBuilder({
          doc,
          element,
          field,
          editPreset: preset,
          value: String(values[field.path] ?? ""),
          getTheme: () => options.editor.getTheme(),
          previewScope: options.previewScope,
          onChange: (value) => options.onChange(field.path, value),
          onReset: () => options.onChange(field.path, undefined),
          onBind: createStyleBindHandler({
            getElement: () => options.editor.getSelectedElement() ?? element,
            cssProp: field.cssProp,
            onElementUpdate: onBindElement,
            openBindPicker: options.openStyleBindPicker,
          }),
        });
        shell.body.appendChild(shadow.root);
        customRefreshers.push(() => {
          const current = options.editor.getSelectedElement();
          if (!current) return;
          const vals = ElementStyleController.getStyleValues(
            current,
            options.getEditPreset(),
          );
          shadow.refresh(
            current,
            String(vals[field.path] ?? ""),
            options.getEditPreset(),
          );
        });
        themeRefreshers.push(() => shadow.refreshThemePreviews());
        continue;
      }

      if (field.cssProp === "filter" || field.cssProp === "transition") {
        const effect = mountEffectLayersBuilder({
          doc,
          element,
          field,
          editPreset: preset,
          value: String(values[field.path] ?? ""),
          addLayerLabel:
            field.cssProp === "filter" ? "+ Filter katmanı" : "+ Transition katmanı",
          onChange: (value) => options.onChange(field.path, value),
          onReset: () => options.onChange(field.path, undefined),
          onBind: createStyleBindHandler({
            getElement: () => options.editor.getSelectedElement() ?? element,
            cssProp: field.cssProp,
            onElementUpdate: onBindElement,
            openBindPicker: options.openStyleBindPicker,
          }),
        });
        shell.body.appendChild(effect.root);
        customRefreshers.push(() => {
          const current = options.editor.getSelectedElement();
          if (!current) return;
          const vals = ElementStyleController.getStyleValues(
            current,
            options.getEditPreset(),
          );
          effect.refresh(
            current,
            String(vals[field.path] ?? ""),
            options.getEditPreset(),
          );
        });
        continue;
      }

      const control =
        field.type === "select"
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
        for (const fn of customRefreshers) fn();
        shell.setModified(isSectionModified(current, p, fields));
      },
      refreshThemePreviews() {
        refreshMountedThemePreviews(mounted);
        for (const fn of themeRefreshers) fn();
      },
      destroy() {
        for (const m of mounted) m.destroy();
        shell.section.remove();
      },
    };
  }
}
