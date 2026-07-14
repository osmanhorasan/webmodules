/**
 * @fileoverview Component grup toplama ve form alanı oluşturma
 * @module component/group-helpers
 */
import type { ElementCategory } from "../element/index";
import type { ModalConfig, ModalField } from "../ui/modal/modal.types";
import type { Component } from "./component.types";
import {
  getElementCategoryLabel,
  normalizeComponentGroup,
} from "./component-category.registry";

export function collectComponentGroups(
  components: readonly Component[] | undefined,
): string[] {
  const seen = new Set<string>();
  const groups: string[] = [];

  for (const component of components ?? []) {
    const group = normalizeComponentGroup(component.group);
    if (!group) continue;

    const key = group.toLocaleLowerCase("tr");
    if (seen.has(key)) continue;

    seen.add(key);
    groups.push(group);
  }

  return groups.sort((a, b) => a.localeCompare(b, "tr"));
}

/** Ağaç bölüm başlığı: grup varsa grup, yoksa kategori etiketi */
export function resolveComponentListSection(component: Component): string {
  const group = normalizeComponentGroup(component.group);
  if (group) return group;
  return getElementCategoryLabel(component.category);
}

/**
 * Yeni component / HTML içe aktarma formunda
 * aktif ağaç seçimine göre Kategori + Grup varsayılanları.
 */
export function resolveComponentFormDefaults(options: {
  readonly components: readonly Component[] | undefined;
  readonly selectedComponentId?: string;
  readonly focusedSection?: string;
  readonly fallbackCategory?: ElementCategory;
}): { readonly category: ElementCategory; readonly group: string } {
  const components = options.components ?? [];
  const fallback = options.fallbackCategory ?? "custom";

  const selected = options.selectedComponentId
    ? components.find((c) => c.id === options.selectedComponentId)
    : undefined;
  if (selected) {
    return {
      category: selected.category ?? fallback,
      group: normalizeComponentGroup(selected.group) ?? "",
    };
  }

  if (options.focusedSection) {
    const sample = components.find(
      (c) => resolveComponentListSection(c) === options.focusedSection,
    );
    if (sample) {
      return {
        category: sample.category ?? fallback,
        group: normalizeComponentGroup(sample.group) ?? "",
      };
    }
  }

  return { category: fallback, group: "" };
}

export function resolveComponentGroupChoice(
  value: unknown,
  existingGroups: readonly string[],
): string | undefined {
  const normalized = normalizeComponentGroup(value);
  if (!normalized) return undefined;

  const existing = existingGroups.find(
    (group) => group.localeCompare(normalized, "tr", { sensitivity: "accent" }) === 0,
  );

  return existing ?? normalized;
}

export function buildComponentGroupModalField(
  existingGroups: readonly string[],
): ModalField {
  return {
    name: "group",
    label: "Grup",
    type: "creatable-select",
    emptyOptionLabel: "Grup yok",
    createOptionLabel: "+ Yeni grup oluştur…",
    placeholder: "Yeni grup adı",
    description: "Daha önce oluşturduğunuz bir grubu seçin veya yeni grup ekleyin (isteğe bağlı)",
    options: existingGroups.map((group) => ({ label: group, value: group })),
  };
}

export function withComponentGroupField(
  config: ModalConfig,
  existingGroups: readonly string[],
): ModalConfig {
  return {
    ...config,
    fields: config.fields.map((field) =>
      field.name === "group" ? buildComponentGroupModalField(existingGroups) : field,
    ),
  };
}

export function buildComponentGroupPropertyField(
  existingGroups: readonly string[],
): {
  readonly path: "group";
  readonly label: string;
  readonly type: "creatable-select";
  readonly section: string;
  readonly placeholder: string;
  readonly emptyOptionLabel: string;
  readonly createOptionLabel: string;
  readonly options: readonly { readonly label: string; readonly value: string }[];
} {
  return {
    path: "group",
    label: "Grup",
    type: "creatable-select",
    section: "Component",
    placeholder: "Yeni grup adı",
    emptyOptionLabel: "Grup yok",
    createOptionLabel: "+ Yeni grup oluştur…",
    options: existingGroups.map((group) => ({ label: group, value: group })),
  };
}
