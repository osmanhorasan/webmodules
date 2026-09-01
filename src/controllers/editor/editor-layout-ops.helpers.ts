/**
 * @fileoverview Layout koleksiyon CRUD ve sayfaya uygulama
 * @module editor/layout-ops
 */
import type { ID, Timestamp } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type { ProjectSchema } from "../../modules/project/index";
import { getLayoutFromProject } from "../layout/layout-edit.helpers";
import { applyUpdatePage } from "./editor-project-ops.helpers";
import { removeCollectionItem, updateCollectionItem } from "./editor-collection.helpers";

export function applyAddLayout(
  project: ProjectSchema,
  layout: Layout,
): ProjectSchema {
  return { ...project, layouts: [...(project.layouts || []), layout] };
}

export function applyUpdateLayout(
  project: ProjectSchema,
  layoutId: ID,
  updates: Partial<Layout>,
  now: Timestamp,
): { project: ProjectSchema; updated: Layout } {
  const { items, updated } = updateCollectionItem(
    project.layouts,
    layoutId,
    (layout) => ({
      ...layout,
      ...updates,
      id: layoutId,
      updatedAt: now,
    }),
    `Layout bulunamadı: ${layoutId}`,
  );
  return { project: { ...project, layouts: items }, updated };
}

export function applyRemoveLayout(
  project: ProjectSchema,
  layoutId: ID,
): ProjectSchema {
  const { items } = removeCollectionItem(
    project.layouts,
    layoutId,
    `Layout bulunamadı: ${layoutId}`,
  );
  return { ...project, layouts: items };
}

export function applyLayoutToPage(
  project: ProjectSchema,
  layoutId: ID,
  pageId: ID,
  now: Timestamp,
): { project: ProjectSchema } {
  getLayoutFromProject(project, layoutId);
  return applyUpdatePage(project, pageId, { layout: layoutId }, now);
}
