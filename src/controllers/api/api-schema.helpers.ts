/**
 * @fileoverview API yanıtından alan yolu listesi çıkarır
 * @module api/schema
 *
 * Liste yanıtlarında yollar tek kayıt (item) şemasına göre üretilir:
 * `title`, `price`, `image` — `0.title` veya `0.0.title` değil.
 */

function unwrapListSample(data: unknown): unknown {
  let sample = data;
  while (Array.isArray(sample)) {
    if (!sample.length) return undefined;
    sample = sample[0];
  }
  return sample;
}

export function inferApiFieldPaths(
  data: unknown,
  options: { maxDepth?: number; maxPaths?: number } = {},
): string[] {
  const maxDepth = options.maxDepth ?? 5;
  const maxPaths = options.maxPaths ?? 100;
  const paths: string[] = [];
  const sample = unwrapListSample(data);
  if (sample === undefined) return [];

  const visit = (value: unknown, prefix: string, depth: number): void => {
    if (paths.length >= maxPaths || depth > maxDepth) return;
    if (value === null || value === undefined) return;

    if (Array.isArray(value)) {
      if (!value.length) return;
      visit(value[0], prefix, depth + 1);
      return;
    }

    if (typeof value === "object") {
      for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (child !== null && typeof child === "object") {
          visit(child, path, depth + 1);
        } else {
          paths.push(path);
        }
      }
      return;
    }

    if (prefix) paths.push(prefix);
  };

  visit(sample, "", 0);
  return sanitizeFieldPathsForItemBinding(paths);
}

/** Eski/indeksli şema yollarını item prop adlarına indirger */
export function sanitizeFieldPathsForItemBinding(paths: readonly string[]): string[] {
  const normalized = paths
    .map((path) => path.trim().replace(/^(?:\d+\.)+/, ""))
    .filter((path) => path.length > 0 && !/^\d+$/.test(path));
  return [...new Set(normalized)].sort((left, right) => left.localeCompare(right));
}
