/**
 * @fileoverview Kayıt tercihleri — localStorage / veritabanı
 * @module panel/persistence-settings
 */
import type {
  DatabaseConnectionConfig,
  ProjectPersistencePreferences,
  ProjectSaveBackend,
} from "../../modules/editor/persistence.types";
import {
  getDefaultPersistencePreferences,
  loadPersistencePreferences,
  savePersistencePreferences,
  validateDatabaseConfig,
} from "../editor/project-persistence.helpers";

export const PERSISTENCE_SETTINGS_STYLES_ID =
  "wm-persistence-settings-styles" as const;

const CSS = `
.wm-persistence-settings {
  display: flex;
  flex-direction: column;
  gap: var(--wm-gap-md, 16px);
  padding: var(--wm-gap-md, 16px);
  border-top: 1px solid var(--wm-color-border);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
}
.wm-persistence-title {
  margin: 0;
  font-family: var(--wm-font-heading);
  font-size: var(--wm-font-size-sm);
  font-weight: var(--wm-font-weight-bold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--wm-color-text-muted);
}
.wm-persistence-hint {
  margin: 0;
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text-muted);
}
.wm-persistence-field {
  display: flex;
  flex-direction: column;
  gap: var(--wm-gap-xs, 6px);
}
.wm-persistence-label {
  font-size: var(--wm-font-size-sm);
  font-weight: var(--wm-font-weight-bold);
  color: var(--wm-color-text-muted);
}
.wm-persistence-input,
.wm-persistence-select {
  width: 100%;
  box-sizing: border-box;
  padding: var(--wm-gap-xs, 6px) var(--wm-gap-sm, 10px);
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-md, 8px);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text);
  background: var(--wm-color-bg);
}
.wm-persistence-input:focus,
.wm-persistence-select:focus {
  outline: none;
  border-color: var(--wm-color-primary);
}
.wm-persistence-db-grid {
  display: grid;
  grid-template-columns: 1fr 5rem;
  gap: var(--wm-gap-sm, 10px);
}
.wm-persistence-status {
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-success, #15803d);
}
.wm-persistence-status.is-error {
  color: var(--wm-color-error);
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(PERSISTENCE_SETTINGS_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = PERSISTENCE_SETTINGS_STYLES_ID;
  style.textContent = CSS;
  doc.head.appendChild(style);
}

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
    ensureStyles(doc);

    let prefs = loadPersistencePreferences();

    const root = doc.createElement("div");
    root.className = "wm-persistence-settings";

    root.innerHTML = `
      <h3 class="wm-persistence-title">Kayıt</h3>
      <p class="wm-persistence-hint">
        Projeyi kaydederken kullanılacak yöntemi seçin. Veritabanı modunda API ve bağlantı bilgileri gerekir.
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
        <div class="wm-persistence-field">
          <label class="wm-persistence-label" for="wm-persist-api-url">API adresi (POST kayıt, GET /project okuma)</label>
          <input id="wm-persist-api-url" class="wm-persistence-input" data-persist="apiUrl" type="url" placeholder="https://api.example.com/projects" />
        </div>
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
      input.addEventListener("change", persistAndNotify);
    }

    return {
      root,
      getPreferences: () => collectPreferences(),
      destroy() {
        root.remove();
      },
    };
  }
}
