/**
 * @fileoverview Tailwind / derlenmiş CSS içe aktarma doğrulama ve birleştirme
 * @module stylesheet/tailwind-import
 */
import type { HTMLElementTypes } from "../../modules/html/index";
import { StylesheetRuntimeController } from "./stylesheet-runtime.controllers";

export interface CssImportEvaluation {
  /** @tailwind direktifi — import engellenmeli */
  readonly blocked: boolean;
  readonly preflightWarning: boolean;
  /** HTML'de class var ama birleştirilmiş CSS boş */
  readonly missingCssWarning: boolean;
  readonly mergedCss: string;
}

/** `<style>` + modal CSS birleşimi */
export function mergeComponentImportStyles(
  extractedStyles: string,
  pastedCss: string,
): string {
  return [extractedStyles.trim(), pastedCss.trim()].filter(Boolean).join("\n\n");
}

/** Tailwind Preflight / agresif global reset şüphesi */
export function looksLikeTailwindPreflight(css: string): boolean {
  const source = css.trim();
  if (!source) return false;

  if (/@tailwind\s+base\b/i.test(source)) return true;
  if (/\/\*\s*!?\s*tailwindcss\s+base/i.test(source)) return true;

  // Klasik Preflight: *, ::before, ::after { … box-sizing / border: 0 … }
  const hasUniversalPseudo =
    /\*\s*,\s*::before\s*,\s*::after/i.test(source) ||
    /\*\s*,\s*:before\s*,\s*:after/i.test(source);
  const hasBoxSizingBorderBox = /box-sizing\s*:\s*border-box/i.test(source);
  const hasBorderZero = /border\s*:\s*0(?:px)?\s*(?:solid)?\s*(?:transparent)?/i.test(
    source,
  );

  if (hasUniversalPseudo && hasBoxSizingBorderBox) return true;
  if (hasUniversalPseudo && hasBorderZero) return true;

  return false;
}

export function htmlSourceHasClassAttributes(html: string): boolean {
  return /\bclass\s*=/i.test(html);
}

export function elementTreeHasClassAttributes(
  nodes: readonly HTMLElementTypes[] | HTMLElementTypes | undefined,
): boolean {
  if (!nodes) return false;
  const list = Array.isArray(nodes) ? nodes : [nodes];

  for (const node of list) {
    const attrs = node.attributes as Record<string, unknown> | undefined;
    const classValue = attrs?.class;
    if (typeof classValue === "string" && classValue.trim().length > 0) {
      return true;
    }
    if (node.children?.length && elementTreeHasClassAttributes(node.children)) {
      return true;
    }
  }
  return false;
}

export function evaluateCssImport(options: {
  readonly extractedStyles: string;
  readonly pastedCss: string;
  readonly htmlHasClasses: boolean;
}): CssImportEvaluation {
  const mergedCss = mergeComponentImportStyles(
    options.extractedStyles,
    options.pastedCss,
  );

  if (
    mergedCss &&
    StylesheetRuntimeController.containsTailwindDirectives(mergedCss)
  ) {
    return {
      blocked: true,
      preflightWarning: false,
      missingCssWarning: false,
      mergedCss,
    };
  }

  return {
    blocked: false,
    preflightWarning: looksLikeTailwindPreflight(mergedCss),
    missingCssWarning: options.htmlHasClasses && !mergedCss.trim(),
    mergedCss,
  };
}

/** Style asset data URL (runtime decode ile uyumlu) */
export function encodeCssAsDataUrl(css: string): string {
  return `data:text/css;charset=utf-8,${encodeURIComponent(css)}`;
}
