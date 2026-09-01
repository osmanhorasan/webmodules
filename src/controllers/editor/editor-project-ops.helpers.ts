/**
 * @fileoverview Proje CRUD yardımcıları (sayfa/klasör id üretimi)
 * @module editor/project-ops
 */
import type { ID, Path, Timestamp } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import {
  addFolderToTree,
  addPageToTree,
  removeFolderCascadeFromTree,
  removeIdFromTree,
  resolvePageTree,
  updateFolderInTree,
} from "../page/page-tree.helpers";
import { updateCollectionItem } from "./editor-collection.helpers";

export function createPageId(prefix = "page"): ID {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}` as ID;
}

export function createFolderId(prefix = "folder"): ID {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}` as ID;
}

export function appendPageToProject(
  project: ProjectSchema,
  page: Page,
): ProjectSchema {
  const existing = project.pages ?? [];
  if (existing.some((entry) => entry.id === page.id)) {
    return project;
  }
  return { ...project, pages: [...existing, page] };
}

export function removePageFromProject(
  project: ProjectSchema,
  pageId: ID,
): ProjectSchema {
  const pages = (project.pages ?? []).filter((p) => p.id !== pageId);
  return { ...project, pages };
}

export function upsertPageFolder(
  project: ProjectSchema,
  folder: PageFolder,
): ProjectSchema {
  const folders = [...(project.pageFolders ?? [])];
  const index = folders.findIndex((f) => f.id === folder.id);
  if (index >= 0) {
    folders[index] = folder;
  } else {
    folders.push(folder);
  }
  return { ...project, pageFolders: folders };
}

export function applyAddPage(
  project: ProjectSchema,
  page: Page,
  folderId?: ID,
): ProjectSchema {
  const withPage = appendPageToProject(project, page);
  const tree = resolvePageTree(withPage);
  const nextTree = addPageToTree(
    tree.treeOrder,
    tree.folders,
    page.id,
    folderId,
  );
  return {
    ...withPage,
    pageTreeOrder: nextTree.treeOrder,
    pageFolders: nextTree.folders,
  };
}

export function applyUpdatePage(
  project: ProjectSchema,
  pageId: ID,
  updates: Partial<Page>,
  now: Timestamp,
): { project: ProjectSchema; updated: Page } {
  const { items, updated } = updateCollectionItem(
    project.pages,
    pageId,
    (page) => ({
      ...page,
      ...updates,
      id: pageId,
      updatedAt: now,
    }),
    `Sayfa bulunamadı: ${pageId}`,
  );
  return { project: { ...project, pages: items }, updated };
}

export function applyPatchPageRoute(
  project: ProjectSchema,
  pageId: ID,
  route: Path,
  now: Timestamp,
): ProjectSchema | null {
  const pages = project.pages ?? [];
  const current = pages.find((page) => page.id === pageId);
  if (!current || current.route === route) return null;
  return {
    ...project,
    pages: pages.map((page) =>
      page.id === pageId ? { ...page, route, updatedAt: now } : page,
    ),
  };
}

export function applyRemovePage(
  project: ProjectSchema,
  pageId: ID,
): ProjectSchema {
  const withoutPage = removePageFromProject(project, pageId);
  if ((withoutPage.pages?.length ?? 0) === (project.pages?.length ?? 0)) {
    throw new Error(`Sayfa bulunamadı: ${pageId}`);
  }
  const tree = resolvePageTree(project);
  const nextTree = removeIdFromTree(tree.treeOrder, tree.folders, pageId);
  return {
    ...withoutPage,
    pageTreeOrder: nextTree.treeOrder,
    pageFolders: nextTree.folders,
  };
}

export function applyAddPageFolder(
  project: ProjectSchema,
  name: string,
  folderId: ID,
  parentFolderId?: ID,
): ProjectSchema {
  const folder: PageFolder = {
    id: folderId,
    name,
    childOrder: [],
    collapsed: false,
  };
  const tree = resolvePageTree(project);
  const nextTree = addFolderToTree(
    tree.treeOrder,
    tree.folders,
    folder,
    parentFolderId,
  );
  return {
    ...project,
    pageTreeOrder: nextTree.treeOrder,
    pageFolders: nextTree.folders,
  };
}

export function applyUpdatePageFolder(
  project: ProjectSchema,
  folderId: ID,
  updates: Partial<PageFolder>,
): ProjectSchema {
  const tree = resolvePageTree(project);
  return {
    ...project,
    pageFolders: updateFolderInTree(tree.folders, folderId, updates),
  };
}

export function applyRemovePageFolder(
  project: ProjectSchema,
  folderId: ID,
): {
  project: ProjectSchema;
  removedFolderIds: readonly ID[];
  removedPageIds: readonly ID[];
  blocked: boolean;
} | null {
  const tree = resolvePageTree(project);
  const nextTree = removeFolderCascadeFromTree(
    tree.treeOrder,
    tree.folders,
    folderId,
  );
  if (nextTree.removedFolderIds.length === 0) {
    return null;
  }

  const pages = project.pages ?? [];
  const removePageSet = new Set(nextTree.removedPageIds);
  const remainingPages = pages.filter((page) => !removePageSet.has(page.id));

  if (remainingPages.length === 0 && pages.length > 0) {
    return { project, removedFolderIds: [], removedPageIds: [], blocked: true };
  }

  return {
    blocked: false,
    removedFolderIds: nextTree.removedFolderIds,
    removedPageIds: nextTree.removedPageIds,
    project: {
      ...project,
      pages: remainingPages,
      pageTreeOrder: nextTree.treeOrder,
      pageFolders: nextTree.folders,
    },
  };
}
