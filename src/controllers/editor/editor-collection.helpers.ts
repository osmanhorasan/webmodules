/**
 * @fileoverview Kimlikli koleksiyon güncelleme / silme
 */
import type { ID } from "../../modules/common/index";

export function updateCollectionItem<T extends { id: ID }>(
  collection: readonly T[] | undefined,
  id: ID,
  updater: (item: T) => T,
  notFoundMessage: string,
): { items: T[]; updated: T } {
  const list = collection ?? [];
  const index = list.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new Error(notFoundMessage);
  }
  const updated = updater(list[index]!);
  const items = [...list.slice(0, index), updated, ...list.slice(index + 1)];
  return { items, updated };
}

export function removeCollectionItem<T extends { id: ID }>(
  collection: readonly T[] | undefined,
  id: ID,
  notFoundMessage: string,
): { items: T[] } {
  const list = collection ?? [];
  if (!list.some((item) => item.id === id)) {
    throw new Error(notFoundMessage);
  }
  return { items: list.filter((item) => item.id !== id) };
}
