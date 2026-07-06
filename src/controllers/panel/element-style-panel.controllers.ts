/**
 * @fileoverview Element stil editör paneli (Stiller sekmesi)
 * @module panel/element-style-panel
 */
import type Editor from "../editor/editor.controllers";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import {
  ElementStyleController,
  STYLE_SECTION_LABELS,
  type StyleFieldDef,
  type StyleSectionId,
  getStyleSections,
} from "../html/element-style.controllers";
import {
  type StyleEditPreset,
  hasBreakpointOverride,
} from "../html/responsive-style.helpers";
import {
  PropertyFormController,
  type PropertyFormMountResult,
} from "../ui/property-form/property-form.controllers";
import { StyleBoxModelController } from "./style-box-model.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const ELEMENT_STYLE_PANEL_ROOT_CLASS = "wm-element-style-panel-root" as const;

const ICON_CHEVRON = `<svg class="wm-gs-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;

const BREAKPOINT_OPTIONS: readonly { id: StyleEditPreset; label: string }[] = [
  { id: "base", label: "Base" },
  { id: "mobile", label: "Mobile" },
  { id: "tablet", label: "Tablet" },
  { id: "desktop", label: "Desktop" },
];

function viewportToEditPreset(viewport: CanvasViewportPreset): StyleEditPreset {
  if (viewport === "mobile" || viewport === "tablet" || viewport === "desktop") {
    return viewport;
  }
  return "base";
}

export interface ElementStylePanelMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
}

export interface ElementStylePanelMountResult {
  refresh(): void;
  destroy(): void;
}

export namespace ElementStylePanelController {
  export function mount(
    options: ElementStylePanelMountOptions,
  ): ElementStylePanelMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const root = doc.createElement("div");
    root.className = ELEMENT_STYLE_PANEL_ROOT_CLASS;

    const breakpointBar = doc.createElement("div");
    breakpointBar.className = "wm-style-breakpoint-bar";
    breakpointBar.setAttribute("role", "tablist");
    breakpointBar.setAttribute("aria-label", "Stil breakpoint");

    const scroll = doc.createElement("div");
    scroll.className = "wm-style-panel-scroll";

    root.append(breakpointBar, scroll);
    options.container.appendChild(root);

    let editPreset: StyleEditPreset = viewportToEditPreset(
      options.editor.getCanvasViewport(),
    );
    let activeElementId: string | undefined;
    const sectionForms = new Map<StyleSectionId, PropertyFormMountResult>();
    let boxModelMount: ReturnType<typeof StyleBoxModelController.mount> | undefined;
    const breakpointButtons = new Map<StyleEditPreset, HTMLButtonElement>();

    const getEditPreset = () => editPreset;

    const setEditPreset = (preset: StyleEditPreset) => {
      editPreset = preset;
      options.editor.setStyleEditPreset(preset);
      for (const [id, btn] of breakpointButtons) {
        const active = id === preset;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      }
      render();
    };

    for (const entry of BREAKPOINT_OPTIONS) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "wm-style-breakpoint-btn";
      btn.dataset.preset = entry.id;
      btn.setAttribute("role", "tab");
      btn.innerHTML = `<span>${entry.label}</span>`;
      btn.addEventListener("click", () => setEditPreset(entry.id));
      breakpointBar.appendChild(btn);
      breakpointButtons.set(entry.id, btn);
    }

    const destroySectionForms = () => {
      for (const form of sectionForms.values()) form.destroy();
      sectionForms.clear();
      boxModelMount?.destroy();
      boxModelMount = undefined;
    };

    const renderSection = (
      sectionId: StyleSectionId,
      fields: StyleFieldDef[],
      values: Record<string, unknown>,
      onChange: (path: string, value: unknown) => void,
    ) => {
      if (!fields.length) return;

      const sectionEl = doc.createElement("section");
      sectionEl.className = "wm-gs-section";
      if (sectionId === "layout" || sectionId === "size" || sectionId === "spacing") {
        sectionEl.classList.add("is-open");
      }

      const toggle = doc.createElement("button");
      toggle.type = "button";
      toggle.className = "wm-gs-section-toggle";
      toggle.innerHTML = `<span>${STYLE_SECTION_LABELS[sectionId]}</span>${ICON_CHEVRON}`;
      toggle.addEventListener("click", () => sectionEl.classList.toggle("is-open"));

      const body = doc.createElement("div");
      body.className = "wm-gs-section-body";

      if (sectionId === "spacing") {
        const boxHost = doc.createElement("div");
        boxHost.className = "wm-style-box-model-host";
        body.appendChild(boxHost);
        boxModelMount = StyleBoxModelController.mount({
          container: boxHost,
          editor: options.editor,
          getEditPreset,
        });
      }

      const formHost = doc.createElement("div");
      body.appendChild(formHost);

      const sectionFields = fields.filter((field) => {
        if (sectionId === "spacing") {
          return !field.path.startsWith("style.margin") && !field.path.startsWith("style.padding");
        }
        return true;
      });

      if (sectionFields.length) {
        const form = PropertyFormController.mount({
          container: formHost,
          fields: sectionFields,
          values,
          onChange,
          debounceMs: 200,
        });
        sectionForms.set(sectionId, form);
      }

      sectionEl.append(toggle, body);
      scroll.appendChild(sectionEl);
    };

    const render = () => {
      destroySectionForms();
      scroll.replaceChildren();

      const element = options.editor.getSelectedElement();
      if (!element) {
        activeElementId = undefined;
        const empty = doc.createElement("p");
        empty.className = "wm-style-panel-empty";
        empty.textContent = "Stil düzenlemek için bir öğe seçin.";
        scroll.appendChild(empty);
        return;
      }

      const elementId = String(
        (element.attributes as Record<string, unknown>)["data-wm-element-id"] ?? "",
      );
      activeElementId = elementId || activeElementId;

      const fields = ElementStyleController.buildStyleFields(element);
      const values = ElementStyleController.getStyleValues(element, editPreset);
      const indicators = ElementStyleController.getBreakpointIndicators(element);

      for (const [preset, btn] of breakpointButtons) {
        if (preset === "base") continue;
        const dot = btn.querySelector(".wm-style-breakpoint-dot");
        dot?.remove();
        if (indicators[preset]) {
          const indicator = doc.createElement("span");
          indicator.className = "wm-style-breakpoint-dot";
          indicator.title = "Override tanımlı";
          btn.appendChild(indicator);
        }
      }

      const onChange = (path: string, value: unknown) => {
        const current = options.editor.getSelectedElement();
        if (!current) return;
        const next = ElementStyleController.applyStylePatch(
          current,
          path,
          value,
          editPreset,
        );
        options.editor.updateSelectedElement({ attributes: next.attributes });
        boxModelMount?.refresh();
      };

      const fieldsBySection = new Map<StyleSectionId, StyleFieldDef[]>();
      for (const field of fields) {
        const list = fieldsBySection.get(field.sectionId) ?? [];
        list.push(field);
        fieldsBySection.set(field.sectionId, list);
      }

      for (const sectionId of getStyleSections()) {
        renderSection(sectionId, fieldsBySection.get(sectionId) ?? [], values, onChange);
      }
    };

    setEditPreset(editPreset);

    const onViewportChanged = () => {
      if (editPreset !== "base") {
        setEditPreset(viewportToEditPreset(options.editor.getCanvasViewport()));
      }
    };

    const unsubscribeViewport = options.editor.on("viewport:changed", onViewportChanged);

    return {
      refresh: render,
      destroy() {
        unsubscribeViewport();
        destroySectionForms();
        root.remove();
      },
    };
  }
}
