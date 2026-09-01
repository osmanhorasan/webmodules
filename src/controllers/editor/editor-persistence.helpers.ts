/**
 * @fileoverview Kayıt / içe aktarma doğrulama yardımcıları
 * @module editor/persistence-ops
 */
import type { ProjectSchema } from "../../modules/project/index";
import { ProjectControllers } from "../project/project.controllers";
import { getMessages } from "../../i18n";
import {
  loadPersistencePreferences,
  parseProjectJson,
  persistProject,
  validateDatabaseConfig,
} from "./project-persistence.helpers";

export function assertProjectValidForSave(
  project: ProjectSchema,
  validationEnabled: boolean,
): void {
  if (!validationEnabled) return;
  const validation = ProjectControllers.validate(project);
  if (!validation.valid) {
    const first = validation.errors[0]?.message ?? "Doğrulama başarısız";
    throw new Error(
      `${getMessages().toast.validationFailed(validation.errors.length)}: ${first}`,
    );
  }
}

export async function persistExportedProject(
  project: ProjectSchema,
  validationEnabled: boolean,
): Promise<void> {
  assertProjectValidForSave(project, validationEnabled);

  const prefs = loadPersistencePreferences();
  if (prefs.backend === "database") {
    const validationError = validateDatabaseConfig(prefs.database);
    if (validationError) {
      throw new Error(validationError);
    }
  }

  await persistProject(project, prefs);
}

export async function executeSaveProject(params: {
  project: ProjectSchema;
  validationEnabled: boolean;
  download?: boolean;
}): Promise<{ download: boolean }> {
  await persistExportedProject(params.project, params.validationEnabled);
  return { download: Boolean(params.download) };
}

export function formatPersistenceError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function parseAndValidateImportedProject(
  text: string,
  validationEnabled: boolean,
): ProjectSchema {
  const parsed = parseProjectJson(text);
  if (!validationEnabled) return parsed;

  const validation = ProjectControllers.validate(parsed);
  if (!validation.valid) {
    const first = validation.errors[0]?.message ?? "Doğrulama başarısız";
    throw new Error(
      `${getMessages().toast.validationFailed(validation.errors.length)}: ${first}`,
    );
  }
  return parsed;
}
