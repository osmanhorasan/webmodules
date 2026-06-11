/**
 * @fileoverview API endpoints paneli
 * @module panel/api-endpoints
 */
import type { ID } from "../../modules/common/index";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import type Editor from "../editor/editor.controllers";
import { PanelListBase } from "./panel-list.base";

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
    let activeId: ID | undefined;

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

    return {
      root: list.root,
      update() {
        list.update(toItems(options.editor.getProject().api), activeId);
      },
      destroy() {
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
