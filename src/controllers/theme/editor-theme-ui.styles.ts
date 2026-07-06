/**
 * @fileoverview Editör UI — tüm görsel özellikler tema değişkenlerinden türetilir
 * @module theme/editor-ui
 */
import { EDITOR_ROOT_CLASS, EDITOR_PANEL_CANVAS_CLASS } from "../panel/panel.shell";

export const EDITOR_THEME_UI_STYLES_ID = "wm-editor-theme-ui-styles" as const;
export const THEME_SCOPE_CLASS = "wm-theme-scope" as const;

export const EDITOR_THEME_UI_SCOPES = [
  `.${EDITOR_ROOT_CLASS}`,
  `.${EDITOR_PANEL_CANVAS_CLASS}`,
  `.${THEME_SCOPE_CLASS}`,
  ".wm-modal-root",
] as const;

const SCOPE_SELECTOR = EDITOR_THEME_UI_SCOPES.join(",\n");

/** Tema token'larından türetilen editör UI alias'ları */
export const EDITOR_THEME_UI_TOKEN_DECLARATIONS = `
  --wm-font-body: var(--font-fontFamily);
  --wm-font-heading: var(--font-fontFamilyHeading, var(--font-fontFamily));
  --wm-font-size: var(--font-fontSize);
  --wm-font-size-sm: var(--font-fontSizeSm);
  --wm-font-size-lg: var(--font-fontSizeLg);
  --wm-line-height: var(--font-lineHeight);
  --wm-font-weight: var(--font-fontWeight);
  --wm-font-weight-bold: var(--font-fontWeightBold);

  --wm-gap-xs: var(--space-xs);
  --wm-gap-sm: var(--space-sm);
  --wm-gap-md: var(--space-md);
  --wm-gap-lg: var(--space-lg);
  --wm-gap-xl: var(--space-xl);

  --wm-radius-sm: var(--radius-sm);
  --wm-radius-md: var(--radius-md);
  --wm-radius-lg: var(--radius-lg);
  --wm-radius-full: var(--radius-full);

  --wm-shadow-sm: var(--shadow-sm);
  --wm-shadow-md: var(--shadow-md);
  --wm-shadow-lg: var(--shadow-lg);

  --wm-motion: var(--motion-duration) var(--motion-easing);
  --wm-motion-fast: var(--motion-durationFast) var(--motion-easing);

  --wm-color-bg: var(--color-background);
  --wm-color-surface: var(--color-surface);
  --wm-color-text: var(--color-text);
  --wm-color-text-muted: var(--color-textMuted);
  --wm-color-border: var(--color-border);
  --wm-color-primary: var(--color-primary);
  --wm-color-secondary: var(--color-secondary);
  --wm-color-accent: var(--color-accent);
  --wm-color-success: var(--color-success);
  --wm-color-warning: var(--color-warning);
  --wm-color-error: var(--color-error);
  --wm-color-info: var(--color-info);
`;

/** Form elemanları ve tüm wm-* bileşenleri tema fontunu doğrudan kullanır */
export const EDITOR_THEME_UI_INHERITANCE_CSS = `
${SCOPE_SELECTOR} :where(
  .wm-panel, .wm-panel-body, .wm-property-form, .wm-global-styles
) {
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
  color: var(--wm-color-text);
}
${SCOPE_SELECTOR} :where(
  button, input, select, textarea, optgroup, label,
  h1, h2, h3, h4, h5, h6, p, span, li, a, td, th, div
) {
  font-family: var(--wm-font-body);
  line-height: var(--wm-line-height);
}
${SCOPE_SELECTOR} :where(
  h1, h2, h3, h4, h5, h6,
  .wm-panel-title, .wm-gs-title, .wm-modal-title,
  .wm-element-properties-tag-badge, .wm-top-bar-title,
  .wm-prop-section-title
) {
  font-family: var(--wm-font-heading);
}
${SCOPE_SELECTOR} :where(input, select, textarea) {
  font-family: var(--wm-font-body) !important;
  font-size: var(--wm-font-size-sm) !important;
  line-height: var(--wm-line-height) !important;
  color: var(--wm-color-text);
  background: var(--wm-color-bg);
}
${SCOPE_SELECTOR} :where(
  [class^="wm-"], [class*=" wm-"]
) {
  font-family: var(--wm-font-body);
  color: var(--wm-color-text);
}
`;

export function buildEditorThemeUiScopeCss(
  themeVariableDeclarations: string,
): string {
  return `${SCOPE_SELECTOR} {
${themeVariableDeclarations}
${EDITOR_THEME_UI_TOKEN_DECLARATIONS}
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
  font-weight: var(--wm-font-weight);
  color: var(--wm-color-text);
  background: var(--wm-color-surface);
}

${EDITOR_THEME_UI_INHERITANCE_CSS}`;
}
