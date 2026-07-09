/**
 * @fileoverview Kayıt tercihleri — localStorage / veritabanı
 * @module panel/persistence-settings
 */
import type {
  DatabaseConnectionConfig,
  ProjectPersistencePreferences,
  ProjectSaveBackend,
} from "../../modules/editor/persistence.types";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import {
  getDefaultPersistencePreferences,
  loadPersistencePreferences,
  savePersistencePreferences,
  testPersistenceConnection,
  validateDatabaseConfig,
} from "../editor/project-persistence.helpers";

export const PERSISTENCE_SETTINGS_STYLES_ID =
  "wm-persistence-settings-styles" as const;

function readDbFromForm(root: HTMLElement): DatabaseConnectionConfig {
  const read = (name: string) =>
    (root.querySelector(`[data-persist="${name}"]`) as HTMLInputElement | null)
      ?.value ?? "";
  return {
    host: read("host").trim(),
    port: Number(read("port")) || 5432,
    database: read("database").trim(),
    username: read("username").trim(),
    password: read("password"),
    apiUrl: read("apiUrl").trim().replace(/\/+$/, ""),
    apiKey: read("apiKey").trim() || undefined,
  };
}

function writeDbToForm(
  root: HTMLElement,
  db: DatabaseConnectionConfig | undefined,
): void {
  const write = (name: string, value: string | number) => {
    const input = root.querySelector(
      `[data-persist="${name}"]`,
    ) as HTMLInputElement | null;
    if (input) input.value = String(value);
  };
  const config = db ?? getDefaultPersistencePreferences().database;
  write("host", config?.host ?? "");
  write("port", config?.port ?? 5432);
  write("database", config?.database ?? "");
  write("username", config?.username ?? "");
  write("password", config?.password ?? "");
  write("apiUrl", config?.apiUrl ?? "");
  write("apiKey", config?.apiKey ?? "");
}

export interface PersistenceSettingsMountOptions {
  readonly container: HTMLElement;
  readonly onChange?: (prefs: ProjectPersistencePreferences) => void;
}

export interface PersistenceSettingsMountResult {
  readonly root: HTMLElement;
  getPreferences(): ProjectPersistencePreferences;
  destroy(): void;
}

export namespace PersistenceSettingsController {
  export function mount(
    options: PersistenceSettingsMountOptions,
  ): PersistenceSettingsMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    let prefs = loadPersistencePreferences();

    const root = doc.createElement("div");
    root.className = "wm-persistence-settings";

    root.innerHTML = `
      <h3 class="wm-persistence-title">Kayıt</h3>
      <p class="wm-persistence-hint">
        <strong>Proje kayıt API</strong> — JSON kaydetme ve veritabanı senkronu için kullanılır.
        Tasarım verisi (içerik API) proje ayarlarındaki <code>project.api.baseUrl</code> ile ayrıdır.
      </p>
      <div class="wm-persistence-field">
        <label class="wm-persistence-label" for="wm-persist-backend">Kayıt yöntemi</label>
        <select id="wm-persist-backend" class="wm-persistence-select" data-persist="backend">
          <option value="localStorage">localStorage</option>
          <option value="database">Veritabanı (API)</option>
        </select>
      </div>
      <div class="wm-persistence-local-fields">
        <div class="wm-persistence-field">
          <label class="wm-persistence-label" for="wm-persist-ls-key">localStorage anahtarı</label>
          <input id="wm-persist-ls-key" class="wm-persistence-input" data-persist="localStorageKey" type="text" placeholder="wm-editor-project" />
        </div>
      </div>
      <div class="wm-persistence-db-fields" hidden>
        <p class="wm-persistence-hint">
          Editör yalnızca <strong>Proje kayıt API</strong> adresine HTTP ile bağlanır
          (<code>POST/GET /project</code>). PostgreSQL bilgileri isteğe bağlıdır;
          sunucu bunları kendi tarafında kullanır.
        </p>
        <div class="wm-persistence-field">
          <label class="wm-persistence-label" for="wm-persist-api-url">Proje kayıt API adresi</label>
          <input id="wm-persist-api-url" class="wm-persistence-input" data-persist="apiUrl" type="url" placeholder="http://localhost:3920" />
        </div>
        <div class="wm-persistence-field">
          <button type="button" class="wm-top-bar-btn" data-persist="testConnection">Bağlantıyı test et</button>
        </div>
        <details class="wm-persistence-db-advanced">
          <summary>Gelişmiş (sunucu metadata)</summary>
          <div class="wm-persistence-db-grid">
            <div class="wm-persistence-field">
              <label class="wm-persistence-label" for="wm-persist-host">Sunucu</label>
              <input id="wm-persist-host" class="wm-persistence-input" data-persist="host" type="text" placeholder="localhost" />
            </div>
            <div class="wm-persistence-field">
              <label class="wm-persistence-label" for="wm-persist-port">Port</label>
              <input id="wm-persist-port" class="wm-persistence-input" data-persist="port" type="number" placeholder="5432" />
            </div>
          </div>
          <div class="wm-persistence-field">
            <label class="wm-persistence-label" for="wm-persist-db-name">Veritabanı adı</label>
            <input id="wm-persist-db-name" class="wm-persistence-input" data-persist="database" type="text" />
          </div>
          <div class="wm-persistence-field">
            <label class="wm-persistence-label" for="wm-persist-user">Kullanıcı adı</label>
            <input id="wm-persist-user" class="wm-persistence-input" data-persist="username" type="text" />
          </div>
          <div class="wm-persistence-field">
            <label class="wm-persistence-label" for="wm-persist-pass">Şifre</label>
            <input id="wm-persist-pass" class="wm-persistence-input" data-persist="password" type="password" autocomplete="off" />
          </div>
          <div class="wm-persistence-field">
            <label class="wm-persistence-label" for="wm-persist-api-key">API anahtarı (isteğe bağlı)</label>
            <input id="wm-persist-api-key" class="wm-persistence-input" data-persist="apiKey" type="password" autocomplete="off" />
          </div>
        </details>
      </div>
      <p class="wm-persistence-status" data-persist="status" hidden></p>
    `;

    options.container.appendChild(root);

    const backendSelect = root.querySelector(
      '[data-persist="backend"]',
    ) as HTMLSelectElement;
    const localFields = root.querySelector(
      ".wm-persistence-local-fields",
    ) as HTMLElement;
    const dbFields = root.querySelector(
      ".wm-persistence-db-fields",
    ) as HTMLElement;
    const lsKeyInput = root.querySelector(
      '[data-persist="localStorageKey"]',
    ) as HTMLInputElement;
    const statusEl = root.querySelector(
      '[data-persist="status"]',
    ) as HTMLParagraphElement;

    const syncVisibility = (backend: ProjectSaveBackend) => {
      localFields.hidden = backend !== "localStorage";
      dbFields.hidden = backend !== "database";
    };

    const collectPreferences = (): ProjectPersistencePreferences => {
      const backend = backendSelect.value as ProjectSaveBackend;
      const localStorageKey =
        lsKeyInput.value.trim() ||
        getDefaultPersistencePreferences().localStorageKey;
      if (backend === "database") {
        return {
          backend,
          localStorageKey,
          database: readDbFromForm(root),
        };
      }
      return { backend, localStorageKey };
    };

    const showStatus = (message: string, isError = false) => {
      statusEl.hidden = false;
      statusEl.textContent = message;
      statusEl.classList.toggle("is-error", isError);
    };

    const persistAndNotify = () => {
      prefs = collectPreferences();
      if (prefs.backend === "database") {
        const error = validateDatabaseConfig(prefs.database);
        if (error) {
          showStatus(error, true);
          return;
        }
      }
      savePersistencePreferences(prefs);
      showStatus("Kayıt tercihleri kaydedildi.");
      options.onChange?.(prefs);
    };

    backendSelect.value = prefs.backend;
    lsKeyInput.value = prefs.localStorageKey;
    writeDbToForm(root, prefs.database);
    syncVisibility(prefs.backend);

    backendSelect.addEventListener("change", () => {
      syncVisibility(backendSelect.value as ProjectSaveBackend);
      persistAndNotify();
    });

    lsKeyInput.addEventListener("change", persistAndNotify);
    for (const input of root.querySelectorAll<HTMLInputElement>(
      ".wm-persistence-db-fields [data-persist]",
    )) {
      if (input.tagName === "BUTTON") continue;
      input.addEventListener("change", persistAndNotify);
    }

    const testBtn = root.querySelector(
      '[data-persist="testConnection"]',
    ) as HTMLButtonElement | null;
    testBtn?.addEventListener("click", () => {
      const prefs = collectPreferences();
      if (prefs.backend !== "database" || !prefs.database) {
        showStatus("Önce veritabanı (API) modunu seçin.", true);
        return;
      }
      void testPersistenceConnection(prefs.database).then((result) => {
        if (result.ok) showStatus(result.message);
        else showStatus(result.error, true);
      });
    });

    return {
      root,
      getPreferences: () => collectPreferences(),
      destroy() {
        root.remove();
      },
    };
  }
}
