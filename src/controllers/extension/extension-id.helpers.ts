/**
 * @fileoverview Eklenti entity id namespace yardımcıları
 * @module extension/id
 */
import type { ID } from "../../modules/common/index";

const EXT_PREFIX = "ext:" as const;

/** manifestId içindeki tehlikeli karakterleri güvenli hale getir */
export function sanitizeExtensionId(manifestId: string): string {
  return String(manifestId ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/** Stabil, yeniden kurulabilir namespaced id */
export function namespacedExtensionEntityId(
  manifestId: string,
  localId: string | ID,
): ID {
  const ns = sanitizeExtensionId(manifestId) || "kit";
  const local = String(localId ?? "")
    .replace(/^ext:[^:]+:/, "")
    .trim();
  return `${EXT_PREFIX}${ns}:${local || "item"}` as ID;
}

export function isNamespacedExtensionId(id: string): boolean {
  return id.startsWith(EXT_PREFIX);
}

export function parseNamespacedExtensionId(
  id: string,
): { manifestId: string; localId: string } | null {
  if (!isNamespacedExtensionId(id)) return null;
  const rest = id.slice(EXT_PREFIX.length);
  const idx = rest.indexOf(":");
  if (idx <= 0) return null;
  return {
    manifestId: rest.slice(0, idx),
    localId: rest.slice(idx + 1),
  };
}

export function renameExtensionEntityId(id: string, suffix: string): ID {
  return `${id}${suffix}` as ID;
}
