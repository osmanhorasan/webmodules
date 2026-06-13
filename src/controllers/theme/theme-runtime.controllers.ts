/**
 * @fileoverview Tema CSS değişkenlerini DOM'a uygular
 * @module theme/runtime
 */
import type { Theme } from "../../modules/theme/index";
import { ThemeControllers } from "./theme.controllers";
import {
  buildEditorThemeUiScopeCss,
  THEME_SCOPE_CLASS,
} from "./editor-theme-ui.styles";

export const THEME_RUNTIME_STYLE_ID = "wm-theme-runtime-styles" as const;
export { THEME_SCOPE_CLASS };

function prefersDark(doc: Document): boolean {
  return doc.defaultView?.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function buildScopeCss(variables: Readonly<Record<string, string>>): string {
  const declarations = Object.entries(variables)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n");

  return buildEditorThemeUiScopeCss(declarations);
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
    const resolved = ThemeControllers.refreshVariables(theme);
    const variables = resolved.variables ?? ThemeControllers.toVariables(resolved);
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
