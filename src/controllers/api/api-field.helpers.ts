/**
 * @fileoverview API yanıtından alan okuma
 * @module api/field
 */

export function readApiFieldValue(data: unknown, fieldPath: string | undefined): string {
  if (!fieldPath?.trim()) {
    if (data === undefined || data === null) return "";
    if (typeof data === "string") return data;
    if (typeof data === "number" || typeof data === "boolean") return String(data);
    return "";
  }

  let path = fieldPath.trim();
  if (!Array.isArray(data) && typeof data === "object" && data !== null) {
    path = path.replace(/^(?:\d+\.)+/, "");
    if (!path) return "";
  }

  const parts = path.split(".");
  let current: unknown = data;

  for (const part of parts) {
    if (current === null || current === undefined) return "";

    if (Array.isArray(current)) {
      const index = Number(part);
      if (!Number.isInteger(index) || index < 0 || index >= current.length) return "";
      current = current[index];
      continue;
    }

    if (typeof current !== "object") return "";
    current = (current as Record<string, unknown>)[part];
  }

  if (current === undefined || current === null) return "";
  return typeof current === "string" ? current : String(current);
}
