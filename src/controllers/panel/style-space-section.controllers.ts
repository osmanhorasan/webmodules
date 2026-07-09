/**
 * @fileoverview Space (margin/padding) stil bölümü
 * @module panel/style-space-section
 */
import type Editor from "../editor/editor.controllers";
import { ElementStyleController } from "../html/element-style.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import { createDimensionControl } from "../ui/form-controls/form-controls.helpers";
import { UnitPickerController } from "../ui/unit-picker/unit-picker.controllers";
import { createSegmentedControl } from "../ui/style-controls/segmented-control.helpers";
import { ICON_LINK_INDIVIDUAL, ICON_LINK_UNIFORM } from "../ui/style-controls/style-control-icons";
import { createStyleSectionShell } from "../ui/style-controls/style-section-shell.helpers";
import { createStyleFieldHeader } from "../ui/style-controls/style-field-header.helpers";
import { getStyleSectionTitle } from "./style-panel-i18n.helpers";

const SIDES = ["top", "right", "bottom", "left"] as const;
type Side = (typeof SIDES)[number];

const SIDE_LABELS: Record<Side, string> = {
  top: "Üst",
  right: "Sağ",
  bottom: "Alt",
  left: "Sol",
};

type SpacingKind = "padding" | "margin";

const PROPS: Record<SpacingKind, Record<Side, string>> = {
  margin: {
    top: "margin-top",
    right: "margin-right",
    bottom: "margin-bottom",
    left: "margin-left",
  },
  padding: {
    top: "padding-top",
    right: "padding-right",
    bottom: "padding-bottom",
    left: "padding-left",
  },
};

function toPath(cssProp: string): string {
  return `style.${cssProp.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}`;
}

export interface StyleSpaceSectionMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly onChange: (path: string, value: unknown) => void;
  readonly previewScope?: Element | null;
  readonly open?: boolean;
}

export interface StyleSpaceSectionMountResult {
  readonly section: HTMLElement;
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleSpaceSectionController {
  export function mount(
    options: StyleSpaceSectionMountOptions,
  ): StyleSpaceSectionMountResult {
    const doc = options.container.ownerDocument;

    const shell = createStyleSectionShell({
      doc,
      title: getStyleSectionTitle("spacing"),
      open: options.open ?? true,
    });

    const rows: {
      kind: SpacingKind;
      uniform: boolean;
      uniformControl: ReturnType<typeof createDimensionControl>;
      sideControls: Partial<Record<Side, ReturnType<typeof createDimensionControl>>>;
      sidesWrap: HTMLElement;
      uniformWrap: HTMLElement;
      header: ReturnType<typeof createStyleFieldHeader>;
    }[] = [];

    const applyValue = (cssProp: string, value: string) => {
      options.onChange(toPath(cssProp), value === "" ? undefined : value);
    };

    const spacingPreset = UnitPickerController.toDimensionFieldExtra("spacing");

    const buildRow = (kind: SpacingKind, label: string) => {
      const row = doc.createElement("div");
      row.className = "wm-sp-space-row";

      const header = createStyleFieldHeader({
        doc,
        label,
        onReset: () => {
          for (const side of SIDES) {
            applyValue(PROPS[kind][side], "");
          }
          refresh();
        },
      });

      const modeSegment = createSegmentedControl({
        doc,
        name: `${kind}-mode`,
        ariaLabel: `${label} modu`,
        options: [
          { value: "uniform", label: "Tüm kenarlar", icon: ICON_LINK_UNIFORM },
          { value: "individual", label: "Kenar bazlı", icon: ICON_LINK_INDIVIDUAL },
        ],
        value: "uniform",
        onChange: () => {
          const state = rows.find((r) => r.kind === kind);
          if (!state) return;
          state.uniform = modeSegment.readValue() !== "individual";
          state.uniformWrap.hidden = !state.uniform;
          state.sidesWrap.hidden = state.uniform;
        },
      });
      modeSegment.root.classList.add("wm-sp-space-mode");

      const uniformWrap = doc.createElement("div");
      uniformWrap.className = "wm-sp-space-uniform";

      const uniformControl = createDimensionControl({
        doc,
        preset: "spacing",
        compact: true,
        placeholder: "0",
        themeTokens: spacingPreset.themeTokens,
        getTheme: () => options.editor.getTheme(),
        previewScope: options.previewScope,
        onChange: () => {
          const value = uniformControl.readValue();
          for (const side of SIDES) {
            applyValue(PROPS[kind][side], value);
          }
        },
      });
      uniformWrap.appendChild(uniformControl.root);

      const sidesWrap = doc.createElement("div");
      sidesWrap.className = "wm-sp-space-sides";
      sidesWrap.hidden = true;

      const sideControls: Partial<Record<Side, ReturnType<typeof createDimensionControl>>> = {};

      for (const side of SIDES) {
        const sideEl = doc.createElement("div");
        sideEl.className = "wm-sp-space-side";

        const sideLabel = doc.createElement("span");
        sideLabel.className = "wm-sp-space-side-label";
        sideLabel.textContent = SIDE_LABELS[side];

        const control = createDimensionControl({
          doc,
          preset: "spacing",
          compact: true,
          placeholder: "0",
          themeTokens: spacingPreset.themeTokens,
          getTheme: () => options.editor.getTheme(),
          previewScope: options.previewScope,
          onChange: () => applyValue(PROPS[kind][side], control.readValue()),
        });

        sideControls[side] = control;
        sideEl.append(sideLabel, control.root);
        sidesWrap.appendChild(sideEl);
      }

      const headerRow = doc.createElement("div");
      headerRow.className = "wm-sp-space-header-row";
      headerRow.append(header.root, modeSegment.root);

      row.append(headerRow, uniformWrap, sidesWrap);
      shell.body.appendChild(row);

      rows.push({
        kind,
        uniform: true,
        uniformControl,
        sideControls,
        sidesWrap,
        uniformWrap,
        header,
      });
    };

    buildRow("padding", "Padding");
    buildRow("margin", "Margin");

    options.container.appendChild(shell.section);

    const headerSetModified = (
      state: (typeof rows)[number],
      modified: boolean,
    ) => {
      state.header.setModified(modified);
    };

    const refresh = () => {
      const element = options.editor.getSelectedElement();
      if (!element) return;

      const preset = options.getEditPreset();
      const values = ElementStyleController.getStyleValues(element, preset);

      for (const state of rows) {
        const props = PROPS[state.kind];
        const sideValues = SIDES.map(
          (side) => String(values[toPath(props[side])] ?? ""),
        );
        const allSame = sideValues.every((v) => v === sideValues[0]);
        const hasAny = sideValues.some((v) => v.trim() !== "");

        state.uniform = allSame || !hasAny;
        state.uniformWrap.hidden = !state.uniform;
        state.sidesWrap.hidden = state.uniform;

        if (state.uniform) {
          state.uniformControl.writeValue(sideValues[0] ?? "");
        } else {
          for (const side of SIDES) {
            state.sideControls[side]?.writeValue(values[toPath(props[side])] ?? "");
          }
        }

        headerSetModified(state, hasAny);
      }
    };

    refresh();

    return {
      section: shell.section,
      refresh,
      refreshThemePreviews() {
        for (const state of rows) {
          state.uniformControl.refreshTokenPreview();
          for (const side of SIDES) {
            state.sideControls[side]?.refreshTokenPreview();
          }
        }
      },
      destroy() {
        shell.section.remove();
      },
    };
  }
}
