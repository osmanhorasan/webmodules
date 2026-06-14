/**
 * @fileoverview Webmodules UI stillerini tek seferde DOM'a enjekte eder
 * @module styles/inject-styles
 */
import { WEBMODULES_CSS } from "./webmodules.css.generated";

export const WEBMODULES_STYLES_ID = "wm-webmodules-styles" as const;

/** @deprecated Tek style etiketi kullanılıyor; geriye dönük uyumluluk için tutuldu */
export const EDITOR_STYLES_ID = WEBMODULES_STYLES_ID;

export function ensureWebmodulesStyles(doc: Document): void {
  let style = doc.getElementById(WEBMODULES_STYLES_ID) as HTMLStyleElement | null;
  if (!style) {
    style = doc.createElement("style");
    style.id = WEBMODULES_STYLES_ID;
    doc.head.appendChild(style);
  }
  if (style.textContent !== WEBMODULES_CSS) {
    style.textContent = WEBMODULES_CSS;
  }
}

/** @deprecated ensureWebmodulesStyles kullanın */
export function ensureDefaultStyles(doc: Document): void {
  ensureWebmodulesStyles(doc);
}
