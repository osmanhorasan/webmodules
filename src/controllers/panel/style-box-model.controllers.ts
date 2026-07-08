/**
 * @fileoverview Margin/padding box model editörü
 * @module panel/style-box-model
 */
import type Editor from "../editor/editor.controllers";
import { ElementStyleController } from "../html/element-style.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";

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

export interface StyleBoxModelMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly getEditPreset: () => StyleEditPreset;
}

export interface StyleBoxModelMountResult {
  refresh(): void;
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

    const marginInputs: Partial<Record<Side, HTMLInputElement>> = {};
    const paddingInputs: Partial<Record<Side, HTMLInputElement>> = {};

    const createField = (
      kind: "margin" | "padding",
      side: Side,
    ): { wrap: HTMLLabelElement; input: HTMLInputElement } => {
      const wrap = doc.createElement("label");
      wrap.className = "wm-style-box-model-field";

      const label = doc.createElement("span");
      label.className = "wm-style-box-model-field-label";
      label.textContent = SIDE_LABELS[side];

      const input = doc.createElement("input");
      input.type = "text";
      input.className = `wm-style-box-model-input wm-style-box-model-${kind}-${side}`;
      input.placeholder = "0";
      input.setAttribute("aria-label", `${kind} ${SIDE_LABELS[side]}`);
      input.autocomplete = "off";
      input.spellcheck = false;

      wrap.append(label, input);
      return { wrap, input };
    };

    const buildGroup = (
      title: string,
      kind: "margin" | "padding",
      store: Partial<Record<Side, HTMLInputElement>>,
    ): HTMLElement => {
      const group = doc.createElement("section");
      group.className = `wm-style-box-model-group is-${kind}`;

      const heading = doc.createElement("h4");
      heading.className = "wm-style-box-model-group-title";
      heading.textContent = title;

      const grid = doc.createElement("div");
      grid.className = "wm-style-box-model-grid";

      for (const side of SIDES) {
        const { wrap, input } = createField(kind, side);
        store[side] = input;
        grid.appendChild(wrap);
      }

      group.append(heading, grid);
      return group;
    };

    root.append(
      legend,
      buildGroup("Margin", "margin", marginInputs),
      buildGroup("Padding", "padding", paddingInputs),
    );

    const applySide = (cssProp: string, value: string) => {
      const element = options.editor.getSelectedElement();
      if (!element) return;
      const preset = options.getEditPreset();
      const path = `style.${cssProp.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}`;
      const next = ElementStyleController.applyStylePatch(element, path, value, preset);
      options.editor.updateSelectedElement({ attributes: next.attributes });
    };

    const bindInput = (input: HTMLInputElement, cssProp: string) => {
      input.addEventListener("change", () => applySide(cssProp, input.value.trim()));
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          applySide(cssProp, input.value.trim());
        }
      });
    };

    for (const side of SIDES) {
      bindInput(marginInputs[side]!, MARGIN_PROPS[side]);
      bindInput(paddingInputs[side]!, PADDING_PROPS[side]);
    }

    const refresh = () => {
      const element = options.editor.getSelectedElement();
      if (!element) {
        for (const side of SIDES) {
          marginInputs[side]!.value = "";
          paddingInputs[side]!.value = "";
        }
        return;
      }

      const preset = options.getEditPreset();
      const values = ElementStyleController.getStyleValues(element, preset);
      for (const side of SIDES) {
        marginInputs[side]!.value =
          values[`style.margin${side.charAt(0).toUpperCase()}${side.slice(1)}`] ?? "";
        paddingInputs[side]!.value =
          values[`style.padding${side.charAt(0).toUpperCase()}${side.slice(1)}`] ?? "";
      }
    };

    refresh();

    return {
      refresh,
      destroy() {
        root.remove();
      },
    };
  }
}
