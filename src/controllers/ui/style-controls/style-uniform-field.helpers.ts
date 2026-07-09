/**
 * @fileoverview Uniform / individual alan satırı (border, gap vb.)
 * @module ui/style-controls/uniform-field
 */
import type { Theme } from "../../../modules/theme/index";
import { createColorControl, createDimensionControl, GS_CONTROL_CLASSES } from "../form-controls/form-controls.helpers";
import type { CssUnitPresetId } from "../unit-picker/unit-picker.controllers";
import { UnitPickerController } from "../unit-picker/unit-picker.controllers";
import { createSegmentedControl } from "./segmented-control.helpers";
import { createStyleFieldHeader } from "./style-field-header.helpers";
import { ICON_LINK_INDIVIDUAL, ICON_LINK_UNIFORM } from "./style-control-icons";
import { getMessages } from "../../../i18n";

export interface UniformFieldSide {
  readonly key: string;
  readonly label: string;
  readonly cssProp: string;
  readonly path: string;
}

export interface MountUniformFieldRowOptions {
  readonly doc: Document;
  readonly label: string;
  readonly sides: readonly UniformFieldSide[];
  readonly values: Record<string, unknown>;
  readonly dimensionPreset?: CssUnitPresetId;
  readonly modified?: boolean;
  readonly onReset: () => void;
  readonly onChange: (path: string, value: unknown) => void;
  readonly getTheme?: () => Theme | null | undefined;
  readonly previewScope?: Element | null;
}

export interface UniformFieldRowHandle {
  readonly root: HTMLElement;
  refresh(values: Record<string, unknown>): void;
  refreshThemePreviews(): void;
}

function pathVal(values: Record<string, unknown>, path: string): string {
  const raw = values[path];
  return raw == null ? "" : String(raw);
}

export function mountUniformDimensionRow(
  options: MountUniformFieldRowOptions,
): UniformFieldRowHandle {
  const { doc } = options;
  const m = getMessages().stylePanel;
  const presetConfig = UnitPickerController.toDimensionFieldExtra(
    options.dimensionPreset ?? "border",
  );

  const row = doc.createElement("div");
  row.className = "wm-sp-uniform-row";

  const header = createStyleFieldHeader({
    doc,
    label: options.label,
    modified: options.modified,
    onReset: options.onReset,
  });

  const modeSegment = createSegmentedControl({
    doc,
    name: `${options.label}-mode`,
    ariaLabel: `${options.label} modu`,
    options: [
      { value: "uniform", label: m.uniformSpacing, icon: ICON_LINK_UNIFORM },
      { value: "individual", label: m.individualSpacing, icon: ICON_LINK_INDIVIDUAL },
    ],
    value: "uniform",
    onChange: () => syncMode(),
  });
  modeSegment.root.classList.add("wm-sp-uniform-mode");

  const headerRow = doc.createElement("div");
  headerRow.className = "wm-sp-uniform-header";
  headerRow.append(header.root, modeSegment.root);

  const uniformWrap = doc.createElement("div");
  uniformWrap.className = "wm-sp-uniform-single";

  const uniformControl = createDimensionControl({
    doc,
    classes: GS_CONTROL_CLASSES,
    preset: options.dimensionPreset ?? "border",
    compact: true,
    themeTokens: presetConfig.themeTokens,
    getTheme: options.getTheme,
    previewScope: options.previewScope,
    onChange: () => {
      const value = uniformControl.readValue();
      for (const side of options.sides) {
        options.onChange(side.path, value === "" ? undefined : value);
      }
    },
  });

  uniformWrap.appendChild(uniformControl.root);

  const sidesWrap = doc.createElement("div");
  sidesWrap.className = "wm-sp-uniform-sides";
  sidesWrap.hidden = true;

  const sideControls = new Map<string, ReturnType<typeof createDimensionControl>>();

  for (const side of options.sides) {
    const sideEl = doc.createElement("div");
    sideEl.className = "wm-sp-uniform-side";

    const sideLabel = doc.createElement("span");
    sideLabel.className = "wm-sp-uniform-side-label";
    sideLabel.textContent = side.label;

    const control = createDimensionControl({
      doc,
      classes: GS_CONTROL_CLASSES,
      preset: options.dimensionPreset ?? "border",
      compact: true,
      themeTokens: presetConfig.themeTokens,
      getTheme: options.getTheme,
      previewScope: options.previewScope,
      onChange: () => {
        const raw = control.readValue();
        options.onChange(side.path, raw === "" ? undefined : raw);
      },
    });

    sideControls.set(side.path, control);
    sideEl.append(sideLabel, control.root);
    sidesWrap.appendChild(sideEl);
  }

  row.append(headerRow, uniformWrap, sidesWrap);

  const syncMode = () => {
    const individual = modeSegment.readValue() === "individual";
    uniformWrap.hidden = individual;
    sidesWrap.hidden = !individual;
  };

  const detectUniform = (values: Record<string, unknown>) => {
    const sideValues = options.sides.map((s) => pathVal(values, s.path));
    const allSame = sideValues.every((v) => v === sideValues[0]);
    const hasAny = sideValues.some((v) => v.trim() !== "");
    return allSame || !hasAny;
  };

  const refresh = (values: Record<string, unknown>) => {
    const uniform = detectUniform(values);
    modeSegment.writeValue(uniform ? "uniform" : "individual");
    syncMode();

    if (uniform) {
      const first = pathVal(values, options.sides[0]?.path ?? "");
      uniformControl.writeValue(first);
    } else {
      for (const side of options.sides) {
        sideControls.get(side.path)?.writeValue(pathVal(values, side.path));
      }
    }
  };

  refresh(options.values);

  return {
    root: row,
    refresh,
    refreshThemePreviews() {
      uniformControl.refreshTokenPreview();
      for (const c of sideControls.values()) c.refreshTokenPreview();
    },
  };
}

export interface MountUniformColorRowOptions {
  readonly doc: Document;
  readonly label: string;
  readonly sides: readonly UniformFieldSide[];
  readonly values: Record<string, unknown>;
  readonly shorthandPath?: string;
  readonly modified?: boolean;
  readonly inherited?: boolean;
  readonly onReset: () => void;
  readonly onChange: (path: string, value: unknown) => void;
  readonly getTheme?: () => import("../../../modules/theme/index").Theme | null | undefined;
  readonly previewScope?: Element | null;
}

export function mountUniformColorRow(
  options: MountUniformColorRowOptions,
): UniformFieldRowHandle {
  const { doc } = options;
  const m = getMessages().stylePanel;

  const row = doc.createElement("div");
  row.className = "wm-sp-uniform-row";

  const header = createStyleFieldHeader({
    doc,
    label: options.label,
    modified: options.modified,
    inherited: options.inherited,
    onReset: options.onReset,
  });

  const modeSegment = createSegmentedControl({
    doc,
    name: `${options.label}-color-mode`,
    ariaLabel: `${options.label} modu`,
    options: [
      { value: "uniform", label: m.uniformSpacing, icon: ICON_LINK_UNIFORM },
      { value: "individual", label: m.individualSpacing, icon: ICON_LINK_INDIVIDUAL },
    ],
    value: "uniform",
    onChange: () => syncMode(),
  });
  modeSegment.root.classList.add("wm-sp-uniform-mode");

  const headerRow = doc.createElement("div");
  headerRow.className = "wm-sp-uniform-header";
  headerRow.append(header.root, modeSegment.root);

  const uniformWrap = doc.createElement("div");
  uniformWrap.className = "wm-sp-uniform-single wm-sp-uniform-color-single";

  const uniformControl = createColorControl({
    doc,
    classes: GS_CONTROL_CLASSES,
    themeTokens: "colors",
    getTheme: options.getTheme,
    previewScope: options.previewScope,
    onChange: () => {
      const value = uniformControl.readValue();
      if (options.shorthandPath) {
        options.onChange(options.shorthandPath, value === "" ? undefined : value);
        for (const side of options.sides) {
          options.onChange(side.path, undefined);
        }
      } else {
        for (const side of options.sides) {
          options.onChange(side.path, value === "" ? undefined : value);
        }
      }
    },
  });
  uniformWrap.appendChild(uniformControl.root);

  const sidesWrap = doc.createElement("div");
  sidesWrap.className = "wm-sp-uniform-sides";
  sidesWrap.hidden = true;

  const sideControls = new Map<string, ReturnType<typeof createColorControl>>();

  for (const side of options.sides) {
    const sideEl = doc.createElement("div");
    sideEl.className = "wm-sp-uniform-side";

    const sideLabel = doc.createElement("span");
    sideLabel.className = "wm-sp-uniform-side-label";
    sideLabel.textContent = side.label;

    const control = createColorControl({
      doc,
      classes: GS_CONTROL_CLASSES,
      compact: true,
      onChange: () => {
        const raw = control.readValue();
        if (options.shorthandPath) {
          options.onChange(options.shorthandPath, undefined);
        }
        options.onChange(side.path, raw === "" ? undefined : raw);
      },
    });

    sideControls.set(side.path, control);
    sideEl.append(sideLabel, control.root);
    sidesWrap.appendChild(sideEl);
  }

  row.append(headerRow, uniformWrap, sidesWrap);

  const syncMode = () => {
    const individual = modeSegment.readValue() === "individual";
    uniformWrap.hidden = individual;
    sidesWrap.hidden = !individual;
  };

  const detectUniform = (values: Record<string, unknown>) => {
    const shorthand = options.shorthandPath
      ? pathVal(values, options.shorthandPath)
      : "";
    const sideValues = options.sides.map((s) => pathVal(values, s.path));
    const hasPerSide = sideValues.some((v) => v.trim() !== "");
    if (!hasPerSide) return true;
    const effective = sideValues.map((v) => v || shorthand);
    return effective.every((v) => v === effective[0]);
  };

  const resolveUniformValue = (values: Record<string, unknown>): string => {
    const shorthand = options.shorthandPath
      ? pathVal(values, options.shorthandPath)
      : "";
    for (const side of options.sides) {
      const v = pathVal(values, side.path);
      if (v.trim()) return v;
    }
    return shorthand;
  };

  const refresh = (values: Record<string, unknown>) => {
    const uniform = detectUniform(values);
    modeSegment.writeValue(uniform ? "uniform" : "individual");
    syncMode();

    if (uniform) {
      uniformControl.writeValue(resolveUniformValue(values));
    } else {
      const shorthand = options.shorthandPath
        ? pathVal(values, options.shorthandPath)
        : "";
      for (const side of options.sides) {
        const v = pathVal(values, side.path) || shorthand;
        sideControls.get(side.path)?.writeValue(v);
      }
    }
  };

  refresh(options.values);

  return {
    root: row,
    refresh,
    refreshThemePreviews() {
      uniformControl.refreshTokenPreview();
    },
  };
}
