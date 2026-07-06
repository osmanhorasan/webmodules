/**
 * @fileoverview API endpoints paneli
 * @module panel/api-endpoints
 */
import type { ID } from "../../modules/common/index";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import type Editor from "../editor/editor.controllers";
import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";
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

export namespace ApiEndpointsController {
  export function mount(options: ApiEndpointsMountOptions): ApiEndpointsMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);
    let activeId: ID | undefined;

    const toolbar = doc.createElement("div");
    toolbar.className = "wm-api-endpoints-toolbar";
    toolbar.innerHTML = `
      <p class="wm-api-endpoints-hint">
        <strong>İçerik API</strong> — tasarımlara bağlanan veri kaynağı (<code>project.api.baseUrl</code>).
      </p>
      <button type="button" class="wm-top-bar-btn" data-api-test>Seçili endpoint'i test et</button>
      <p class="wm-api-endpoints-status" data-api-status hidden></p>
    `;

    const statusEl = toolbar.querySelector(
      "[data-api-status]",
    ) as HTMLParagraphElement;
    const testBtn = toolbar.querySelector(
      "[data-api-test]",
    ) as HTMLButtonElement;

    const toItems = (api: ProjectAPI | undefined) =>
      (api?.endpoints ?? []).map((e) => ({
        id: e.id,
        title: `${e.method} ${e.path}`,
        subtitle: e.name,
      }));

    options.container.prepend(toolbar);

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
        statusEl.textContent = "project.api.baseUrl tanımlı değil.";
        statusEl.classList.add("is-error");
        return;
      }

      statusEl.hidden = false;
      statusEl.textContent = "İstek gönderiliyor…";
      statusEl.classList.remove("is-error");

      void ContentApiRuntimeController.fetchEndpointData(
        options.editor.getProject(),
        activeId,
      ).then((result) => {
        statusEl.hidden = false;
        if (result.ok) {
          statusEl.classList.remove("is-error");
          statusEl.textContent = `Başarılı: ${result.value.slice(0, 240)}`;
        } else {
          statusEl.classList.add("is-error");
          statusEl.textContent = result.error;
        }
      });
    });

    return {
      root: list.root,
      update() {
        list.update(toItems(options.editor.getProject().api), activeId);
      },
      destroy() {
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
      name: "API",
      baseUrl: "",
      endpoints: [],
    }
  );
}

export function addApiEndpoint(editor: Editor, endpoint: APIEndpoint): void {
  const api = ensureProjectApi(editor);
  const endpoints = [...(api.endpoints ?? []), endpoint];
  editor.importProject({
    ...editor.getProject(),
    api: { ...api, endpoints },
  });
}
