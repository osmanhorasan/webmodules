/**
 * @fileoverview Margin/padding box model editörü
 * @module panel/style-box-model
 */
import type Editor from "../editor/editor.controllers";
import { ElementStyleController } from "../html/element-style.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import { createDimensionControl } from "../ui/form-controls/form-controls.helpers";

const SIDES = ["top", "right", "bottom", "left"] as const;
type Side = (typeof SIDES)[number];

const SIDE_LABELS: Record<Side, string> = {
  top: "Üst",
  right: "Sağ",
  bottom: "Alt",
  left: "Sol",
};

const MARGIN_PROPS: Record<Side, string> = {
  top: "margin-top",
  right: "margin-right",
  bottom: "margin-bottom",
  left: "margin-left",
};

const PADDING_PROPS: Record<Side, string> = {
  top: "padding-top",
  right: "padding-right",
  bottom: "padding-bottom",
  left: "padding-left",
};

interface SideControl {
  readonly root: HTMLElement;
  readonly readValue: () => string;
  readonly writeValue: (value: unknown) => void;
  readonly refreshTokenPreview: () => void;
}

export interface StyleBoxModelMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
  readonly previewScope?: Element | null;
}

export interface StyleBoxModelMountResult {
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

export namespace StyleBoxModelController {
  export function mount(options: StyleBoxModelMountOptions): StyleBoxModelMountResult {
    const doc = options.container.ownerDocument;
    const root = doc.createElement("div");
    root.className = "wm-style-box-model";
    options.container.appendChild(root);

    const legend = doc.createElement("div");
    legend.className = "wm-style-box-model-legend";
    legend.setAttribute("aria-hidden", "true");
    legend.innerHTML = `
      <div class="wm-style-box-model-legend-margin">
        <span class="wm-style-box-model-legend-tag">margin</span>
        <div class="wm-style-box-model-legend-padding">
          <span class="wm-style-box-model-legend-tag">padding</span>
          <div class="wm-style-box-model-legend-core">içerik</div>
        </div>
      </div>
    `;

    const marginControls: Partial<Record<Side, SideControl>> = {};
    const paddingControls: Partial<Record<Side, SideControl>> = {};

    const applySide = (cssProp: string, value: string) => {
      const element = options.editor.getSelectedElement();
      if (!element) return;
      const preset = options.getEditPreset();
      const path = `style.${cssProp.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}`;
      const next = ElementStyleController.applyStylePatch(element, path, value, preset);
      options.editor.updateSelectedElement({ attributes: next.attributes });
    };

    const createSideControl = (kind: "margin" | "padding", side: Side): SideControl => {
      const cssProp = kind === "margin" ? MARGIN_PROPS[side] : PADDING_PROPS[side];
      const dimension = createDimensionControl({
        doc,
        preset: "spacing",
        compact: true,
        getTheme: () => options.editor.getTheme(),
        previewScope: options.previewScope,
        placeholder: "0",
        onChange: () => applySide(cssProp, dimension.readValue()),
      });

      const wrap = doc.createElement("div");
      wrap.className = "wm-style-box-model-field";

      dimension.root.classList.add(
        `wm-style-box-model-input-wrap`,
        `wm-style-box-model-${kind}-${side}`,
      );
      dimension.root.setAttribute("aria-label", `${kind} ${SIDE_LABELS[side]}`);

      const label = doc.createElement("span");
      label.className = "wm-style-box-model-field-label";
      label.textContent = SIDE_LABELS[side];

      wrap.append(label, dimension.root);

      const control: SideControl = {
        root: wrap,
        readValue: dimension.readValue,
        writeValue: dimension.writeValue,
        refreshTokenPreview: dimension.refreshTokenPreview,
      };

      dimension.valueInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          applySide(cssProp, dimension.readValue());
        }
      });

      dimension.unitSelect.addEventListener("change", () => {
        applySide(cssProp, dimension.readValue());
      });

      return control;
    };

    const buildGroup = (
      title: string,
      kind: "margin" | "padding",
      store: Partial<Record<Side, SideControl>>,
    ): HTMLElement => {
      const group = doc.createElement("section");
      group.className = `wm-style-box-model-group is-${kind}`;

      const heading = doc.createElement("h4");
      heading.className = "wm-style-box-model-group-title";
      heading.textContent = title;

      const grid = doc.createElement("div");
      grid.className = "wm-style-box-model-grid";

      for (const side of SIDES) {
        const control = createSideControl(kind, side);
        store[side] = control;
        grid.appendChild(control.root);
      }

      group.append(heading, grid);
      return group;
    };

    root.append(
      legend,
      buildGroup("Margin", "margin", marginControls),
      buildGroup("Padding", "padding", paddingControls),
    );

    const refresh = () => {
      const element = options.editor.getSelectedElement();
      if (!element) {
        for (const side of SIDES) {
          marginControls[side]?.writeValue("");
          paddingControls[side]?.writeValue("");
        }
        return;
      }

      const preset = options.getEditPreset();
      const values = ElementStyleController.getStyleValues(element, preset);
      for (const side of SIDES) {
        marginControls[side]?.writeValue(
          values[`style.margin${side.charAt(0).toUpperCase()}${side.slice(1)}`] ?? "",
        );
        paddingControls[side]?.writeValue(
          values[`style.padding${side.charAt(0).toUpperCase()}${side.slice(1)}`] ?? "",
        );
      }
    };

    const refreshThemePreviews = () => {
      for (const side of SIDES) {
        marginControls[side]?.refreshTokenPreview();
        paddingControls[side]?.refreshTokenPreview();
      }
    };

    refresh();

    return {
      refresh,
      refreshThemePreviews,
      destroy() {
        root.remove();
      },
    };
  }
}
