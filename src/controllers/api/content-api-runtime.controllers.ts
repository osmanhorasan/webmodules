/**
 * @fileoverview Canvas/önizlemede içerik API veri bağlama
 * @module api/content-runtime
 */
import type { ID } from "../../modules/common/index";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import type { ProjectSchema } from "../../modules/project/index";
import { ApiControllers } from "./api.controllers";
import { resolveProjectApiBaseUrl } from "./resolve-project-api.helpers";

export const CONTENT_API_ENDPOINT_ATTR = "data-wm-api-endpoint" as const;
export const CONTENT_API_FIELD_ATTR = "data-wm-api-field" as const;
export const CONTENT_API_PLACEHOLDER_CLASS = "wm-api-data-placeholder" as const;

function findEndpoint(api: ProjectAPI | undefined, endpointId: string): APIEndpoint | undefined {
  return api?.endpoints?.find((entry) => String(entry.id) === endpointId);
}

function readField(data: unknown, fieldPath: string | undefined): string {
  if (!fieldPath?.trim()) {
    if (data === undefined || data === null) return "";
    return typeof data === "string" ? data : JSON.stringify(data);
  }

  const parts = fieldPath.trim().split(".");
  let current: unknown = data;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return "";
    }
    current = (current as Record<string, unknown>)[part];
  }

  if (current === undefined || current === null) return "";
  return typeof current === "string" ? current : String(current);
}

export namespace ContentApiRuntimeController {
  export async function fetchEndpointData(
    project: ProjectSchema,
    endpointId: ID,
  ): Promise<{ ok: true; value: string } | { ok: false; error: string }> {
    const baseUrl = resolveProjectApiBaseUrl(project);
    if (!baseUrl) {
      return { ok: false, error: "İçerik API baseUrl tanımlı değil." };
    }

    const endpoint = findEndpoint(project.api, String(endpointId));
    if (!endpoint) {
      return { ok: false, error: `Endpoint bulunamadı: ${endpointId}` };
    }

    const client = ApiControllers.createClient({ baseUrl });
    const response = await client.request({
      method: endpoint.method,
      url: endpoint.path,
      headers: endpoint.headers,
      params: endpoint.params,
      data: endpoint.body,
      timeout: endpoint.timeout,
      retry: endpoint.retry,
      retryDelay: endpoint.retryDelay,
    });

    if (!response.success) {
      return {
        ok: false,
        error: response.error?.message ?? "API isteği başarısız.",
      };
    }

    return { ok: true, value: readField(response.data, undefined) };
  }

  export async function applyDataBindings(
    doc: Document,
    project: ProjectSchema,
  ): Promise<void> {
    const root = doc.body;
    if (!root) return;

    const nodes = root.querySelectorAll(`[${CONTENT_API_ENDPOINT_ATTR}]`);
    if (!nodes.length) return;

    const baseUrl = resolveProjectApiBaseUrl(project);
    if (!baseUrl) return;

    const client = ApiControllers.createClient({ baseUrl });

    await Promise.all(
      Array.from(nodes).map(async (node) => {
        if (!(node instanceof HTMLElement)) return;
        const endpointId = node.getAttribute(CONTENT_API_ENDPOINT_ATTR)?.trim();
        if (!endpointId) return;

        const endpoint = findEndpoint(project.api, endpointId);
        if (!endpoint) {
          node.classList.add(CONTENT_API_PLACEHOLDER_CLASS);
          if (!node.textContent?.trim()) {
            node.textContent = `[API: ${endpointId} bulunamadı]`;
          }
          return;
        }

        try {
          const response = await client.request({
            method: endpoint.method,
            url: endpoint.path,
            headers: endpoint.headers,
            params: endpoint.params,
            data: endpoint.body,
            timeout: endpoint.timeout,
            retry: endpoint.retry,
            retryDelay: endpoint.retryDelay,
          });

          const fieldPath = node.getAttribute(CONTENT_API_FIELD_ATTR) ?? undefined;
          if (!response.success) {
            node.classList.add(CONTENT_API_PLACEHOLDER_CLASS);
            node.textContent =
              response.error?.message ?? `[API hata: ${endpoint.name}]`;
            return;
          }

          node.classList.remove(CONTENT_API_PLACEHOLDER_CLASS);
          const value = readField(response.data, fieldPath);
          if (node.tagName === "INPUT" || node.tagName === "TEXTAREA") {
            (node as HTMLInputElement).value = value;
          } else {
            node.textContent = value;
          }
        } catch (error) {
          node.classList.add(CONTENT_API_PLACEHOLDER_CLASS);
          node.textContent =
            error instanceof Error ? error.message : "[API bağlantı hatası]";
        }
      }),
    );
  }
}
