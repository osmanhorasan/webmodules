/**
 * @fileoverview Locale çözümleme — tr varsayılan
 * @module i18n
 */
import { messagesEn } from "./messages.en";
import { messagesTr, type Messages } from "./messages.tr";

export type Locale = "tr" | "en";

export const LOCALE_STORAGE_KEY = "webmodules.locale" as const;
export const DEFAULT_LOCALE: Locale = "tr";

export type { Messages };
export { messagesTr, messagesEn };
/** Geriye uyumluluk — aktif locale yerine sabit TR; tercih `getMessages()` */
export { messagesTr as messages } from "./messages.tr";

export function isLocale(value: unknown): value is Locale {
  return value === "tr" || value === "en";
}

export function loadStoredLocale(): Locale {
  if (typeof localStorage === "undefined") return DEFAULT_LOCALE;
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(raw) ? raw : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function saveStoredLocale(locale: Locale): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* ignore quota */
  }
}

export function getMessages(locale: Locale = loadStoredLocale()): Messages {
  return locale === "en" ? messagesEn : messagesTr;
}
