/**
 * @fileoverview Borders stil bölümü
 * @module panel/style-border-section
 */
import type Editor from "../editor/editor.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import {
  ElementStyleController,
  BORDER_FIELDS,
  BORDER_ADVANCED_FIELDS,
  type StyleFieldDef,
} from "../html/element-style.controllers";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import {
  isAnyPropInherited,
  isAnyPropModified,
  isSectionModified,
} from "../ui/style-controls/style-field-state.helpers";
import {
  mountSelectField,
  refreshMountedThemePreviews,
  type MountedStyleField,
  type StyleFieldMountContext,
} from "../ui/style-controls/style-field-mount.helpers";
import {
  mountUniformColorRow,
  mountUniformDimensionRow,
} from "../ui/style-controls/style-uniform-field.helpers";
import { getStyleFieldLabel, getStyleSectionTitle } from "./style-panel-i18n.helpers";
import { getMessages } from "../../i18n";

function toPath(cssProp: string): string {
  return `style.${cssProp.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}`;
}

const RADIUS_SIDES = [
  { key: "tl", labelKey: "topLeft", cssProp: "border-top-left-radius" },
  { key: "tr", labelKey: "topRight", cssProp: "border-top-right-radius" },
  { key: "br", labelKey: "bottomRight", cssProp: "border-bottom-right-radius" },
  { key: "bl", labelKey: "bottomLeft", cssProp: "border-bottom-left-radius" },
] as const;

const WIDTH_SIDES = [
  { key: "t", labelKey: "top", cssProp: "border-top-width" },
  { key: "r", labelKey: "right", cssProp: "border-right-width" },
  { key: "b", labelKey: "bottom", cssProp: "border-bottom-width" },
  { key: "l", labelKey: "left", cssProp: "border-left-width" },
] as const;

const COLOR_SIDES = [
  { key: "t", labelKey: "top", cssProp: "border-top-color" },
  { key: "r", labelKey: "right", cssProp: "border-right-color" },
  { key: "b", labelKey: "bottom", cssProp: "border-bottom-color" },
  { key: "l", labelKey: "left", cssProp: "border-left-color" },
] as const;

const BORDER_SECTION_FIELDS = [...BORDER_FIELDS, ...BORDER_ADVANCED_FIELDS];

export interface StyleBorderSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onBindElement?: (element: import("../../modules/html/index").HTMLElementTypes) => void;
  readonly openStyleBindPicker?: import("../ui/style-controls/style-bind-mount.helpers").StyleBindPickerOpener;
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
    const m = getMessages().stylePanel;

    const shell = createStyleSectionShell({
      doc,
      title: getStyleSectionTitle("border"),
      open: options.open ?? false,
      modified: isSectionModified(element, preset, BORDER_SECTION_FIELDS),
    });

    const mounted: MountedStyleField[] = [];
    const uniformRows: Array<{ refresh: (v: Record<string, unknown>) => void; refreshThemePreviews: () => void }> = [];

    const makeCtx = (): StyleFieldMountContext => ({
      doc,
      element,
      getElement: () => options.editor.getSelectedElement() ?? element,
      editPreset: options.getEditPreset(),
      values,
      onChange: options.onChange,
      onReset: (path) => options.onChange(path, undefined),
      onBindElement: options.onBindElement,
      openStyleBindPicker: options.openStyleBindPicker,
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    });

    const resetProps = (cssProps: readonly string[]) => {
      for (const prop of cssProps) {
        options.onChange(toPath(prop), undefined);
      }
    };

    const radiusRow = mountUniformDimensionRow({
      doc,
      label: getStyleFieldLabel("border-radius"),
      dimensionPreset: "radius",
      sides: RADIUS_SIDES.map((s) => ({
        key: s.key,
        label: m.fields[s.labelKey as keyof typeof m.fields] ?? s.labelKey,
        cssProp: s.cssProp,
        path: toPath(s.cssProp),
      })),
      values,
      modified: isAnyPropModified(
        element,
        preset,
        RADIUS_SIDES.map((s) => s.cssProp),
      ),
      onReset: () => resetProps(RADIUS_SIDES.map((s) => s.cssProp)),
      onChange: options.onChange,
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    });
    uniformRows.push(radiusRow);
    shell.body.appendChild(radiusRow.root);

    const widthRow = mountUniformDimensionRow({
      doc,
      label: getStyleFieldLabel("border-width"),
      dimensionPreset: "border",
      sides: WIDTH_SIDES.map((s) => ({
        key: s.key,
        label: m.fields[s.labelKey as keyof typeof m.fields] ?? s.labelKey,
        cssProp: s.cssProp,
        path: toPath(s.cssProp),
      })),
      values,
      modified: isAnyPropModified(
        element,
        preset,
        WIDTH_SIDES.map((s) => s.cssProp),
      ),
      onReset: () => resetProps(WIDTH_SIDES.map((s) => s.cssProp)),
      onChange: options.onChange,
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    });
    uniformRows.push(widthRow);
    shell.body.appendChild(widthRow.root);

    const styleField = BORDER_FIELDS.find((f) => f.cssProp === "border-style");
    if (styleField) {
      const styleControl = mountSelectField(makeCtx(), styleField);
      mounted.push(styleControl);
      shell.body.appendChild(styleControl.root);
    }

    const colorRow = mountUniformColorRow({
      doc,
      label: getStyleFieldLabel("border-color"),
      sides: COLOR_SIDES.map((s) => ({
        key: s.key,
        label: m.fields[s.labelKey as keyof typeof m.fields] ?? s.labelKey,
        cssProp: s.cssProp,
        path: toPath(s.cssProp),
      })),
      values,
      modified: isAnyPropModified(
        element,
        preset,
        COLOR_SIDES.map((s) => s.cssProp),
      ),
      inherited: isAnyPropInherited(
        element,
        preset,
        COLOR_SIDES.map((s) => s.cssProp),
      ),
      onReset: () => {
        resetProps(COLOR_SIDES.map((s) => s.cssProp));
        options.onChange(toPath("border-color"), undefined);
      },
      onChange: options.onChange,
      shorthandPath: toPath("border-color"),
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    });
    uniformRows.push(colorRow);
    shell.body.appendChild(colorRow.root);

    options.container.appendChild(shell.section);

    return {
      section: shell.section,
      refresh() {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const p = options.getEditPreset();
        const vals = ElementStyleController.getStyleValues(current, p);
        for (const row of uniformRows) row.refresh(vals);
        for (const mnt of mounted) mnt.refresh(current, vals, p);
        shell.setModified(isSectionModified(current, p, BORDER_SECTION_FIELDS));
      },
      refreshThemePreviews() {
        for (const row of uniformRows) row.refreshThemePreviews();
        refreshMountedThemePreviews(mounted);
      },
      destroy() {
        for (const mnt of mounted) mnt.destroy();
        shell.section.remove();
      },
    };
  }
}
