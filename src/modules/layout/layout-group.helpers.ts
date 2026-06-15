/**
 * @fileoverview Layout grup toplama ve form alanı oluşturma
 * @module layout/group-helpers
 */
import type { ModalConfig, ModalField } from "../ui/modal/modal.types";
import type { Layout } from "./layout.types";
import { normalizeComponentGroup } from "../component/component-category.registry";

export function collectLayoutGroups(
  layouts: readonly Layout[] | undefined,
): string[] {
  const seen = new Set<string>();
  const groups: string[] = [];

  for (const layout of layouts ?? []) {
    const group = normalizeComponentGroup(layout.group);
    if (!group) continue;

    const key = group.toLocaleLowerCase("tr");
    if (seen.has(key)) continue;

    seen.add(key);
    groups.push(group);
  }

  return groups.sort((a, b) => a.localeCompare(b, "tr"));
}

export function resolveLayoutGroupChoice(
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

export function buildLayoutGroupModalField(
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

export function withLayoutGroupField(
  config: ModalConfig,
  existingGroups: readonly string[],
): ModalConfig {
  return {
    ...config,
    fields: config.fields.map((field) =>
      field.name === "group" ? buildLayoutGroupModalField(existingGroups) : field,
    ),
  };
}

export function buildLayoutGroupPropertyField(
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
    section: "Layout",
    placeholder: "Yeni grup adı",
    emptyOptionLabel: "Grup yok",
    createOptionLabel: "+ Yeni grup oluştur…",
    options: existingGroups.map((group) => ({ label: group, value: group })),
  };
}
