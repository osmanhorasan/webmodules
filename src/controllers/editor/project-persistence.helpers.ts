/**
 * @fileoverview Proje kaydetme — localStorage ve veritabanı (API) adaptörleri
 * @module editor/project-persistence
 *
 * Dış tüketim için {@link PersistenceController} (`controllers/persistence`) tercih edin.
 */
import type { ProjectSchema } from "../../modules/project/project.types";
import type {
  DatabaseConnectionConfig,
  ProjectPersistencePreferences,
  ProjectPersistenceSavePayload,
  ProjectSaveBackend,
} from "../../modules/editor/persistence.types";
import {
  hydrateProjectAssets,
  stripAssetBlobsForLocalStorage,
} from "./project-asset-blob-storage.helpers";

export const PERSISTENCE_PREFS_STORAGE_KEY = "wm-editor-persistence-prefs" as const;
export const DEFAULT_LOCAL_STORAGE_PROJECT_KEY = "wm-editor-project" as const;

const DEFAULT_PREFS: ProjectPersistencePreferences = {
  backend: "localStorage",
  localStorageKey: DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProjectSchema(value: unknown): value is ProjectSchema {
  return (
    isObject(value) &&
    isObject(value.metadata) &&
    typeof value.metadata.name === "string" &&
    value.metadata.name.trim().length > 0
  );
}

/** JSON.parse + şema doğrulama — içe aktarma için */
export function parseProjectJson(text: string): ProjectSchema {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Geçersiz JSON dosyası.");
  }
  if (!isProjectSchema(parsed)) {
    throw new Error("Geçersiz proje JSON — metadata.name gerekli.");
  }
  return parsed;
}

export function getDefaultPersistencePreferences(): ProjectPersistencePreferences {
  return { ...DEFAULT_PREFS };
}

export function loadPersistencePreferences(): ProjectPersistencePreferences {
  if (typeof localStorage === "undefined") {
    return getDefaultPersistencePreferences();
  }

  try {
    const raw = localStorage.getItem(PERSISTENCE_PREFS_STORAGE_KEY);
    if (!raw) return getDefaultPersistencePreferences();
    const parsed = JSON.parse(raw) as Partial<ProjectPersistencePreferences>;
    const backend: ProjectSaveBackend =
      parsed.backend === "database" ? "database" : "localStorage";
    return {
      backend,
      localStorageKey:
        typeof parsed.localStorageKey === "string" && parsed.localStorageKey.trim()
          ? parsed.localStorageKey.trim()
          : DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
      database: parsed.database
        ? normalizeDatabaseConfig(parsed.database)
        : undefined,
    };
  } catch {
    return getDefaultPersistencePreferences();
  }
}

export function savePersistencePreferences(
  prefs: ProjectPersistencePreferences,
): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(PERSISTENCE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
}

function normalizeDatabaseConfig(
  input: Partial<DatabaseConnectionConfig>,
): DatabaseConnectionConfig {
  return {
    host: String(input.host ?? "").trim(),
    port: Number(input.port) || 5432,
    database: String(input.database ?? "").trim(),
    username: String(input.username ?? "").trim(),
    password: String(input.password ?? ""),
    apiUrl: String(input.apiUrl ?? "").trim().replace(/\/+$/, ""),
    apiKey: input.apiKey ? String(input.apiKey).trim() : undefined,
  };
}

export function validateDatabaseConfig(
  config?: DatabaseConnectionConfig,
): string | null {
  if (!config) {
    return "Veritabanı bağlantı bilgileri eksik.";
  }
  if (!config.apiUrl?.trim()) {
    return "API adresi (apiUrl) zorunludur.";
  }
  try {
    // eslint-disable-next-line no-new
    new URL(config.apiUrl.trim());
  } catch {
    return "API adresi geçerli bir URL olmalıdır.";
  }
  return null;
}

function isStorageQuotaExceeded(error: unknown): boolean {
  if (error instanceof DOMException) {
    return (
      error.name === "QuotaExceededError" ||
      error.code === 22 ||
      error.code === 1014
    );
  }
  if (error instanceof Error) {
    return error.message.toLowerCase().includes("quota");
  }
  return false;
}

function formatLocalStorageQuotaError(): Error {
  return new Error(
    "Proje localStorage kotasına sığmıyor. Büyük CSS ve medya dosyaları IndexedDB'ye taşındı; " +
      "yine de sığmıyorsa Ctrl+Shift+S ile JSON olarak indirip projeyi dosyadan yükleyin " +
      "veya Ayarlar → Kayıt bölümünden veritabanı kaydını kullanın.",
  );
}

export function loadProjectFromLocalStorage(
  key: string = DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
): ProjectSchema | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProjectSchema;
    return isProjectSchema(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function loadProjectFromLocalStorageHydrated(
  key: string = DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
): Promise<ProjectSchema | null> {
  const project = loadProjectFromLocalStorage(key);
  if (!project) return null;
  try {
    return await hydrateProjectAssets(project, key);
  } catch {
    return project;
  }
}

export async function saveProjectToLocalStorage(
  project: ProjectSchema,
  key: string = DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
): Promise<void> {
  if (typeof localStorage === "undefined") {
    throw new Error("localStorage kullanılamıyor.");
  }

  let payload: ProjectSchema;
  try {
    payload = await stripAssetBlobsForLocalStorage(project, key);
  } catch (error) {
    if (isStorageQuotaExceeded(error)) {
      throw formatLocalStorageQuotaError();
    }
    throw error instanceof Error
      ? error
      : new Error("Asset verileri IndexedDB'ye yazılamadı.");
  }

  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch (error) {
    if (isStorageQuotaExceeded(error)) {
      throw formatLocalStorageQuotaError();
    }
    throw error instanceof Error ? error : new Error(String(error));
  }
}

async function saveProjectToDatabase(
  project: ProjectSchema,
  config: DatabaseConnectionConfig,
): Promise<void> {
  const validationError = validateDatabaseConfig(config);
  if (validationError) {
    throw new Error(validationError);
  }

  const payload: ProjectPersistenceSavePayload = {
    project,
    savedAt: new Date().toISOString(),
    connection: {
      host: config.host,
      port: config.port,
      database: config.database,
      username: config.username,
      password: config.password,
      apiUrl: config.apiUrl,
    },
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const response = await fetch(config.apiUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      detail || `Veritabanı kaydı başarısız (HTTP ${response.status}).`,
    );
  }
}

export async function loadProjectFromDatabase(
  config: DatabaseConnectionConfig,
): Promise<ProjectSchema | null> {
  const validationError = validateDatabaseConfig(config);
  if (validationError) {
    throw new Error(validationError);
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const url = `${config.apiUrl}/project`;
  const response = await fetch(url, { method: "GET", headers });
  if (response.status === 404) return null;
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      detail || `Veritabanı okuma başarısız (HTTP ${response.status}).`,
    );
  }

  const body = (await response.json()) as { project?: unknown };
  if (body.project && isProjectSchema(body.project)) {
    return body.project;
  }
  if (isProjectSchema(body)) {
    return body;
  }
  return null;
}

export async function persistProject(
  project: ProjectSchema,
  prefs: ProjectPersistencePreferences,
): Promise<void> {
  if (prefs.backend === "localStorage") {
    await saveProjectToLocalStorage(project, prefs.localStorageKey);
    return;
  }

  const db = prefs.database ?? normalizeDatabaseConfig({});
  await saveProjectToDatabase(project, db);
}

export async function testPersistenceConnection(
  config: DatabaseConnectionConfig,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const validationError = validateDatabaseConfig(config);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  try {
    const response = await fetch(`${config.apiUrl}/project`, {
      method: "GET",
      headers,
    });
    if (response.ok) {
      return { ok: true, message: "Proje kayıt API bağlantısı başarılı." };
    }
    if (response.status === 404) {
      return {
        ok: true,
        message: "API erişilebilir (henüz kayıtlı proje yok).",
      };
    }
    const detail = await response.text().catch(() => "");
    return {
      ok: false,
      error: detail || `Proje kayıt API hatası (HTTP ${response.status}).`,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Bağlantı kurulamadı.",
    };
  }
}

export async function loadPersistedProject(
  prefs: ProjectPersistencePreferences,
  fallback?: ProjectSchema,
): Promise<ProjectSchema | null> {
  if (prefs.backend === "localStorage") {
    const loaded =
      (await loadProjectFromLocalStorageHydrated(prefs.localStorageKey)) ??
      fallback ??
      null;
    return loaded;
  }

  const db = prefs.database;
  if (!db?.apiUrl) {
    return fallback ?? null;
  }

  try {
    const loaded = await loadProjectFromDatabase(db);
    return loaded ?? fallback ?? null;
  } catch {
    return fallback ?? null;
  }
}

export function resolveInitialProject(
  seed?: ProjectSchema,
): ProjectSchema | undefined {
  const prefs = loadPersistencePreferences();
  if (prefs.backend === "localStorage") {
    return loadProjectFromLocalStorage(prefs.localStorageKey) ?? seed;
  }
  return seed;
}
