/**
 * @fileoverview Proje içerik API base URL çözümleyici
 * @module api/resolve-project-api
 */
import type { ProjectSchema } from "../../modules/project/index";

/** İçerik/tasarım verisi API kök adresi — persistence API ile karıştırılmamalı */
export function resolveProjectApiBaseUrl(project: ProjectSchema): string {
  const fromApi = project.api?.baseUrl?.trim();
  if (fromApi) return fromApi.replace(/\/+$/, "");
  const fromConfig = project.config?.apiBaseUrl?.trim();
  if (fromConfig) return fromConfig.replace(/\/+$/, "");
  return "";
}
