/**
 * @fileoverview Proje ve component CSS'ini canvas/önizlemeye enjekte eder
 * @module stylesheet/runtime
 */
import type { ID } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { Component } from "../../modules/component/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { BLOCK_COMPONENT_ATTR } from "../../modules/block/index";
import { transformViewportMediaQueriesForCanvas } from "./stylesheet-viewport.helpers";
import { scopeCssToSelector } from "./stylesheet-scope.helpers";
import { CANVAS_VIEWPORT_INNER_CLASS } from "../canvas/canvas-viewport.controllers";
import {
  collectDisabledExtensionIds,
  isOwnedByDisabledExtension,
} from "../extension/extension-content-visibility.helpers";

export const RUNTIME_STYLES_ID = "wm-runtime-styles" as const;

export interface RuntimeCssContext {
  readonly pageId?: ID;
  readonly componentId?: ID;
  readonly pageContent?: readonly HTMLElementTypes[];
  /** Canvas viewport genişliğine göre @media kurallarını @container'a çevir */
  readonly useCanvasViewportQueries?: boolean;
  /**
   * Aynı document’teki editör chrome’unu korumak için CSS’i canvas köküne scope et.
   * true → `.wm-canvas-viewport-inner`; string → özel seçici.
   */
  readonly scopeToCanvas?: boolean | string;
}

function decodeDataUrlCss(url: string): string {
  if (!url.startsWith("data:")) {
    return `@import url("${url.replace(/"/g, '\\"')}");`;
  }

  const commaIndex = url.indexOf(",");
  if (commaIndex === -1) return "";

  const meta = url.slice(5, commaIndex).toLowerCase();
  const payload = url.slice(commaIndex + 1);

  if (meta.includes("base64")) {
    try {
      return atob(payload);
    } catch {
      return "";
    }
  }

  try {
    return decodeURIComponent(payload);
  } catch {
    return payload;
  }
}

function resolveAssetCss(asset: Asset): string {
  const source = asset.url ?? asset.path;
  if (!source || typeof source !== "string") return "";
  return decodeDataUrlCss(source);
}

function collectGlobalAssetCss(
  project: ProjectSchema,
  assets: readonly Asset[] | undefined,
): string {
  const ids = project.config?.globalStyleAssetIds ?? [];
  if (!ids.length || !assets?.length) return "";

  const disabled = collectDisabledExtensionIds(project);
  const chunks: string[] = [];
  for (const id of ids) {
    const asset = assets.find((entry) => entry.id === id && entry.type === "style");
    if (!asset) continue;
    if (isOwnedByDisabledExtension(asset, disabled)) continue;
    const css = resolveAssetCss(asset);
    if (css) chunks.push(`/* asset: ${asset.name} */\n${css}`);
  }

  return chunks.join("\n\n");
}

function collectComponentStyles(
  components: readonly Component[] | undefined,
  componentIds: Iterable<ID>,
): string {
  if (!components?.length) return "";

  const idSet = new Set(componentIds);
  const chunks: string[] = [];

  for (const component of components) {
    if (!idSet.has(component.id)) continue;
    const css = component.styles?.trim();
    if (css) chunks.push(`/* component: ${component.name} */\n${css}`);
  }

  return chunks.join("\n\n");
}

function walkComponentIds(
  nodes: readonly HTMLElementTypes[] | undefined,
  ids: Set<ID>,
): void {
  if (!nodes?.length) return;

  for (const node of nodes) {
    const attrs = node.attributes as Record<string, unknown> | undefined;
    const linked = attrs?.[BLOCK_COMPONENT_ATTR];
    if (linked !== undefined && linked !== null) {
      ids.add(String(linked) as ID);
    }
    if (node.children?.length) {
      walkComponentIds(node.children, ids);
    }
  }
}

function collectPageComponentIds(
  project: ProjectSchema,
  pageId: ID | undefined,
  pageContent?: readonly HTMLElementTypes[],
): Set<ID> {
  const ids = new Set<ID>();

  if (pageContent?.length) {
    walkComponentIds(pageContent, ids);
    return ids;
  }

  if (!pageId) return ids;

  const page = project.pages?.find((entry) => entry.id === pageId);
  if (page?.content?.length) {
    walkComponentIds(page.content, ids);
  }

  return ids;
}

export namespace StylesheetRuntimeController {
  export function decodeStyleAssetContent(url: string): string {
    return decodeDataUrlCss(url);
  }

  export function collectRuntimeCss(
    project: ProjectSchema,
    context: RuntimeCssContext = {},
  ): string {
    const chunks: string[] = [];
    const globalCss = collectGlobalAssetCss(project, project.assets);
    if (globalCss) chunks.push(globalCss);

    const componentIds = collectPageComponentIds(
      project,
      context.pageId,
      context.pageContent,
    );

    if (context.componentId) {
      componentIds.add(context.componentId);
    }

    const componentCss = collectComponentStyles(project.components, componentIds);
    if (componentCss) chunks.push(componentCss);

    return chunks.filter(Boolean).join("\n\n");
  }

  export function injectRuntimeStyles(doc: Document, css: string): void {
    let style = doc.getElementById(RUNTIME_STYLES_ID) as HTMLStyleElement | null;

    if (!css.trim()) {
      style?.remove();
      return;
    }

    if (!style) {
      style = doc.createElement("style");
      style.id = RUNTIME_STYLES_ID;
    }

    style.textContent = css;
    // head sonuna: scoped CSS canvas’ta çalışır, editör chrome’una sızmaz
    doc.head.appendChild(style);
  }

  export function applyRuntimeStyles(
    doc: Document,
    project: ProjectSchema,
    context: RuntimeCssContext = {},
  ): void {
    let css = collectRuntimeCss(project, context);
    if (context.useCanvasViewportQueries) {
      css = transformViewportMediaQueriesForCanvas(css);
    }
    if (context.scopeToCanvas) {
      const scope =
        typeof context.scopeToCanvas === "string"
          ? context.scopeToCanvas
          : `.${CANVAS_VIEWPORT_INNER_CLASS}`;
      css = scopeCssToSelector(css, scope);
    }
    injectRuntimeStyles(doc, css);
  }

  export function containsTailwindDirectives(css: string): boolean {
    return /@tailwind\s+(base|components|utilities)\b/.test(css);
  }
}
