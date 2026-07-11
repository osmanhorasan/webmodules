/**
 * @fileoverview Layout + Flex stil bölümü
 * @module panel/style-layout-section
 */
import type Editor from "../editor/editor.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import {
  ElementStyleController,
  FLEX_FIELDS,
  LAYOUT_FIELDS,
  type StyleFieldDef,
} from "../html/element-style.controllers";
import type { HTMLElementTypes } from "../../modules/html/index";
import { createSegmentedControl } from "../ui/style-controls/segmented-control.helpers";
import {
  ICON_ALIGN_CENTER,
  ICON_ALIGN_END,
  ICON_ALIGN_START,
  ICON_ALIGN_STRETCH,
  ICON_FLEX_COLUMN,
  ICON_FLEX_COLUMN_REVERSE,
  ICON_FLEX_ROW,
  ICON_FLEX_ROW_REVERSE,
  ICON_JUSTIFY_AROUND,
  ICON_JUSTIFY_BETWEEN,
  ICON_JUSTIFY_CENTER,
  ICON_JUSTIFY_END,
  ICON_JUSTIFY_EVENLY,
  ICON_JUSTIFY_START,
} from "../ui/style-controls/style-control-icons";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import {
  isAnyPropModified,
  isFieldModified,
  isSectionModified,
} from "../ui/style-controls/style-field-state.helpers";
import {
  mountSelectField,
  mountTextField,
  refreshMountedThemePreviews,
  type MountedStyleField,
  type StyleFieldMountContext,
} from "../ui/style-controls/style-field-mount.helpers";
import { createStyleFieldHeader } from "../ui/style-controls/style-field-header.helpers";
import { mountUniformDimensionRow } from "../ui/style-controls/style-uniform-field.helpers";
import { mountGridBuilder } from "../ui/style-controls/style-grid-builder.helpers";
import { createStyleBindHandler } from "../ui/style-controls/style-bind-mount.helpers";
import { getStyleFieldLabel, getStyleSectionTitle } from "./style-panel-i18n.helpers";
import { getMessages } from "../../i18n";

const LAYOUT_CORE = LAYOUT_FIELDS.filter((f) =>
  ["display", "position", "overflow", "z-index"].includes(f.cssProp),
);

const FLEX_DIRECTION_OPTS = [
  { value: "row", label: "Row", icon: ICON_FLEX_ROW },
  { value: "row-reverse", label: "Row reverse", icon: ICON_FLEX_ROW_REVERSE },
  { value: "column", label: "Column", icon: ICON_FLEX_COLUMN },
  { value: "column-reverse", label: "Column reverse", icon: ICON_FLEX_COLUMN_REVERSE },
];

const JUSTIFY_OPTS = [
  { value: "flex-start", label: "Start", icon: ICON_JUSTIFY_START },
  { value: "center", label: "Center", icon: ICON_JUSTIFY_CENTER },
  { value: "flex-end", label: "End", icon: ICON_JUSTIFY_END },
  { value: "space-between", label: "Space between", icon: ICON_JUSTIFY_BETWEEN },
  { value: "space-around", label: "Space around", icon: ICON_JUSTIFY_AROUND },
  { value: "space-evenly", label: "Space evenly", icon: ICON_JUSTIFY_EVENLY },
];

const ALIGN_OPTS = [
  { value: "flex-start", label: "Start", icon: ICON_ALIGN_START },
  { value: "center", label: "Center", icon: ICON_ALIGN_CENTER },
  { value: "flex-end", label: "End", icon: ICON_ALIGN_END },
  { value: "stretch", label: "Stretch", icon: ICON_ALIGN_STRETCH },
];

function findField(cssProp: string): StyleFieldDef | undefined {
  return [...LAYOUT_FIELDS, ...FLEX_FIELDS].find((f) => f.cssProp === cssProp);
}

function toPath(cssProp: string): string {
  return `style.${cssProp.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}`;
}

export interface StyleLayoutSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onBindElement?: (element: import("../../modules/html/index").HTMLElementTypes) => void;
  readonly openStyleBindPicker?: import("../ui/style-controls/style-bind-mount.helpers").StyleBindPickerOpener;
  readonly onDisplayChange?: () => void;
  readonly previewScope?: Element | null;
  readonly open?: boolean;
}

export interface StyleLayoutSectionMountResult {
  readonly section: HTMLElement;
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleLayoutSectionController {
  export function mount(
    options: StyleLayoutSectionMountOptions,
  ): StyleLayoutSectionMountResult | undefined {
    const element = options.editor.getSelectedElement();
    if (!element) return undefined;

    const doc = options.container.ownerDocument;
    const fields = ElementStyleController.buildStyleFields(element);
    const hasFlex = fields.some((f) => f.sectionId === "flex");
    const sectionFields = [...LAYOUT_CORE, ...(hasFlex ? FLEX_FIELDS : [])];
    if (!sectionFields.length) return undefined;

    const preset = options.getEditPreset();
    const values = ElementStyleController.getStyleValues(element, preset);

    const shell = createStyleSectionShell({
      doc,
      title: getStyleSectionTitle("layout"),
      open: options.open ?? true,
      modified: isSectionModified(element, preset, sectionFields),
    });

    const mounted: MountedStyleField[] = [];
    const extraRefreshers: Array<() => void> = [];
    const themeRefreshers: Array<() => void> = [];
    const flexGroup = doc.createElement("div");
    flexGroup.className = "wm-sp-flex-group";
    flexGroup.hidden = true;

    const makeCtx = (el: HTMLElementTypes): StyleFieldMountContext => ({
      doc,
      element: el,
      getElement: () => options.editor.getSelectedElement() ?? el,
      editPreset: options.getEditPreset(),
      values,
      onChange: (path, value) => {
        options.onChange(path, value);
        syncFlexVisibility();
      },
      onReset: (path) => options.onChange(path, undefined),
      onBindElement: (next) => options.onBindElement?.(next),
      openStyleBindPicker: options.openStyleBindPicker,
      getTheme: () => options.editor.getTheme(),
      previewScope: options.previewScope,
    });

    const mountSegmentRow = (
      label: string,
      cssProp: string,
      segmentOptions: typeof FLEX_DIRECTION_OPTS,
    ) => {
      const field = findField(cssProp);
      if (!field) return;

      const block = doc.createElement("div");
      block.className = "wm-sp-control-block";

      const header = createStyleFieldHeader({
        doc,
        label: getStyleFieldLabel(cssProp),
        modified: isFieldModified(element, preset, field),
        onReset: () => options.onChange(field.path, undefined),
      });

      const segment = createSegmentedControl({
        doc,
        name: cssProp,
        ariaLabel: label,
        allowEmpty: true,
        options: segmentOptions,
        value: pathValue(values, field.path),
        onChange: (value) => {
          options.onChange(field.path, value === "" ? undefined : value);
          header.setModified(value !== "");
        },
      });

      block.append(header.root, segment.root);
      flexGroup.appendChild(block);

      mounted.push({
        root: block,
        refresh(el, vals, p) {
          segment.writeValue(pathValue(vals, field.path));
          header.setModified(isFieldModified(el, p, field));
        },
        refreshThemePreviews() {},
        destroy() {
          block.remove();
        },
      });
    };

    for (const field of LAYOUT_CORE) {
      if (field.cssProp === "z-index") {
        mounted.push(mountTextField(makeCtx(element), field, "number"));
        shell.body.appendChild(mounted[mounted.length - 1]!.root);
      } else {
        const control = mountSelectField(makeCtx(element), field);
        if (field.cssProp === "display") {
          control.root.querySelector("select")?.addEventListener("change", () => {
            syncFlexVisibility();
            options.onDisplayChange?.();
          });
        }
        mounted.push(control);
        shell.body.appendChild(control.root);
      }
    }

    if (hasFlex) {
      mountSegmentRow("Direction", "flex-direction", FLEX_DIRECTION_OPTS);
      mountSegmentRow("Justify", "justify-content", JUSTIFY_OPTS);
      mountSegmentRow("Align", "align-items", ALIGN_OPTS);

      const alignContentField = FLEX_FIELDS.find((f) => f.cssProp === "align-content");
      if (alignContentField) {
        const alignContent = mountSelectField(makeCtx(element), alignContentField);
        mounted.push(alignContent);
        flexGroup.appendChild(alignContent.root);
      }

      const wrapField = FLEX_FIELDS.find((f) => f.cssProp === "flex-wrap");
      if (wrapField) {
        const wrap = mountSelectField(makeCtx(element), wrapField);
        mounted.push(wrap);
        flexGroup.appendChild(wrap.root);
      }

      const gapField = FLEX_FIELDS.find((f) => f.cssProp === "gap");
      if (gapField) {
        const m = getMessages().stylePanel;
        const gapRow = mountUniformDimensionRow({
          doc,
          label: getStyleFieldLabel("gap"),
          dimensionPreset: "spacing",
          sides: [
            {
              key: "row",
              label: m.fields.rowGap,
              cssProp: "row-gap",
              path: toPath("row-gap"),
            },
            {
              key: "col",
              label: m.fields.columnGap,
              cssProp: "column-gap",
              path: toPath("column-gap"),
            },
          ],
          values,
          modified: isAnyPropModified(element, preset, ["gap", "row-gap", "column-gap"]),
          onReset: () => {
            options.onChange(toPath("gap"), undefined);
            options.onChange(toPath("row-gap"), undefined);
            options.onChange(toPath("column-gap"), undefined);
          },
          onChange: (path, value) => {
            options.onChange(path, value);
            if (path === toPath("gap")) {
              options.onChange(toPath("row-gap"), undefined);
              options.onChange(toPath("column-gap"), undefined);
            }
          },
          getTheme: () => options.editor.getTheme(),
          previewScope: options.previewScope,
        });
        flexGroup.appendChild(gapRow.root);
        extraRefreshers.push(() => {
          const current = options.editor.getSelectedElement();
          if (!current) return;
          gapRow.refresh(
            ElementStyleController.getStyleValues(current, options.getEditPreset()),
          );
        });
        themeRefreshers.push(() => gapRow.refreshThemePreviews());
      }

      const gridField = FLEX_FIELDS.find((f) => f.cssProp === "grid-template-columns");
      if (gridField) {
        const gridBlock = doc.createElement("div");
        gridBlock.dataset.flexGrid = "true";
        gridBlock.hidden = true;

        const gridMount = mountGridBuilder({
          doc,
          element,
          field: gridField,
          editPreset: preset,
          value: String(values[gridField.path] ?? ""),
          onChange: (value) => options.onChange(gridField.path, value),
          onReset: () => options.onChange(gridField.path, undefined),
          onBind: createStyleBindHandler({
            getElement: () => options.editor.getSelectedElement() ?? element,
            cssProp: gridField.cssProp,
            onElementUpdate: (next) => options.onBindElement?.(next),
            openBindPicker: options.openStyleBindPicker,
          }),
        });
        gridBlock.appendChild(gridMount.root);

        const gridRowsField = FLEX_FIELDS.find((f) => f.cssProp === "grid-template-rows");
        if (gridRowsField) {
          const gridRowsMount = mountGridBuilder({
            doc,
            element,
            field: gridRowsField,
            editPreset: preset,
            value: String(values[gridRowsField.path] ?? ""),
            addTrackLabel: "+ Satır",
            tracksClassName: "wm-sp-grid-rows",
            onChange: (value) => options.onChange(gridRowsField.path, value),
            onReset: () => options.onChange(gridRowsField.path, undefined),
            onBind: createStyleBindHandler({
              getElement: () => options.editor.getSelectedElement() ?? element,
              cssProp: gridRowsField.cssProp,
              onElementUpdate: (next) => options.onBindElement?.(next),
              openBindPicker: options.openStyleBindPicker,
            }),
          });
          gridBlock.appendChild(gridRowsMount.root);

          extraRefreshers.push(() => {
            const current = options.editor.getSelectedElement();
            if (!current) return;
            const vals = ElementStyleController.getStyleValues(
              current,
              options.getEditPreset(),
            );
            gridRowsMount.refresh(
              current,
              String(vals[gridRowsField.path] ?? ""),
              options.getEditPreset(),
            );
          });
        }

        flexGroup.appendChild(gridBlock);

        extraRefreshers.push(() => {
          const current = options.editor.getSelectedElement();
          if (!current) return;
          const vals = ElementStyleController.getStyleValues(
            current,
            options.getEditPreset(),
          );
          gridMount.refresh(
            current,
            String(vals[gridField.path] ?? ""),
            options.getEditPreset(),
          );
        });
      }

      shell.body.appendChild(flexGroup);
    }

    options.container.appendChild(shell.section);

    const syncFlexVisibility = () => {
      const current = options.editor.getSelectedElement();
      if (!current) return;
      const display = ElementStyleController.getStyleValues(
        current,
        options.getEditPreset(),
      )["style.display"];
      const showFlex = display === "flex" || display === "inline-flex";
      const showGrid = display === "grid" || display === "inline-grid";
      flexGroup.hidden = !showFlex && !showGrid;
      const gridBlock = flexGroup.querySelector('[data-flex-grid="true"]') as HTMLElement | null;
      if (gridBlock) gridBlock.hidden = !showGrid;
    };

    syncFlexVisibility();

    const refresh = () => {
      const current = options.editor.getSelectedElement();
      if (!current) return;
      const p = options.getEditPreset();
      const vals = ElementStyleController.getStyleValues(current, p);
      for (const m of mounted) m.refresh(current, vals, p);
      for (const fn of extraRefreshers) fn();
      shell.setModified(isSectionModified(current, p, sectionFields));
      syncFlexVisibility();
    };

    return {
      section: shell.section,
      refresh,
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

function pathValue(values: Record<string, unknown>, path: string): string {
  const raw = values[path];
  return raw == null ? "" : String(raw);
}
