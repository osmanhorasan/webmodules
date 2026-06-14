/**
 * @fileoverview Layout görsel slot editörü overlay
 * @module panel/layout-editor
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type Editor from "../editor/editor.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const LAYOUT_EDITOR_OVERLAY_CLASS = "wm-layout-editor-overlay" as const;
export const LAYOUT_EDITOR_STYLES_ID = "wm-layout-editor-styles" as const;

export interface LayoutEditorMountOptions {
  readonly canvasContainer: HTMLElement;
  readonly editor: Editor;
  readonly layoutId: ID;
  readonly onClose: () => void;
}

export interface LayoutEditorMountResult {
  destroy(): void;
}

function renderStructureTree(el: Layout["structure"], depth = 0): string {
  const tag = el.tag ?? "div";
  const indent = "  ".repeat(depth);
  let out = `${indent}<${tag}>\n`;
  if (el.children) {
    for (const child of el.children) {
      if (typeof child === "object" && child && "tag" in child) {
        out += renderStructureTree(child as Layout["structure"], depth + 1);
      }
    }
  }
  out += `${indent}</${tag}>\n`;
  return out;
}

export namespace LayoutEditorController {
  export function mount(options: LayoutEditorMountOptions): LayoutEditorMountResult {
    const layout = options.editor.getProject().layouts?.find(
      (l) => l.id === options.layoutId,
    );
    if (!layout) {
      options.onClose();
      return { destroy: () => undefined };
    }

    const doc = options.canvasContainer.ownerDocument;
    ensureWebmodulesStyles(doc);

    const overlay = doc.createElement("div");
    overlay.className = LAYOUT_EDITOR_OVERLAY_CLASS;

    const header = doc.createElement("div");
    header.className = "wm-layout-editor-header";
    header.innerHTML = `<strong>Layout: ${layout.name}</strong>`;

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "Kapat";
    closeBtn.addEventListener("click", options.onClose);
    header.appendChild(closeBtn);

    const body = doc.createElement("div");
    body.className = "wm-layout-editor-body";

    const tree = doc.createElement("pre");
    tree.className = "wm-layout-tree";
    tree.textContent = renderStructureTree(layout.structure);

    const preview = doc.createElement("div");
    preview.className = "wm-layout-preview";

    let activeSlot: string | undefined;

    for (const [slotKey, slot] of Object.entries(layout.slots)) {
      const slotEl = doc.createElement("div");
      slotEl.className = "wm-layout-slot";
      slotEl.dataset.slotKey = slotKey;
      slotEl.textContent = `${slotKey}${slot.required ? " *" : ""}`;
      slotEl.addEventListener("click", () => {
        activeSlot = slotKey;
        for (const s of preview.querySelectorAll(".wm-layout-slot")) {
          s.classList.toggle("is-active", (s as HTMLElement).dataset.slotKey === slotKey);
        }
        options.editor.setInspectorContext({
          type: "layoutSlot",
          id: layout.id,
          slotKey,
        });
      });
      preview.appendChild(slotEl);
    }

    body.append(tree, preview);
    overlay.append(header, body);
    options.canvasContainer.style.position = "relative";
    options.canvasContainer.appendChild(overlay);

    options.editor.enterLayoutEditMode(layout.id);

    return {
      destroy() {
        options.editor.exitLayoutEditMode();
        overlay.remove();
      },
    };
  }
}

export function createLayoutFromTemplate(
  template: string,
  id: ID,
  name: string,
): Layout {
  const base = {
    id,
    name,
    structure: { tag: "div" as const, attributes: { class: "layout-root" }, children: [] as Layout["structure"][] },
    slots: {} as Layout["slots"],
  };

  if (template === "hmf") {
    return {
      ...base,
      description: "Header + Main + Footer",
      structure: {
        tag: "div",
        attributes: { class: "layout-hmf" },
        children: [
          { tag: "header", attributes: { "data-slot": "header" }, children: [] },
          { tag: "main", attributes: { "data-slot": "main" }, children: [] },
          { tag: "footer", attributes: { "data-slot": "footer" }, children: [] },
        ],
      },
      slots: {
        header: { description: "Üst alan", required: false },
        main: { description: "Ana içerik", required: true },
        footer: { description: "Alt alan", required: false },
      },
    };
  }

  if (template === "sidebar") {
    return {
      ...base,
      description: "Sidebar + Main",
      structure: {
        tag: "div",
        attributes: { class: "layout-sidebar" },
        children: [
          { tag: "aside", attributes: { "data-slot": "sidebar" }, children: [] },
          { tag: "main", attributes: { "data-slot": "main" }, children: [] },
        ],
      },
      slots: {
        sidebar: { description: "Yan panel", required: false },
        main: { description: "Ana içerik", required: true },
      },
    };
  }

  return {
    ...base,
    slots: { content: { description: "İçerik", required: true } },
    structure: {
      tag: "div",
      attributes: { "data-slot": "content" },
      children: [],
    },
  };
}
