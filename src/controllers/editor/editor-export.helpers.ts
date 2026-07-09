/**
 * @fileoverview Statik export hazırlığı — Editor'dan ayrılmış
 * @module editor/export-helpers
 */
import type { ProjectSchema } from "../../modules/project/index";
import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";
import { ComponentDataRuntimeController } from "../api/component-data-runtime.controllers";
import {
  hydrateProjectAssets,
  projectNeedsAssetHydration,
} from "./project-asset-blob-storage.helpers";
import { loadPersistencePreferences } from "./project-persistence.helpers";

export async function prepareProjectForStaticExport(
  project: ProjectSchema,
  resolveContentApi: boolean,
): Promise<ProjectSchema> {
  const prefs = loadPersistencePreferences();
  let next = project;
  if (projectNeedsAssetHydration(next)) {
    next = await hydrateProjectAssets(next, prefs.localStorageKey);
  }
  if (resolveContentApi) {
    next = await ContentApiRuntimeController.resolveBindingsForProject(next);
    next = await ComponentDataRuntimeController.resolveBindingsForProject(next);
  }
  return next;
}
