/**
 * @fileoverview Proje kayıt tercihleri — localStorage veya veritabanı
 * @module editor/persistence
 */
import type { ProjectSchema } from "../project/project.types";

export type ProjectSaveBackend = "localStorage" | "database";

export interface DatabaseConnectionConfig {
  readonly host: string;
  readonly port: number;
  readonly database: string;
  readonly username: string;
  readonly password: string;
  readonly apiUrl: string;
  readonly apiKey?: string;
}

export interface ProjectPersistencePreferences {
  readonly backend: ProjectSaveBackend;
  readonly localStorageKey: string;
  readonly database?: DatabaseConnectionConfig;
}

export interface ProjectPersistenceSavePayload {
  readonly project: ProjectSchema;
  readonly savedAt: string;
  readonly connection?: DatabaseConnectionConfig;
}
