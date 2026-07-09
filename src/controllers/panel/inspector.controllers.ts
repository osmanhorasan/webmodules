/**
 * @fileoverview Özellikler paneli — sayfa / element / bağlam yönlendiricisi
 * @module panel/inspector
 */
import type Editor from "../editor/editor.controllers";
import type { InspectorContext } from "../../modules/editor/editor.types";
import type { Page } from "../../modules/page/page.types";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import {
  PagePropertiesController,
  PAGE_PROPERTIES_ROOT_CLASS,
  type PagePropertiesMountResult,
} from "./page-properties.controllers";
import {
  ElementPropertiesController,
  ELEMENT_PROPERTIES_ROOT_CLASS,
  type ElementPropertiesMountResult,
} from "./element-properties.controllers";
import { InspectorContextController } from "./inspector-context.controllers";
import { EmptyStateController } from "../ui/empty-state.controllers";
import { getMessages } from "../../i18n";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const INSPECTOR_ROOT_CLASS = "wm-inspector-root" as const;

export interface InspectorMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onPageChange: (updates: Partial<Page>) => void;
  readonly page?: Page;
}

export interface InspectorMountResult {
  readonly root: HTMLElement;
  update(page?: Page): void;
  refresh(): void;
  destroy(): void;
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function resolveCurrentPage(editor: Editor, fallback?: Page): Page | undefined {
  const pageId = editor.getState().currentPage;
  if (!pageId) return undefined;
  const fromProject = editor.getProject().pages?.find((page) => page.id === pageId);
  return fromProject ?? fallback;
}

type InspectorMode = "page" | "element" | "context" | "empty";

export namespace InspectorController {
  export function mount(options: InspectorMountOptions): InspectorMountResult {
    const target = resolveMountTarget(options.container);
    const doc = target.ownerDocument;
    ensureWebmodulesStyles(doc);

    const root = doc.createElement("div");
    root.className = INSPECTOR_ROOT_CLASS;
    target.appendChild(root);

    const pageSlot = doc.createElement("div");
    pageSlot.className = "wm-inspector-slot";

    const elementSlot = doc.createElement("div");
    elementSlot.className = "wm-inspector-slot";

    const contextSlot = doc.createElement("div");
    contextSlot.className = "wm-inspector-slot";

    root.append(pageSlot, elementSlot, contextSlot);

    let pageMount: PagePropertiesMountResult | undefined;
    let elementMount: ElementPropertiesMountResult | undefined;
    let contextMount: ReturnType<typeof InspectorContextController.mount> | undefined;
    let mode: InspectorMode = "page";

    const clearSlots = () => {
      pageMount?.root.remove();
      elementMount?.destroy();
      elementMount = undefined;
      elementSlot.replaceChildren();
      contextMount?.destroy();
      contextMount = undefined;
      contextSlot.replaceChildren();
    };

    const showPage = () => {
      const currentPage = resolveCurrentPage(options.editor, options.page);
      if (mode === "page" && pageMount) {
        pageMount.update(currentPage);
        return;
      }

      mode = "page";
      clearSlots();

      if (!pageMount) {
        pageMount = PagePropertiesController.mount({
          container: pageSlot,
          page: currentPage,
          layoutOptions: (options.editor.getProject().layouts ?? []).map((l) => ({
            label: l.name,
            value: l.id,
          })),
          onChange: options.onPageChange,
        });
        return;
      }

      pageSlot.appendChild(pageMount.root);
      pageMount.update(currentPage);
    };

    const showInspectorEmpty = () => {
      if (mode === "empty" && elementSlot.querySelector(".wm-inspector-empty-root")) {
        return;
      }

      mode = "empty";
      clearSlots();
      pageMount?.root.remove();

      const wrap = doc.createElement("div");
      wrap.className = "wm-inspector-empty-root";
      elementSlot.appendChild(wrap);

      EmptyStateController.mount(wrap, {
        title: getMessages().empty.inspectorTitle,
        description: getMessages().empty.inspectorDescription,
        actions: [
          {
            label: getMessages().empty.inspectorPageSettings,
            primary: true,
            onClick: () => showPage(),
          },
        ],
      });
    };

    const showElement = () => {
      if (mode === "element" && elementMount) {
        elementMount.refresh();
        return;
      }

      mode = "element";
      clearSlots();
      pageMount?.root.remove();

      elementMount = ElementPropertiesController.mount({
        container: elementSlot,
        editor: options.editor,
      });
    };

    const showContext = (context: InspectorContext) => {
      mode = "context";
      clearSlots();
      pageMount?.root.remove();

      contextMount = InspectorContextController.mount(contextSlot, options.editor, context);
      if (!contextMount) {
        showPage();
      }
    };

    const sync = () => {
      const componentEditId = options.editor.getState().componentEditMode;
      if (componentEditId) {
        const selected = options.editor.getState().selectedElement;
        if (selected && options.editor.getSelectedElement()) {
          showElement();
          return;
        }
        showContext({ type: "component", id: componentEditId });
        return;
      }

      const layoutEditId = options.editor.getState().layoutEditMode;
      if (layoutEditId) {
        const selected = options.editor.getState().selectedElement;
        if (selected && options.editor.getSelectedElement()) {
          showElement();
          return;
        }
        showContext({ type: "layout", id: layoutEditId });
        return;
      }

      const ctx = options.editor.getState().inspectorContext;
      if (ctx && ctx.type !== "page" && ctx.type !== "element") {
        showContext(ctx);
        return;
      }

      const selected = options.editor.getState().selectedElement;
      if (selected && options.editor.getSelectedElement()) {
        showElement();
        return;
      }
      showInspectorEmpty();
    };

    sync();

    return {
      root,
      update(page?: Page) {
        if (mode === "page") {
          pageMount?.update(page ?? resolveCurrentPage(options.editor, options.page));
        } else if (mode === "element") {
          elementMount?.refresh();
        } else {
          contextMount?.refresh();
        }
      },
      refresh: sync,
      destroy() {
        pageMount?.destroy();
        elementMount?.destroy();
        contextMount?.destroy();
        root.remove();
      },
    };
  }
}

export { PAGE_PROPERTIES_ROOT_CLASS, ELEMENT_PROPERTIES_ROOT_CLASS };
