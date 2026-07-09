/**
 * @fileoverview Canvas/önizlemede içerik API veri bağlama
 * @module api/content-runtime
 */
import type { ID } from "../../modules/common/index";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Page } from "../../modules/page/index";
import { BLOCK_COMPONENT_ATTR } from "../../modules/block/index";
import {
  componentInstanceUsesDataSource,
  findComponentDataSourceEndpointId,
  shouldDeferPageApiToComponentDataSource,
} from "../component/component-bind.helpers";
import { ApiControllers } from "./api.controllers";
import { readApiFieldValue } from "./api-field.helpers";
import { resolveProjectApiBaseUrl } from "./resolve-project-api.helpers";
import { ComponentDataRuntimeController } from "./component-data-runtime.controllers";
import { StyleBindRuntimeController } from "../html/style-bind-runtime.helpers";
import {
  applyContainerPayloadToDom,
  resolveContainerElementTree,
  type LiveDataBindingOptions,
} from "./api-container-runtime.helpers";
import { isContentApiContainerAttrs } from "./page-api-container.helpers";

export const CONTENT_API_ENDPOINT_ATTR = "data-wm-api-endpoint" as const;
export const CONTENT_API_FIELD_ATTR = "data-wm-api-field" as const;
export const CONTENT_API_PLACEHOLDER_CLASS = "wm-api-data-placeholder" as const;

function findEndpoint(api: ProjectAPI | undefined, endpointId: string): APIEndpoint | undefined {
  return api?.endpoints?.find((entry) => String(entry.id) === endpointId);
}

async function requestEndpointValue(
  project: ProjectSchema,
  endpointId: string,
  fieldPath?: string,
): Promise<{ ok: true; value: string } | { ok: false; error: string }> {
  const baseUrl = resolveProjectApiBaseUrl(project);
  if (!baseUrl) {
    return { ok: false, error: "İçerik API baseUrl tanımlı değil." };
  }

  const endpoint = findEndpoint(project.api, endpointId);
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

  return { ok: true, value: readApiFieldValue(response.data, fieldPath) };
}

function stripApiBindingAttributes(
  attributes: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!attributes) return attributes;
  const next = { ...attributes };
  delete next[CONTENT_API_ENDPOINT_ATTR];
  delete next[CONTENT_API_FIELD_ATTR];
  return Object.keys(next).length ? next : undefined;
}

function stripContentApiEndpointFromTree(node: HTMLElementTypes): HTMLElementTypes {
  const attrs = stripApiBindingAttributes(
    (node.attributes ?? {}) as Record<string, unknown>,
  ) as HTMLElementTypes["attributes"];

  const children = node.children?.map((child) => stripContentApiEndpointFromTree(child));

  return {
    ...node,
    attributes: attrs,
    ...(children ? { children } : {}),
  };
}

async function resolveElementTree(
  nodes: readonly HTMLElementTypes[],
  project: ProjectSchema,
  insideComponentDataSourceSubtree = false,
): Promise<HTMLElementTypes[]> {
  const resolved: HTMLElementTypes[] = [];

  for (const node of nodes) {
    const deferPageApi = shouldDeferPageApiToComponentDataSource(
      project,
      insideComponentDataSourceSubtree,
      node,
    );
    const attrs = (node.attributes ?? {}) as Record<string, unknown>;
    const endpointId = attrs[CONTENT_API_ENDPOINT_ATTR];
    const fieldPath =
      typeof attrs[CONTENT_API_FIELD_ATTR] === "string"
        ? attrs[CONTENT_API_FIELD_ATTR]
        : undefined;
    let nextNode: HTMLElementTypes = node;

    if (!deferPageApi && typeof endpointId === "string" && endpointId.trim()) {
      const trimmedEndpoint = endpointId.trim();
      const trimmedField =
        typeof fieldPath === "string" && fieldPath.trim() ? fieldPath.trim() : undefined;

      if (!trimmedField && isContentApiContainerAttrs(attrs)) {
        const payload = await ComponentDataRuntimeController.fetchEndpointPayload(
          project,
          trimmedEndpoint as ID,
        );
        if (payload.ok) {
          const resolvedNode = await resolveContainerElementTree(node, payload.data);
          // Çözümleme yapılamadıysa endpoint'i bırak — DOM bind yedek yolu çalışsın
          const unresolved =
            !Array.isArray(resolvedNode) && resolvedNode === node;
          if (unresolved) {
            nextNode = node;
          } else if (Array.isArray(resolvedNode)) {
            resolved.push(...resolvedNode.map(stripContentApiEndpointFromTree));
            continue;
          } else {
            resolved.push(stripContentApiEndpointFromTree(resolvedNode));
            continue;
          }
        }
      } else if (trimmedField) {
        const result = await requestEndpointValue(project, trimmedEndpoint, trimmedField);
        const nextAttributes = stripApiBindingAttributes(attrs) as HTMLElementTypes["attributes"];

        nextNode = {
          ...node,
          attributes: nextAttributes,
          content: result.ok
            ? result.value
            : result.error || node.content || `[API hata: ${endpointId}]`,
        };
      }
    }

    const childInsideComponentDataSource =
      insideComponentDataSourceSubtree || componentInstanceUsesDataSource(project, node);

    if (node.children?.length) {
      nextNode = {
        ...nextNode,
        children: await resolveElementTree(
          nextNode.children ?? node.children,
          project,
          childInsideComponentDataSource,
        ),
      };
    }

    resolved.push(nextNode);
  }

  return resolved;
}

async function resolvePageContent(
  page: Page,
  project: ProjectSchema,
): Promise<Page> {
  if (!page.content?.length) return page;
  return {
    ...page,
    content: await resolveElementTree(page.content, project),
  };
}

function isElementNode(node: Node): node is HTMLElement {
  return node.nodeType === Node.ELEMENT_NODE;
}

export namespace ContentApiRuntimeController {
  export async function fetchEndpointData(
    project: ProjectSchema,
    endpointId: ID,
  ): Promise<{ ok: true; value: string } | { ok: false; error: string }> {
    return requestEndpointValue(project, String(endpointId));
  }

  export async function fetchEndpointFieldData(
    project: ProjectSchema,
    endpointId: ID,
    fieldPath?: string,
  ): Promise<{ ok: true; value: string } | { ok: false; error: string }> {
    return requestEndpointValue(project, String(endpointId), fieldPath);
  }

  export async function resolveBindingsForProject(
    project: ProjectSchema,
  ): Promise<ProjectSchema> {
    if (!resolveProjectApiBaseUrl(project)) return project;

    const pages = project.pages ?? [];
    if (!pages.length) return project;

    const resolvedPages = await Promise.all(
      pages.map((page) => resolvePageContent(page, project)),
    );

    return { ...project, pages: resolvedPages };
  }

  /** Önizleme / export öncesi içerik + bileşen API verisini model seviyesinde çöz */
  export async function resolveLivePreviewProject(
    project: ProjectSchema,
    theme?: import("../../modules/theme/index").Theme | null,
  ): Promise<ProjectSchema> {
    let resolved = await resolveBindingsForProject(project);
    resolved = await ComponentDataRuntimeController.resolveBindingsForProject(resolved);
    resolved = await StyleBindRuntimeController.resolveStyleBindsForProject(resolved, theme);
    return resolved;
  }

  export async function applyDataBindings(
    doc: Document,
    project: ProjectSchema,
    options?: LiveDataBindingOptions,
  ): Promise<void> {
    const searchRoot = options?.scopeRoot ?? doc.body;
    if (!searchRoot) return;

    const nodes = searchRoot.querySelectorAll(`[${CONTENT_API_ENDPOINT_ATTR}]`);
    if (!nodes.length) return;

    const baseUrl = resolveProjectApiBaseUrl(project);
    if (!baseUrl) return;

    const client = ApiControllers.createClient({ baseUrl });

    await Promise.all(
      Array.from(nodes).map(async (node) => {
        if (!isElementNode(node)) return;

        const componentRoot = node.closest(`[${BLOCK_COMPONENT_ATTR}]`);
        if (componentRoot instanceof HTMLElement) {
          const componentId = componentRoot.getAttribute(BLOCK_COMPONENT_ATTR)?.trim();
          if (
            componentId &&
            findComponentDataSourceEndpointId(project, componentId)
          ) {
            return;
          }
        }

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

        const fieldPath = node.getAttribute(CONTENT_API_FIELD_ATTR)?.trim();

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

          if (!response.success) {
            node.classList.add(CONTENT_API_PLACEHOLDER_CLASS);
            node.textContent =
              response.error?.message ?? `[API hata: ${endpoint.name}]`;
            return;
          }

          if (!fieldPath) {
            applyContainerPayloadToDom(node, response.data, options);
            return;
          }

          node.classList.remove(CONTENT_API_PLACEHOLDER_CLASS);
          const value = readApiFieldValue(response.data, fieldPath);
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
