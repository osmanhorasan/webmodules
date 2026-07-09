/**
 * @fileoverview API endpoints paneli
 * @module panel/api-endpoints
 */
import type { ID } from "../../modules/common/index";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import type Editor from "../editor/editor.controllers";
import { ComponentDataRuntimeController } from "../api/component-data-runtime.controllers";
import { resolveProjectApiBaseUrl } from "../api/resolve-project-api.helpers";
import { PanelListBase } from "./panel-list.base";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export interface ApiEndpointsMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
}

export interface ApiEndpointsMountResult {
  readonly root: HTMLElement;
  update(): void;
  destroy(): void;
}

function createConfigField(
  doc: Document,
  label: string,
  input: HTMLInputElement,
): HTMLElement {
  const field = doc.createElement("div");
  field.className = "wm-api-config-field";

  const labelEl = doc.createElement("label");
  labelEl.className = "wm-prop-label";
  labelEl.textContent = label;

  field.append(labelEl, input);
  return field;
}

export namespace ApiEndpointsController {
  export function mount(options: ApiEndpointsMountOptions): ApiEndpointsMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);
    let activeId: ID | undefined;
    let baseUrlTimer: ReturnType<typeof setTimeout> | undefined;
    let nameTimer: ReturnType<typeof setTimeout> | undefined;

    const toolbar = doc.createElement("div");
    toolbar.className = "wm-api-endpoints-toolbar";

    const hint = doc.createElement("p");
    hint.className = "wm-api-endpoints-hint";
    hint.textContent =
      "İçerik API adresini ve endpoint'leri buradan yönetin. Elementlere veri bağlamak için önce base URL tanımlayın.";

    const baseUrlInput = doc.createElement("input");
    baseUrlInput.type = "url";
    baseUrlInput.className = "wm-prop-input";
    baseUrlInput.placeholder = "https://api.example.com";
    baseUrlInput.autocomplete = "off";

    const nameInput = doc.createElement("input");
    nameInput.type = "text";
    nameInput.className = "wm-prop-input";
    nameInput.placeholder = "İçerik API";
    nameInput.autocomplete = "off";

    const configForm = doc.createElement("div");
    configForm.className = "wm-api-config-form";
    configForm.append(
      createConfigField(doc, "API Base URL", baseUrlInput),
      createConfigField(doc, "API adı", nameInput),
    );

    const actions = doc.createElement("div");
    actions.className = "wm-api-endpoints-actions";

    const testBtn = doc.createElement("button");
    testBtn.type = "button";
    testBtn.className = "wm-top-bar-btn";
    testBtn.textContent = "Seçili endpoint'i test et";
    testBtn.setAttribute("data-api-test", "true");

    const statusEl = doc.createElement("pre");
    statusEl.className = "wm-api-endpoints-status";
    statusEl.hidden = true;
    statusEl.setAttribute("data-api-status", "true");
    statusEl.setAttribute("role", "status");
    statusEl.setAttribute("aria-live", "polite");

    actions.appendChild(testBtn);
    toolbar.append(hint, configForm, actions, statusEl);
    options.container.prepend(toolbar);

    const syncConfigFromProject = () => {
      const api = options.editor.getProject().api;
      baseUrlInput.value = api?.baseUrl ?? "";
      nameInput.value = api?.name ?? "";
    };

    const scheduleProjectApiPatch = (
      timerRef: { current?: ReturnType<typeof setTimeout> },
      patch: Partial<ProjectAPI>,
    ) => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        options.editor.updateProjectApi(patch);
      }, 350);
    };

    const baseUrlTimerRef: { current?: ReturnType<typeof setTimeout> } = {
      current: baseUrlTimer,
    };
    const nameTimerRef: { current?: ReturnType<typeof setTimeout> } = {
      current: nameTimer,
    };

    baseUrlInput.addEventListener("input", () => {
      scheduleProjectApiPatch(baseUrlTimerRef, {
        baseUrl: baseUrlInput.value.trim(),
      });
    });

    nameInput.addEventListener("input", () => {
      scheduleProjectApiPatch(nameTimerRef, {
        name: nameInput.value.trim() || "İçerik API",
      });
    });

    const toItems = (api: ProjectAPI | undefined) =>
      (api?.endpoints ?? []).map((e) => ({
        id: e.id,
        title: `${e.method} ${e.path}`,
        subtitle: e.name,
      }));

    const list = PanelListBase.mount({
      container: options.container,
      emptyLabel: "Endpoint yok",
      searchPlaceholder: "Endpoint ara…",
      items: toItems(options.editor.getProject().api),
      onSelect: (id) => {
        activeId = id;
        options.editor.setInspectorContext({ type: "apiEndpoint", id });
      },
    });

    testBtn.addEventListener("click", () => {
      if (!activeId) {
        statusEl.hidden = false;
        statusEl.textContent = "Önce bir endpoint seçin.";
        statusEl.classList.add("is-error");
        return;
      }

      const baseUrl = resolveProjectApiBaseUrl(options.editor.getProject());
      if (!baseUrl) {
        statusEl.hidden = false;
        statusEl.textContent = "Önce API Base URL tanımlayın.";
        statusEl.classList.add("is-error");
        return;
      }

      statusEl.hidden = false;
      statusEl.textContent = "İstek gönderiliyor…";
      statusEl.classList.remove("is-error");

      const started = performance.now();
      void ComponentDataRuntimeController.fetchEndpointPayload(
        options.editor.getProject(),
        activeId,
      ).then((result) => {
        const elapsed = Math.round(performance.now() - started);
        statusEl.hidden = false;
        if (result.ok) {
          statusEl.classList.remove("is-error");
          const preview = JSON.stringify(result.data, null, 2);
          statusEl.textContent = `200 OK · ${elapsed}ms\n${preview.slice(0, 1200)}${preview.length > 1200 ? "…" : ""}`;
        } else {
          statusEl.classList.add("is-error");
          statusEl.textContent = `${result.error} · ${elapsed}ms`;
        }
      });
    });

    syncConfigFromProject();

    return {
      root: list.root,
      update() {
        syncConfigFromProject();
        list.update(toItems(options.editor.getProject().api), activeId);
      },
      destroy() {
        clearTimeout(baseUrlTimerRef.current);
        clearTimeout(nameTimerRef.current);
        toolbar.remove();
        list.destroy();
      },
    };
  }
}

export function ensureProjectApi(editor: Editor): ProjectAPI {
  const project = editor.getProject();
  return (
    project.api ?? {
      id: "api-default",
      name: "İçerik API",
      baseUrl: "",
      endpoints: [],
    }
  );
}

export function addApiEndpoint(editor: Editor, endpoint: APIEndpoint): void {
  const api = ensureProjectApi(editor);
  const endpoints = [...(api.endpoints ?? []), endpoint];
  editor.updateProjectApi({ endpoints });
}

export function updateApiEndpoint(
  editor: Editor,
  endpointId: ID,
  updates: Partial<Omit<APIEndpoint, "id">>,
): void {
  editor.updateApiEndpoint(endpointId, updates);
}
