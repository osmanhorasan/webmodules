/**
 * @fileoverview Component kategori etiketleri ve modal seçenekleri
 * @module component/category-registry
 */
import type { ElementCategory } from "../element/index";

export const ELEMENT_CATEGORY_LABELS: Record<ElementCategory, string> = {
  custom: "Özel",
  ui: "UI",
  layout: "Layout",
  content: "İçerik",
  form: "Form",
  media: "Medya",
  navigation: "Navigasyon",
  utility: "Yardımcı",
};

const COMPONENT_CATEGORY_ORDER: readonly ElementCategory[] = [
  "custom",
  "ui",
  "layout",
  "content",
  "form",
  "media",
  "navigation",
  "utility",
];

export const COMPONENT_CATEGORY_MODAL_OPTIONS = COMPONENT_CATEGORY_ORDER.map((value) => ({
  value,
  label: ELEMENT_CATEGORY_LABELS[value],
}));

export function getElementCategoryLabel(category: ElementCategory): string {
  return ELEMENT_CATEGORY_LABELS[category] ?? category;
}

export function normalizeComponentGroup(value: unknown): string | undefined {
  const trimmed = String(value ?? "").trim();
  return trimmed || undefined;
}
