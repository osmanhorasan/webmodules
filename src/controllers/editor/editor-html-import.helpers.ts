/**
 * @fileoverview HTML → component toolbar submit pipeline
 * @module editor/html-import
 */
import type { Asset } from "../../modules/asset/index";
import type { Component } from "../../modules/component/index";
import type { ID, Path, Timestamp } from "../../modules/common/index";
import { resolveComponentGroupChoice } from "../../modules/component/component-group.helpers";
import { BlockControllers } from "../block/block.controllers";
import { ComponentControllers } from "../component/component.controllers";
import {
  HtmlImportError,
  parseHtmlToComponentTree,
} from "../html/html-deserializer.helpers";
import {
  encodeCssAsDataUrl,
  evaluateCssImport,
  elementTreeHasClassAttributes,
  htmlSourceHasClassAttributes,
  type CssImportEvaluation,
} from "../stylesheet/tailwind-import.helpers";

export type HtmlImportSubmitResult =
  | { status: "empty" }
  | { status: "parse-error"; message: string }
  | { status: "blocked"; evaluation: CssImportEvaluation }
  | {
      status: "ok";
      component: Component;
      mergedStyles: string;
      warnings: readonly string[];
      evaluation: CssImportEvaluation;
      name: string;
    };

export function runHtmlImportSubmitPipeline(params: {
  values: Record<string, unknown>;
  document: Document;
  existingGroups: readonly string[];
  componentId: ID;
  elementId: ID;
}): HtmlImportSubmitResult {
  const html = String(params.values.html ?? "").trim();
  if (!html) return { status: "empty" };

  const pastedCss = String(params.values.css ?? "").trim();
  let parsed;
  try {
    parsed = parseHtmlToComponentTree(html, params.document);
  } catch (error) {
    const message =
      error instanceof HtmlImportError
        ? error.message
        : "HTML içe aktarılamadı.";
    return { status: "parse-error", message };
  }

  const htmlHasClasses =
    htmlSourceHasClassAttributes(html) ||
    elementTreeHasClassAttributes(parsed.element);

  const evaluation = evaluateCssImport({
    extractedStyles: parsed.extractedStyles,
    pastedCss,
    htmlHasClasses,
  });

  if (evaluation.blocked) {
    return { status: "blocked", evaluation };
  }

  const prepared = BlockControllers.prepareElementForEditor(
    parsed.element,
    params.elementId,
    params.componentId,
  );

  const mergedStyles = evaluation.mergedCss.trim();
  const name = String(params.values.name ?? "Component");
  const category = params.values.category as Component["category"];
  const component = ComponentControllers.create(params.componentId, name, prepared, {
    category,
    group: resolveComponentGroupChoice(params.values.group, params.existingGroups),
    ...(mergedStyles ? { styles: mergedStyles } : {}),
    metadata: {
      id: params.componentId,
      type: "component",
      category,
      label: name,
      description: "HTML içe aktarımı",
    },
  });

  return {
    status: "ok",
    component,
    mergedStyles,
    warnings: parsed.warnings,
    evaluation,
    name,
  };
}

export function buildHtmlImportGlobalStyleAsset(params: {
  id: ID;
  name: string;
  css: string;
  createdAt: Timestamp;
}): Asset {
  const dataUrl = encodeCssAsDataUrl(params.css) as Path;
  return {
    id: params.id,
    name: `${params.name} styles.css`,
    type: "style",
    path: dataUrl,
    url: dataUrl,
    size: params.css.length,
    mimeType: "text/css",
    metadata: { applyGlobally: true, format: "css" },
    createdAt: params.createdAt,
  };
}

export function shouldOpenImportedComponentInEditor(
  values: Record<string, unknown>,
): boolean {
  return values.openInEditor !== false;
}

export function shouldRegisterImportedGlobalStyle(
  values: Record<string, unknown>,
  mergedStyles: string,
): boolean {
  return Boolean(values.alsoRegisterGlobalStyle && mergedStyles);
}
