/**
 * @fileoverview Devre dışı eklenti içeriğini panellerden ayıkla
 * @module extension/content-visibility
 */
import type { ProjectSchema } from "../../modules/project/index";
import type { InstalledExtension } from "../../modules/extension/index";

export function collectDisabledExtensionIds(
  project: ProjectSchema | undefined | null,
): ReadonlySet<string> {
  const disabled = new Set<string>();
  for (const ext of project?.extensions ?? []) {
    if (!ext.enabled) disabled.add(ext.id);
  }
  return disabled;
}

export function isOwnedByDisabledExtension(
  item: { readonly extensionId?: string } | null | undefined,
  disabledIds: ReadonlySet<string>,
): boolean {
  const id = item?.extensionId?.trim();
  if (!id) return false;
  return disabledIds.has(id);
}

/** Devre dışı eklentiye ait kayıtları çıkarır (proje kendi içeriği kalır) */
export function filterOutDisabledExtensionContent<
  T extends { readonly extensionId?: string },
>(
  items: readonly T[] | undefined,
  project: ProjectSchema | undefined | null,
): T[] {
  const disabled = collectDisabledExtensionIds(project);
  if (disabled.size === 0) return [...(items ?? [])];
  return (items ?? []).filter(
    (item) => !isOwnedByDisabledExtension(item, disabled),
  );
}

export function listEnabledExtensions(
  project: ProjectSchema | undefined | null,
): readonly InstalledExtension[] {
  return (project?.extensions ?? []).filter((e) => e.enabled);
}
