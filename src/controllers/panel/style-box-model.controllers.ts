/**
 * @fileoverview Margin/padding box model mini editörü
 * @module panel/style-box-model
 */
import type Editor from "../editor/editor.controllers";
import type { HTMLElementTypes } from "../../modules/html/index";
import { ElementStyleController } from "../html/element-style.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";

const SIDES = ["top", "right", "bottom", "left"] as const;
type Side = (typeof SIDES)[number];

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

    const diagram = doc.createElement("div");
    diagram.className = "wm-style-box-model-diagram";

    const marginRing = doc.createElement("div");
    marginRing.className = "wm-style-box-model-ring wm-style-box-model-margin";
    const paddingRing = doc.createElement("div");
    paddingRing.className = "wm-style-box-model-ring wm-style-box-model-padding";
    const core = doc.createElement("div");
    core.className = "wm-style-box-model-core";
    core.textContent = "Content";

    const marginInputs: Partial<Record<Side, HTMLInputElement>> = {};
    const paddingInputs: Partial<Record<Side, HTMLInputElement>> = {};

    const placeInput = (
      parent: HTMLElement,
      side: Side,
      kind: "margin" | "padding",
    ): HTMLInputElement => {
      const input = doc.createElement("input");
      input.type = "text";
      input.className = `wm-style-box-model-input wm-style-box-model-${kind}-${side}`;
      input.placeholder = "0";
      input.setAttribute("aria-label", `${kind} ${side}`);
      parent.appendChild(input);
      return input;
    };

    for (const side of SIDES) {
      marginInputs[side] = placeInput(marginRing, side, "margin");
      paddingInputs[side] = placeInput(paddingRing, side, "padding");
    }

    paddingRing.appendChild(core);
    marginRing.appendChild(paddingRing);
    diagram.appendChild(marginRing);
    root.appendChild(diagram);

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
