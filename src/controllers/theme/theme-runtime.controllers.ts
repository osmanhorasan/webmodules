/**
 * @fileoverview Tema CSS değişkenlerini DOM'a uygular
 * @module theme/runtime
 */
import type { Theme } from "../../modules/theme/index";
import { ThemeControllers } from "./theme.controllers";
import { EDITOR_ROOT_CLASS, EDITOR_PANEL_CANVAS_CLASS } from "../panel/panel.shell";

export const THEME_RUNTIME_STYLE_ID = "wm-theme-runtime-styles" as const;
export const THEME_SCOPE_CLASS = "wm-theme-scope" as const;

function prefersDark(doc: Document): boolean {
  return doc.defaultView?.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function buildScopeCss(variables: Readonly<Record<string, string>>): string {
  const declarations = Object.entries(variables)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n");

  const selectors = [
    `.${EDITOR_ROOT_CLASS}`,
    `.${EDITOR_PANEL_CANVAS_CLASS}`,
    `.${THEME_SCOPE_CLASS}`,
  ].join(",\n");

  return `${selectors} {\n${declarations}\n}`;
}

export namespace ThemeRuntimeController {
  export function resolveRuntimeTheme(
    theme: Theme,
    themes: readonly Theme[],
    doc: Document,
  ): Theme {
    return ThemeControllers.resolveForRuntime(theme, themes, prefersDark(doc));
  }

  export function injectThemeStyleTag(doc: Document, theme: Theme): void {
    const variables = theme.variables ?? ThemeControllers.toVariables(theme);
    let style = doc.getElementById(THEME_RUNTIME_STYLE_ID);

    if (!style) {
      style = doc.createElement("style");
      style.id = THEME_RUNTIME_STYLE_ID;
      doc.head.appendChild(style);
    }

    style.textContent = buildScopeCss(variables);
  }

  export function applyThemeToElement(el: HTMLElement, theme: Theme): void {
    const variables = theme.variables ?? ThemeControllers.toVariables(theme);
    el.classList.add(THEME_SCOPE_CLASS);
    el.setAttribute("data-wm-theme-mode", theme.mode ?? "light");

    for (const [key, value] of Object.entries(variables)) {
      el.style.setProperty(key, value);
    }
  }

  export function applyThemeToTargets(
    doc: Document,
    targets: readonly HTMLElement[],
    theme: Theme,
    themes: readonly Theme[] = [],
  ): void {
    const resolved = themes.length
      ? resolveRuntimeTheme(theme, themes, doc)
      : ThemeControllers.refreshVariables(theme);

    injectThemeStyleTag(doc, resolved);

    for (const target of targets) {
      applyThemeToElement(target, resolved);
    }
  }

  export function watchSystemTheme(
    doc: Document,
    onChange: () => void,
  ): () => void {
    const media = doc.defaultView?.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return () => undefined;

    const handler = () => onChange();
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }
}
