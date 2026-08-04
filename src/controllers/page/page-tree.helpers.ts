/**
 * @fileoverview Sayfa ağacı (klasör + sıra) yardımcıları
 * @module page/tree
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";

export interface PageTreeSnapshot {
  readonly pages: readonly Page[];
  readonly folders: readonly PageFolder[];
  readonly treeOrder: readonly ID[];
}

function hasParentFolder(id: ID, folders: readonly PageFolder[]): boolean {
  return folders.some((folder) => folder.childOrder.includes(id));
}

/** Kök sıradan yalnızca üst klasörü olmayan öğeleri tutar */
export function normalizeRootTreeOrder(
  treeOrder: readonly ID[],
  folders: readonly PageFolder[],
): ID[] {
  return treeOrder.filter((id) => !hasParentFolder(id, folders));
}

export function resolvePageTree(project: {
  readonly pages?: readonly Page[];
  readonly pageFolders?: readonly PageFolder[];
  readonly pageTreeOrder?: readonly ID[];
}): PageTreeSnapshot {
  const pages = project.pages ?? [];
  const folders = project.pageFolders ?? [];
  let treeOrder = normalizeRootTreeOrder(project.pageTreeOrder ?? [], folders);

  if (treeOrder.length === 0 && pages.length > 0) {
    const placed = collectPlacedTreeIds(treeOrder, folders);
    treeOrder = pages
      .filter((page) => !placed.has(page.id))
      .map((page) => page.id);
  }

  return { pages, folders, treeOrder };
}

export function isPageFolderId(
  id: ID,
  folders: readonly PageFolder[],
): boolean {
  return folders.some((folder) => folder.id === id);
}

function visitFolderBranch(
  folderId: ID,
  folders: readonly PageFolder[],
  placed: Set<ID>,
  visiting: Set<ID> = new Set(),
): void {
  if (visiting.has(folderId)) {
    return;
  }

  visiting.add(folderId);

  const folder = folders.find((item) => item.id === folderId);
  if (!folder) {
    return;
  }

  placed.add(folderId);

  for (const childId of folder.childOrder) {
    placed.add(childId);
    if (isPageFolderId(childId, folders)) {
      visitFolderBranch(childId, folders, placed, visiting);
    }
  }
}

export function collectPlacedTreeIds(
  treeOrder: readonly ID[],
  folders: readonly PageFolder[],
): Set<ID> {
  const placed = new Set<ID>();

  for (const id of treeOrder) {
    placed.add(id);
    if (isPageFolderId(id, folders)) {
      visitFolderBranch(id, folders, placed);
    }
  }

  return placed;
}

export function collectOrphanPageIds(
  pages: readonly Page[],
  treeOrder: readonly ID[],
  folders: readonly PageFolder[],
): ID[] {
  const placed = collectPlacedTreeIds(treeOrder, folders);
  return pages.filter((page) => !placed.has(page.id)).map((page) => page.id);
}

export function addPageToTree(
  treeOrder: readonly ID[],
  folders: readonly PageFolder[],
  pageId: ID,
  folderId?: ID,
): { treeOrder: ID[]; folders: PageFolder[] } {
  if (folderId) {
    return {
      treeOrder: treeOrder.filter((id) => id !== pageId),
      folders: folders.map((folder) =>
        folder.id === folderId
          ? {
              ...folder,
              childOrder: folder.childOrder.includes(pageId)
                ? [...folder.childOrder]
                : [...folder.childOrder, pageId],
            }
          : folder,
      ),
    };
  }

  if (treeOrder.includes(pageId) || hasParentFolder(pageId, folders)) {
    return {
      treeOrder: [...treeOrder],
      folders: [...folders],
    };
  }

  return {
    treeOrder: [...treeOrder, pageId],
    folders: [...folders],
  };
}

export function addFolderToTree(
  treeOrder: readonly ID[],
  folders: readonly PageFolder[],
  folder: PageFolder,
  parentFolderId?: ID,
): { treeOrder: ID[]; folders: PageFolder[] } {
  const nextFolders: PageFolder[] = [...folders, folder];

  if (parentFolderId) {
    return {
      treeOrder: [...treeOrder],
      folders: nextFolders.map((entry) =>
        entry.id === parentFolderId
          ? { ...entry, childOrder: [...entry.childOrder, folder.id] }
          : entry,
      ),
    };
  }

  return {
    treeOrder: [...treeOrder, folder.id],
    folders: nextFolders,
  };
}

export function findNodeParentFolderId(
  folders: readonly PageFolder[],
  nodeId: ID,
): ID | undefined {
  for (const folder of folders) {
    if (folder.childOrder.includes(nodeId)) {
      return folder.id;
    }
  }
  return undefined;
}

/** Kökten klasöre kadar klasör adları (route/slug öneki için) */
export function collectFolderAncestorNames(
  folderId: ID,
  folders: readonly PageFolder[],
): string[] {
  const folderById = new Map(folders.map((folder) => [folder.id, folder]));
  const parentByChild = new Map<ID, ID>();
  for (const folder of folders) {
    for (const childId of folder.childOrder) {
      if (folderById.has(childId)) {
        parentByChild.set(childId, folder.id);
      }
    }
  }

  const names: string[] = [];
  let current: ID | undefined = folderId;
  const visiting = new Set<ID>();
  while (current && !visiting.has(current)) {
    visiting.add(current);
    const folder = folderById.get(current);
    if (!folder) break;
    names.unshift(folder.name);
    current = parentByChild.get(current);
  }
  return names;
}

/** Türkçe karakterleri ASCII’ye çevir (ı→i, ğ→g, …) */
export function transliterateTurkish(value: string): string {
  return value
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Klasör/sayfa adı → path segment (blog, blog-home) */
export function slugifyPathSegment(value: string): string {
  const slug = transliterateTurkish(value)
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "item";
}

/** Klasör + tüm alt klasör / sayfa id’leri (cascade silme) */
export function collectFolderDescendants(
  folderId: ID,
  folders: readonly PageFolder[],
): { readonly folderIds: ID[]; readonly pageIds: ID[] } {
  const folderIds: ID[] = [];
  const pageIds: ID[] = [];
  const visiting = new Set<ID>();

  const walk = (id: ID) => {
    if (visiting.has(id)) return;
    visiting.add(id);
    const folder = folders.find((entry) => entry.id === id);
    if (!folder) return;
    folderIds.push(id);
    for (const childId of folder.childOrder) {
      if (isPageFolderId(childId, folders)) {
        walk(childId);
      } else if (!pageIds.includes(childId)) {
        pageIds.push(childId);
      }
    }
  };

  walk(folderId);
  return { folderIds, pageIds };
}

/**
 * Klasörü alt ağacıyla birlikte siler (alt klasörler / sayfalar yükselmez).
 */
export function removeFolderCascadeFromTree(
  treeOrder: readonly ID[],
  folders: readonly PageFolder[],
  folderId: ID,
): {
  treeOrder: ID[];
  folders: PageFolder[];
  removedFolderIds: ID[];
  removedPageIds: ID[];
} {
  const { folderIds, pageIds } = collectFolderDescendants(folderId, folders);
  if (folderIds.length === 0) {
    return {
      treeOrder: [...treeOrder],
      folders: [...folders],
      removedFolderIds: [],
      removedPageIds: [],
    };
  }

  const removeSet = new Set<ID>([...folderIds, ...pageIds]);

  return {
    treeOrder: treeOrder.filter((id) => !removeSet.has(id)),
    folders: folders
      .filter((folder) => !removeSet.has(folder.id))
      .map((folder) => ({
        ...folder,
        childOrder: folder.childOrder.filter((childId) => !removeSet.has(childId)),
      })),
    removedFolderIds: folderIds,
    removedPageIds: pageIds,
  };
}

/** Tek düğüm siler — sayfa için; klasörde çocukları üst seviyeye taşımaz, cascade kullan. */
export function removeIdFromTree(
  treeOrder: readonly ID[],
  folders: readonly PageFolder[],
  id: ID,
): { treeOrder: ID[]; folders: PageFolder[] } {
  if (isPageFolderId(id, folders)) {
    const cascaded = removeFolderCascadeFromTree(treeOrder, folders, id);
    return {
      treeOrder: cascaded.treeOrder,
      folders: cascaded.folders,
    };
  }

  return {
    treeOrder: treeOrder.filter((item) => item !== id),
    folders: folders.map((folder) => ({
      ...folder,
      childOrder: folder.childOrder.filter((childId) => childId !== id),
    })),
  };
}

export function toggleFolderCollapsed(
  folders: readonly PageFolder[],
  folderId: ID,
): PageFolder[] {
  return folders.map((folder) =>
    folder.id === folderId
      ? { ...folder, collapsed: !folder.collapsed }
      : folder,
  );
}

export function updateFolderInTree(
  folders: readonly PageFolder[],
  folderId: ID,
  updates: Partial<PageFolder>,
): PageFolder[] {
  return folders.map((folder) =>
    folder.id === folderId ? { ...folder, ...updates, id: folderId } : folder,
  );
}

export type PageTreeInsertPosition = "before" | "after" | "inside";

function isDescendantFolder(
  folders: readonly PageFolder[],
  ancestorId: ID,
  descendantId: ID,
): boolean {
  const folder = folders.find((entry) => entry.id === ancestorId);
  if (!folder) {
    return false;
  }

  for (const childId of folder.childOrder) {
    if (childId === descendantId) {
      return true;
    }
    if (isPageFolderId(childId, folders) && isDescendantFolder(folders, childId, descendantId)) {
      return true;
    }
  }

  return false;
}

type MutablePageFolder = Omit<PageFolder, "childOrder"> & {
  childOrder: ID[];
};

function cloneFolders(folders: readonly PageFolder[]): MutablePageFolder[] {
  return folders.map((folder) => ({
    ...folder,
    childOrder: [...folder.childOrder],
  }));
}

function removeIdFromLists(
  treeOrder: ID[],
  folders: MutablePageFolder[],
  id: ID,
): void {
  const rootIndex = treeOrder.indexOf(id);
  if (rootIndex !== -1) {
    treeOrder.splice(rootIndex, 1);
    return;
  }

  for (const folder of folders) {
    const childIndex = folder.childOrder.indexOf(id);
    if (childIndex !== -1) {
      folder.childOrder.splice(childIndex, 1);
      return;
    }
  }
}

function insertIdInList(
  list: ID[],
  id: ID,
  targetId: ID,
  position: Exclude<PageTreeInsertPosition, "inside">,
): boolean {
  const targetIndex = list.indexOf(targetId);
  if (targetIndex === -1) {
    return false;
  }

  const insertIndex = position === "before" ? targetIndex : targetIndex + 1;
  list.splice(insertIndex, 0, id);
  return true;
}

/**
 * Sayfa veya klasörü ağaçta yeni konuma taşır.
 * Klasörler iç içe yerleştirilebilir; döngü oluşturan taşımalar reddedilir.
 */
export function movePageTreeNode(
  snapshot: PageTreeSnapshot,
  sourceId: ID,
  targetId: ID,
  position: PageTreeInsertPosition,
): PageTreeSnapshot | null {
  if (sourceId === targetId) {
    return null;
  }

  const sourceIsFolder = isPageFolderId(sourceId, snapshot.folders);
  const targetIsFolder = isPageFolderId(targetId, snapshot.folders);

  if (position === "inside" && !targetIsFolder) {
    return null;
  }

  if (
    sourceIsFolder &&
    position === "inside" &&
    (targetId === sourceId || isDescendantFolder(snapshot.folders, sourceId, targetId))
  ) {
    return null;
  }

  const treeOrder = [...snapshot.treeOrder];
  const folders = cloneFolders(snapshot.folders);

  removeIdFromLists(treeOrder, folders, sourceId);

  if (position === "inside" && targetIsFolder) {
    const folder = folders.find((entry) => entry.id === targetId);
    if (!folder) {
      return null;
    }
    folder.childOrder.push(sourceId);
    return { ...snapshot, treeOrder, folders: folders as PageFolder[] };
  }

  if (position === "inside") {
    return null;
  }

  const edgePosition: Exclude<PageTreeInsertPosition, "inside"> = position;
  const targetParentFolderId = findNodeParentFolderId(folders, targetId);

  if (targetParentFolderId) {
    const folder = folders.find((entry) => entry.id === targetParentFolderId);
    if (!folder) {
      return null;
    }
    if (!insertIdInList(folder.childOrder, sourceId, targetId, edgePosition)) {
      return null;
    }
    return { ...snapshot, treeOrder, folders: folders as PageFolder[] };
  }

  if (!insertIdInList(treeOrder, sourceId, targetId, edgePosition)) {
    return null;
  }

  return { ...snapshot, treeOrder, folders: folders as PageFolder[] };
}
