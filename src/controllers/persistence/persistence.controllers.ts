/**
 * @fileoverview Proje kayıt — tek giriş noktası (localStorage, dosya, opsiyonel API)
 * @module persistence
 *
 * npm kütüphanesi olarak kullanımda sunucu **zorunlu değildir**.
 * Varsayılan: localStorage + JSON dosya dışa/içe aktarma.
 * Uzak kayıt için `saveToApi` / `loadFromApi` veya editör ayarlarındaki `database.apiUrl`.
 */
import type { ProjectSchema } from "../../modules/project/project.types";
import type {
  DatabaseConnectionConfig,
  ProjectPersistencePreferences,
} from "../../modules/editor/persistence.types";
import {
  DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
  getDefaultPersistencePreferences,
  loadPersistedProject,
  loadPersistencePreferences,
  loadProjectFromDatabase,
  loadProjectFromLocalStorage,
  loadProjectFromLocalStorageHydrated,
  parseProjectJson,
  persistProject,
  savePersistencePreferences,
  saveProjectToLocalStorage,
  testPersistenceConnection,
  validateDatabaseConfig,
} from "../editor/project-persistence.helpers";

export interface DownloadProjectJsonOptions {
  readonly pretty?: boolean;
  readonly filename?: string;
}

function safeFilename(name: string): string {
  return (
    name
      .trim()
      .replace(/[^\w\-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "proje"
  );
}

export namespace PersistenceController {
  /** Varsayılan kayıt tercihleri (backend: localStorage) */
  export function getDefaultPreferences(): ProjectPersistencePreferences {
    return getDefaultPersistencePreferences();
  }

  /** Editör kayıt tercihlerini okur (`localStorage`: `wm-editor-persistence-prefs`) */
  export function loadPreferences(): ProjectPersistencePreferences {
    return loadPersistencePreferences();
  }

  /** Kayıt tercihlerini yazar */
  export function savePreferences(prefs: ProjectPersistencePreferences): void {
    savePersistencePreferences(prefs);
  }

  /** JSON metnini `ProjectSchema` olarak doğrular */
  export function parseJson(text: string): ProjectSchema {
    return parseProjectJson(text);
  }

  /** Proje JSON'unu metin olarak üretir */
  export function serializeProject(
    project: ProjectSchema,
    pretty = true,
  ): string {
    return JSON.stringify(project, null, pretty ? 2 : undefined);
  }

  /** Tarayıcıda `.json` dosyası indirir (sunucu gerekmez) */
  export function downloadProjectJson(
    project: ProjectSchema,
    options?: DownloadProjectJsonOptions,
  ): void {
    if (typeof document === "undefined") {
      throw new Error("downloadProjectJson yalnızca tarayıcıda kullanılabilir.");
    }

    const pretty = options?.pretty ?? true;
    const json = serializeProject(project, pretty);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const baseName = options?.filename ?? safeFilename(project.metadata.name ?? "proje");
    anchor.href = url;
    anchor.download = baseName.endsWith(".json") ? baseName : `${baseName}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  /** `File` nesnesinden proje okur */
  export async function readProjectFromFile(file: File): Promise<ProjectSchema> {
    const text = await file.text();
    return parseProjectJson(text);
  }

  /** localStorage'a kaydet */
  export async function saveLocal(
    project: ProjectSchema,
    key: string = DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
  ): Promise<void> {
    await saveProjectToLocalStorage(project, key);
  }

  /** localStorage'dan oku (asset blob'ları hydrate edilmez) */
  export function loadLocal(
    key: string = DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
  ): ProjectSchema | null {
    return loadProjectFromLocalStorage(key);
  }

  /** localStorage'dan oku (IndexedDB asset hydrate) */
  export async function loadLocalHydrated(
    key: string = DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
  ): Promise<ProjectSchema | null> {
    return loadProjectFromLocalStorageHydrated(key);
  }

  /** Kayıtlı tercihlere göre kaydet (varsayılan: localStorage) */
  export async function save(
    project: ProjectSchema,
    prefs?: ProjectPersistencePreferences,
  ): Promise<void> {
    await persistProject(project, prefs ?? loadPersistencePreferences());
  }

  /** Kayıtlı tercihlere göre yükle */
  export async function load(
    prefs?: ProjectPersistencePreferences,
    fallback?: ProjectSchema,
  ): Promise<ProjectSchema | null> {
    return loadPersistedProject(prefs ?? loadPersistencePreferences(), fallback);
  }

  /** Opsiyonel: uzak proje kayıt API'sine yazar (`POST` `{ project, savedAt }`) */
  export async function saveToApi(
    project: ProjectSchema,
    config: DatabaseConnectionConfig,
  ): Promise<void> {
    await persistProject(project, {
      backend: "database",
      localStorageKey: DEFAULT_LOCAL_STORAGE_PROJECT_KEY,
      database: config,
    });
  }

  /** Opsiyonel: uzak API'den proje okur (`GET /project`) */
  export async function loadFromApi(
    config: DatabaseConnectionConfig,
  ): Promise<ProjectSchema | null> {
    return loadProjectFromDatabase(config);
  }

  /** Opsiyonel API yapılandırması doğrulama */
  export function validateApiConfig(
    config?: DatabaseConnectionConfig,
  ): string | null {
    return validateDatabaseConfig(config);
  }

  /** Opsiyonel API bağlantı testi */
  export async function testApiConnection(
    config: DatabaseConnectionConfig,
  ): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
    return testPersistenceConnection(config);
  }
}
