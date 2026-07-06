/**
 * @fileoverview Kod editörü serileştirme ve uygulama yardımcıları
 * @module editor/code-editor
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import JsonConverter from "../common/bundle";
import { HTMLElementControllers } from "../html/index";
import { BlockControllers } from "../block/block.controllers";
import {
  HtmlImportError,
  parseHtmlToComponentTree,
} from "../html/html-deserializer.helpers";
import { cloneElementForTemplate } from "./element-clone.helpers";
import type Editor from "./editor.controllers";

export type CodeEditorFormat = "json" | "html";

export type CodeEditorTarget =
  | { readonly type: "page"; readonly pageId: ID }
  | { readonly type: "component"; readonly componentId: ID }
  | { readonly type: "layout"; readonly layoutId: ID };

export interface CodeEditorSnapshot {
  readonly target: CodeEditorTarget;
  readonly format: CodeEditorFormat;
  readonly content: string;
  readonly label: string;
}

function elementsToHtml(elements: readonly HTMLElementTypes[]): string {
  return elements
    .map((element) =>
      JsonConverter.convertToElement(cloneElementForTemplate(element)),
    )
    .join("\n");
}

function validateElementTree(node: unknown): node is HTMLElementTypes {
  if (!node || typeof node !== "object") return false;
  const candidate = node as HTMLElementTypes;
  if (!HTMLElementControllers.validate(candidate)) return false;
  if (candidate.children) {
    for (const child of candidate.children) {
      if (!validateElementTree(child)) return false;
    }
  }
  return true;
}

function validateElementArray(nodes: unknown): nodes is HTMLElementTypes[] {
  if (!Array.isArray(nodes)) return false;
  return nodes.every((node) => validateElementTree(node));
}

const HTML_IMPORT_ROOT_CLASS = "wm-import-root";

function isHtmlImportRoot(element: HTMLElementTypes): boolean {
  if (element.tag !== "div" || !element.children?.length) return false;
  const cls = element.attributes?.class;
  if (typeof cls !== "string") return false;
  return cls.split(/\s+/).includes(HTML_IMPORT_ROOT_CLASS);
}

export function resolvePageElementsFromHtml(
  element: HTMLElementTypes,
): HTMLElementTypes[] {
  if (isHtmlImportRoot(element)) {
    return [...element.children!];
  }
  return [element];
}

export function resolveCodeEditorTarget(editor: Editor): CodeEditorTarget | null {
  const state = editor.getState();
  if (state.componentEditMode) {
    return { type: "component", componentId: state.componentEditMode };
  }
  if (state.layoutEditMode) {
    return { type: "layout", layoutId: state.layoutEditMode };
  }
  const pageId = state.currentPage;
  if (pageId) {
    return { type: "page", pageId };
  }
  return null;
}

export function buildCodeEditorSnapshot(
  editor: Editor,
  format: CodeEditorFormat,
): CodeEditorSnapshot | null {
  const target = resolveCodeEditorTarget(editor);
  if (!target) return null;

  const project = editor.getProject();

  if (target.type === "component") {
    const component = project.components?.find((entry) => entry.id === target.componentId);
    if (!component) return null;
    const content =
      format === "json"
        ? JSON.stringify(cloneElementForTemplate(component.element), null, 2)
        : elementsToHtml([component.element]);
    return {
      target,
      format,
      content,
      label: `Component: ${component.name}`,
    };
  }

  if (target.type === "layout") {
    const layout = project.layouts?.find((entry) => entry.id === target.layoutId);
    if (!layout) return null;
    const content =
      format === "json"
        ? JSON.stringify(cloneElementForTemplate(layout.structure), null, 2)
        : elementsToHtml([layout.structure]);
    return {
      target,
      format,
      content,
      label: `Layout: ${layout.name}`,
    };
  }

  const page = project.pages?.find((entry) => entry.id === target.pageId);
  if (!page) return null;
  const content =
    format === "json"
      ? JSON.stringify(
          (page.content ?? []).map((element) => cloneElementForTemplate(element)),
          null,
          2,
        )
      : elementsToHtml(page.content ?? []);

  return {
    target,
    format,
    content,
    label: `Sayfa: ${page.title}`,
  };
}

export interface ApplyCodeEditorResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly warnings?: readonly string[];
}

export function applyCodeEditorContent(
  editor: Editor,
  target: CodeEditorTarget,
  format: CodeEditorFormat,
  content: string,
): ApplyCodeEditorResult {
  const trimmed = content.trim();
  if (!trimmed) {
    return { ok: false, error: "Kod alanı boş." };
  }

  const doc = editor.getCanvasContainer().ownerDocument;

  try {
    if (format === "html") {
      return applyHtmlContent(editor, target, trimmed, doc);
    }
    return applyJsonContent(editor, target, trimmed);
  } catch (error) {
    const message =
      error instanceof SyntaxError
        ? "Geçersiz JSON sözdizimi."
        : error instanceof Error
          ? error.message
          : "Kod uygulanamadı.";
    return { ok: false, error: message };
  }
}

function applyJsonContent(
  editor: Editor,
  target: CodeEditorTarget,
  content: string,
): ApplyCodeEditorResult {
  const parsed = JSON.parse(content) as unknown;

  if (target.type === "component") {
    if (!validateElementTree(parsed)) {
      return { ok: false, error: "Geçerli bir element JSON nesnesi girin." };
    }
    const prepared = BlockControllers.prepareElementForEditor(
      parsed,
      `el-${Date.now()}` as ID,
      target.componentId,
    );
    editor.updateComponent(target.componentId, { element: prepared });
    if (editor.getState().componentEditMode === target.componentId) {
      editor.renderComponentCanvas(target.componentId);
    }
    return { ok: true };
  }

  if (target.type === "layout") {
    if (!validateElementTree(parsed)) {
      return { ok: false, error: "Geçerli bir layout yapı JSON nesnesi girin." };
    }
    editor.updateLayout(target.layoutId, { structure: parsed });
    if (editor.getState().layoutEditMode === target.layoutId) {
      editor.renderLayoutCanvas(target.layoutId);
    }
    return { ok: true };
  }

  if (!validateElementArray(parsed)) {
    return { ok: false, error: "Geçerli bir element dizisi JSON girin." };
  }

  const prepared = parsed.map((element) =>
    BlockControllers.prepareElementForEditor(
      element,
      `el-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` as ID,
    ),
  );
  editor.updatePage(target.pageId, { content: prepared });
  editor.renderPage(target.pageId);
  return { ok: true };
}

function applyHtmlContent(
  editor: Editor,
  target: CodeEditorTarget,
  content: string,
  doc: Document,
): ApplyCodeEditorResult {
  let parsed;
  try {
    parsed = parseHtmlToComponentTree(content, doc);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof HtmlImportError ? error.message : "HTML ayrıştırılamadı.",
    };
  }

  if (target.type === "component") {
    const prepared = BlockControllers.prepareElementForEditor(
      parsed.element,
      `el-${Date.now()}` as ID,
      target.componentId,
    );
    const updates: { element: HTMLElementTypes; styles?: string } = { element: prepared };
    if (parsed.extractedStyles.trim()) {
      const component = editor.getProject().components?.find(
        (entry) => entry.id === target.componentId,
      );
      const existing = component?.styles?.trim() ?? "";
      updates.styles = existing
        ? `${existing}\n\n${parsed.extractedStyles.trim()}`
        : parsed.extractedStyles.trim();
    }
    editor.updateComponent(target.componentId, updates);
    if (editor.getState().componentEditMode === target.componentId) {
      editor.renderComponentCanvas(target.componentId);
    }
    return { ok: true, warnings: parsed.warnings };
  }

  if (target.type === "layout") {
    editor.updateLayout(target.layoutId, { structure: parsed.element });
    if (editor.getState().layoutEditMode === target.layoutId) {
      editor.renderLayoutCanvas(target.layoutId);
    }
    return { ok: true, warnings: parsed.warnings };
  }

  const elements = resolvePageElementsFromHtml(parsed.element);

  const prepared = elements.map((element) =>
    BlockControllers.prepareElementForEditor(
      element,
      `el-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` as ID,
    ),
  );
  editor.updatePage(target.pageId, { content: prepared });
  editor.renderPage(target.pageId);
  return { ok: true, warnings: parsed.warnings };
}
