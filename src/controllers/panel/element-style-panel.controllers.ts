/**
 * @fileoverview Element stil editör paneli (Stiller sekmesi)
 * @module panel/element-style-panel
 */
import type Editor from "../editor/editor.controllers";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { CANVAS_VIEWPORT_WIDTHS } from "../canvas/canvas-viewport.controllers";
import {
  ElementStyleController,
  type StyleSectionId,
  getStyleSections,
} from "../html/element-style.controllers";
import {
  type StyleEditPreset,
  styleEditPresetToViewport,
  viewportToStyleEditPreset,
} from "../html/responsive-style.helpers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { getMessages } from "../../i18n";
import { StyleLayoutSectionController } from "./style-layout-section.controllers";
import { StyleSizeSectionController } from "./style-size-section.controllers";
import { StyleSpaceSectionController } from "./style-space-section.controllers";
import { StyleTypographySectionController } from "./style-typography-section.controllers";
import { StyleBackgroundSectionController } from "./style-background-section.controllers";
import { StyleBorderSectionController } from "./style-border-section.controllers";
import { StyleEffectsSectionController } from "./style-effects-section.controllers";
import {
  buildDefaultStyleBindOptions,
  pickStyleBindKey,
} from "../ui/style-controls/style-bind-picker.helpers";

export const ELEMENT_STYLE_PANEL_ROOT_CLASS = "wm-element-style-panel-root" as const;

const ICON_MOBILE = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="12.25" r="0.55" fill="currentColor"/></svg>`;
const ICON_TABLET = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2.5" width="10" height="11" rx="1.25" fill="none" stroke="currentColor" stroke-width="1.15"/><circle cx="8" cy="11.75" r="0.55" fill="currentColor"/></svg>`;
const ICON_DESKTOP = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M5.5 14h5M8 12v2" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_WEB = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="4" width="13" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M5 13h6" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;

function buildBreakpointOptions(): readonly {
  readonly editPreset: StyleEditPreset;
  readonly viewport: CanvasViewportPreset;
  readonly title: string;
  readonly hint: string;
  readonly icon: string;
}[] {
  const m = getMessages().stylePanel;
  return [
    {
      editPreset: "mobile",
      viewport: "mobile",
      title: `Mobil (${CANVAS_VIEWPORT_WIDTHS.mobile}px)`,
      hint: m.breakpointMobileHint,
      icon: ICON_MOBILE,
    },
    {
      editPreset: "tablet",
      viewport: "tablet",
      title: `Tablet (${CANVAS_VIEWPORT_WIDTHS.tablet}px)`,
      hint: m.breakpointTabletHint,
      icon: ICON_TABLET,
    },
    {
      editPreset: "desktop",
      viewport: "desktop",
      title: `Desktop (${CANVAS_VIEWPORT_WIDTHS.desktop}px)`,
      hint: m.breakpointDesktopHint,
      icon: ICON_DESKTOP,
    },
    {
      editPreset: "base",
      viewport: "full",
      title: m.breakpointBaseTitle,
      hint: m.breakpointBaseHint,
      icon: ICON_WEB,
    },
  ];
}

interface SectionHandle {
  refresh(): void;
  refreshThemePreviews(): void;
  destroy(): void;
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
    root.className = `${ELEMENT_STYLE_PANEL_ROOT_CLASS} wm-style-panel-themed wm-sp-panel`;

    const breakpointBar = doc.createElement("div");
    breakpointBar.className = "wm-style-breakpoint-bar wm-sp-breakpoint-bar";
    breakpointBar.setAttribute("role", "tablist");
    breakpointBar.setAttribute("aria-label", getMessages().stylePanel.breakpointAria);

    const scroll = doc.createElement("div");
    scroll.className = "wm-style-panel-scroll wm-sp-panel-scroll";

    root.append(breakpointBar, scroll);
    options.container.appendChild(root);

    let editPreset: StyleEditPreset = viewportToStyleEditPreset(
      options.editor.getCanvasViewport(),
    );
    let activeElementId: string | undefined;
    const sectionHandles = new Map<StyleSectionId, SectionHandle>();
    const breakpointButtons = new Map<StyleEditPreset, HTMLButtonElement>();

    const previewScope = options.editor.getCanvasContainer?.() ?? null;

    const getEditPreset = () => editPreset;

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
      softRefresh();
    };

    const onBindElement = (
      next: NonNullable<ReturnType<typeof options.editor.getSelectedElement>>,
    ) => {
      options.editor.updateSelectedElement({ attributes: next.attributes });
      softRefresh();
    };

    const pickStyleBindKeyForPanel = (current?: string) =>
      pickStyleBindKey(buildDefaultStyleBindOptions(), current);

    const destroySections = () => {
      for (const handle of sectionHandles.values()) handle.destroy();
      sectionHandles.clear();
    };

    const mountSection = (sectionId: StyleSectionId) => {
      const common = {
        container: scroll,
        editor: options.editor,
        getEditPreset,
        onChange,
        onBindElement,
        pickStyleBindKey: pickStyleBindKeyForPanel,
        previewScope,
      };

      switch (sectionId) {
        case "layout": {
          const handle = StyleLayoutSectionController.mount({
            ...common,
            open: true,
            onDisplayChange: () => softRefresh(),
          });
          if (handle) sectionHandles.set(sectionId, handle);
          break;
        }
        case "size": {
          const handle = StyleSizeSectionController.mount({ ...common, open: true });
          if (handle) sectionHandles.set(sectionId, handle);
          break;
        }
        case "spacing": {
          const handle = StyleSpaceSectionController.mount({ ...common, open: true });
          sectionHandles.set(sectionId, handle);
          break;
        }
        case "typography": {
          const handle = StyleTypographySectionController.mount({ ...common, open: false });
          if (handle) sectionHandles.set(sectionId, handle);
          break;
        }
        case "colors": {
          const handle = StyleBackgroundSectionController.mount({ ...common, open: false });
          if (handle) sectionHandles.set(sectionId, handle);
          break;
        }
        case "border": {
          const handle = StyleBorderSectionController.mount({ ...common, open: false });
          if (handle) sectionHandles.set(sectionId, handle);
          break;
        }
        case "effects": {
          const handle = StyleEffectsSectionController.mount({ ...common, open: false });
          if (handle) sectionHandles.set(sectionId, handle);
          break;
        }
        default:
          break;
      }
    };

    const refreshThemePreviews = () => {
      for (const handle of sectionHandles.values()) {
        handle.refreshThemePreviews();
      }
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
        options.editor.setCanvasViewport(styleEditPresetToViewport(preset));
      }
      softRefresh();
    };

    for (const entry of buildBreakpointOptions()) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "wm-style-breakpoint-btn";
      btn.dataset.preset = entry.editPreset;
      btn.setAttribute("role", "tab");
      btn.title = `${entry.title}\n${entry.hint}`;
      btn.setAttribute("aria-label", entry.title);
      btn.innerHTML = entry.icon;
      btn.addEventListener("click", () =>
        setEditPreset(entry.editPreset, { syncViewport: true }),
      );
      breakpointBar.appendChild(btn);
      breakpointButtons.set(entry.editPreset, btn);
    }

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
            ? false
            : preset === "mobile" || preset === "tablet" || preset === "desktop"
              ? Boolean(indicators[preset])
              : false;
        if (hasOverride && !isActive) {
          const indicator = doc.createElement("span");
          indicator.className = "wm-style-breakpoint-dot";
          indicator.title = getMessages().stylePanel.breakpointOverrideHint;
          btn.appendChild(indicator);
        }
      }
    };

    const fullRender = () => {
      destroySections();
      scroll.replaceChildren();

      const element = options.editor.getSelectedElement();
      if (!element) {
        activeElementId = undefined;
        const empty = doc.createElement("p");
        empty.className = "wm-style-panel-empty";
        empty.textContent = getMessages().stylePanel.empty;
        scroll.appendChild(empty);
        return;
      }

      const elementId = String(
        (element.attributes as Record<string, unknown>)["data-wm-element-id"] ?? "",
      );
      activeElementId = elementId || activeElementId;
      updateBreakpointIndicators(element);

      for (const sectionId of getStyleSections()) {
        mountSection(sectionId);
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

      if (!elementId || elementId !== activeElementId || sectionHandles.size === 0) {
        fullRender();
        return;
      }

      updateBreakpointIndicators(element);
      for (const handle of sectionHandles.values()) {
        handle.refresh();
      }
    };

    setEditPreset(editPreset);

    const onViewportChanged = () => {
      setEditPreset(viewportToStyleEditPreset(options.editor.getCanvasViewport()));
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
        destroySections();
        root.remove();
      },
    };
  }
}
