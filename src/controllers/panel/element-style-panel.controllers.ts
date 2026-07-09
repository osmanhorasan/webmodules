/**
 * @fileoverview Element stil editör paneli (Stiller sekmesi)
 * @module panel/element-style-panel
 */
import type Editor from "../editor/editor.controllers";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { CANVAS_VIEWPORT_WIDTHS } from "../canvas/canvas-viewport.controllers";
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

const ICON_MOBILE = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="12.25" r="0.55" fill="currentColor"/></svg>`;
const ICON_TABLET = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2.5" width="10" height="11" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="11.75" r="0.55" fill="currentColor"/></svg>`;
const ICON_WEB = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M6 13.5h4M8 11v2.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;

const BREAKPOINT_OPTIONS: readonly {
  readonly editPreset: StyleEditPreset;
  readonly viewport: CanvasViewportPreset;
  readonly title: string;
  readonly icon: string;
}[] = [
  {
    editPreset: "mobile",
    viewport: "mobile",
    title: `Mobil (${CANVAS_VIEWPORT_WIDTHS.mobile}px)`,
    icon: ICON_MOBILE,
  },
  {
    editPreset: "tablet",
    viewport: "tablet",
    title: `Tablet (${CANVAS_VIEWPORT_WIDTHS.tablet}px)`,
    icon: ICON_TABLET,
  },
  {
    editPreset: "base",
    viewport: "full",
    title: "Web (tam genişlik)",
    icon: ICON_WEB,
  },
];

function viewportToEditPreset(viewport: CanvasViewportPreset): StyleEditPreset {
  if (viewport === "mobile" || viewport === "tablet") {
    return viewport;
  }
  return "base";
}

function editPresetToViewport(preset: StyleEditPreset): CanvasViewportPreset {
  if (preset === "mobile" || preset === "tablet") {
    return preset;
  }
  return "full";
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
    root.className = `${ELEMENT_STYLE_PANEL_ROOT_CLASS} wm-style-panel-themed`;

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

    const previewScope = options.editor.getCanvasContainer?.() ?? null;

    const getEditPreset = () => editPreset;

    const refreshThemePreviews = () => {
      for (const form of sectionForms.values()) {
        form.refreshThemePreviews();
      }
      boxModelMount?.refreshThemePreviews();
    };

    const setEditPreset = (
      preset: StyleEditPreset,
      opts?: { readonly syncViewport?: boolean },
    ) => {
      editPreset = preset;
      options.editor.setStyleEditPreset(preset);
      for (const [id, btn] of breakpointButtons) {
        const active = id === preset;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      }
      if (opts?.syncViewport) {
        options.editor.setCanvasViewport(editPresetToViewport(preset));
      }
      softRefresh();
    };

    for (const entry of BREAKPOINT_OPTIONS) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "wm-style-breakpoint-btn";
      btn.dataset.preset = entry.editPreset;
      btn.setAttribute("role", "tab");
      btn.title = entry.title;
      btn.setAttribute("aria-label", entry.title);
      btn.innerHTML = entry.icon;
      btn.addEventListener("click", () =>
        setEditPreset(entry.editPreset, { syncViewport: true }),
      );
      breakpointBar.appendChild(btn);
      breakpointButtons.set(entry.editPreset, btn);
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
          previewScope,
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
          variant: "global-styles",
          getTheme: () => options.editor.getTheme(),
          previewScope,
        });
        sectionForms.set(sectionId, form);
      }

      sectionEl.append(toggle, body);
      scroll.appendChild(sectionEl);
    };

    const updateBreakpointIndicators = (
      element: NonNullable<ReturnType<typeof options.editor.getSelectedElement>>,
    ) => {
      const indicators = ElementStyleController.getBreakpointIndicators(element);
      for (const [preset, btn] of breakpointButtons) {
        const dot = btn.querySelector(".wm-style-breakpoint-dot");
        dot?.remove();
        const isActive = preset === editPreset;
        const hasOverride =
          preset === "base"
            ? Boolean(indicators.desktop)
            : preset === "mobile" || preset === "tablet"
              ? Boolean(indicators[preset])
              : false;
        if (hasOverride && !isActive) {
          const indicator = doc.createElement("span");
          indicator.className = "wm-style-breakpoint-dot";
          indicator.title = "Bu ekran için kayıtlı özel stil var";
          btn.appendChild(indicator);
        }
      }
    };

    const filterSectionFields = (
      sectionId: StyleSectionId,
      fields: readonly StyleFieldDef[],
    ): StyleFieldDef[] => {
      if (sectionId !== "spacing") return [...fields];
      return fields.filter(
        (field) =>
          !field.path.startsWith("style.margin") &&
          !field.path.startsWith("style.padding"),
      );
    };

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

    const fullRender = () => {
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
      updateBreakpointIndicators(element);

      const fieldsBySection = new Map<StyleSectionId, StyleFieldDef[]>();
      for (const field of fields) {
        const list = fieldsBySection.get(field.sectionId) ?? [];
        list.push(field);
        fieldsBySection.set(field.sectionId, list);
      }

      for (const sectionId of getStyleSections()) {
        renderSection(
          sectionId,
          fieldsBySection.get(sectionId) ?? [],
          values,
          onChange,
        );
      }
    };

    const softRefresh = () => {
      const element = options.editor.getSelectedElement();
      if (!element) {
        fullRender();
        return;
      }

      const elementId = String(
        (element.attributes as Record<string, unknown>)["data-wm-element-id"] ?? "",
      );

      if (!elementId || elementId !== activeElementId || sectionForms.size === 0) {
        fullRender();
        return;
      }

      const fields = ElementStyleController.buildStyleFields(element);
      const values = ElementStyleController.getStyleValues(element, editPreset);
      updateBreakpointIndicators(element);

      const fieldsBySection = new Map<StyleSectionId, StyleFieldDef[]>();
      for (const field of fields) {
        const list = fieldsBySection.get(field.sectionId) ?? [];
        list.push(field);
        fieldsBySection.set(field.sectionId, list);
      }

      for (const sectionId of getStyleSections()) {
        const form = sectionForms.get(sectionId);
        if (!form) continue;
        form.update(filterSectionFields(sectionId, fieldsBySection.get(sectionId) ?? []), values);
      }

      boxModelMount?.refresh();
    };

    setEditPreset(editPreset);

    const onViewportChanged = () => {
      setEditPreset(viewportToEditPreset(options.editor.getCanvasViewport()));
    };

    const unsubscribeViewport = options.editor.on("viewport:changed", onViewportChanged);
    const unsubscribeTheme = options.editor.on("theme:applied", () => {
      refreshThemePreviews();
      softRefresh();
    });

    return {
      refresh: softRefresh,
      destroy() {
        unsubscribeViewport();
        unsubscribeTheme();
        destroySectionForms();
        root.remove();
      },
    };
  }
}
