/**
 * @fileoverview Component seviyesinde içerik API veri bağlama
 * @module api/component-data-runtime
 */
import type { ID } from "../../modules/common/index";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Page } from "../../modules/page/index";
import { ApiControllers } from "./api.controllers";
import { resolveProjectApiBaseUrl } from "./resolve-project-api.helpers";
import {
  COMPONENT_API_ENDPOINT_ATTR,
  stripLegacyElementApiBindings,
  getComponentIdFromRoot,
  isComponentInstanceRoot,
} from "../component/component-bind.helpers";
import { BLOCK_COMPONENT_ATTR } from "../../modules/block/index";
import {
  CONTENT_API_ENDPOINT_ATTR,
  CONTENT_API_FIELD_ATTR,
} from "./content-api-runtime.controllers";
import {
  applyContainerPayloadToDom,
  resolveContainerElementTree,
  type LiveDataBindingOptions,
} from "./api-container-runtime.helpers";

function findEndpoint(api: ProjectAPI | undefined, endpointId: string): APIEndpoint | undefined {
  return api?.endpoints?.find((entry) => String(entry.id) === endpointId);
}

async function requestEndpointPayload(
  project: ProjectSchema,
  endpointId: ID,
): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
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

  return { ok: true, data: response.data };
}

function resolveEndpointIdForRoot(
  project: ProjectSchema,
  root: HTMLElement,
): ID | undefined {
  const componentId = root.getAttribute(BLOCK_COMPONENT_ATTR)?.trim();
  if (componentId) {
    const component = project.components?.find((entry) => String(entry.id) === componentId);
    if (component?.dataSource?.endpointId) {
      return component.dataSource.endpointId;
    }
  }

  const attrEndpoint = root.getAttribute(COMPONENT_API_ENDPOINT_ATTR)?.trim();
  return attrEndpoint ? (attrEndpoint as ID) : undefined;
}

async function applyComponentRootDomBindings(
  root: HTMLElement,
  project: ProjectSchema,
  options?: LiveDataBindingOptions,
): Promise<void> {
  const endpointId = resolveEndpointIdForRoot(project, root);
  if (!endpointId) return;

  const payload = await requestEndpointPayload(project, endpointId);
  if (!payload.ok) return;

  applyContainerPayloadToDom(root, payload.data, options);
}

function isElementNode(node: ChildNode): node is HTMLElement {
  return node.nodeType === Node.ELEMENT_NODE;
}

async function applyComponentEditRoots(
  container: HTMLElement,
  project: ProjectSchema,
  componentId: ID,
  options?: LiveDataBindingOptions,
): Promise<void> {
  const component = project.components?.find((entry) => entry.id === componentId);
  const endpointId = component?.dataSource?.endpointId;
  if (!endpointId) return;

  const roots = [...container.children].filter(isElementNode);
  if (!roots.length) return;

  const payload = await requestEndpointPayload(project, endpointId);
  if (!payload.ok) {
    if (options?.editorPreview) {
      for (const root of roots) {
        root.classList.add("wm-api-data-placeholder");
        root.setAttribute("title", payload.error);
      }
    }
    return;
  }

  for (const root of roots) {
    applyContainerPayloadToDom(root, payload.data, options);
  }
}

async function resolveComponentRootTree(
  rootNode: HTMLElementTypes,
  project: ProjectSchema,
): Promise<HTMLElementTypes | HTMLElementTypes[]> {
  const cleanedRoot = stripLegacyElementApiBindings(rootNode);
  const componentId = getComponentIdFromRoot(cleanedRoot);
  const component = componentId
    ? project.components?.find((entry) => entry.id === componentId)
    : undefined;
  const endpointId =
    component?.dataSource?.endpointId ??
    ((cleanedRoot.attributes as Record<string, unknown> | undefined)?.[
      COMPONENT_API_ENDPOINT_ATTR
    ] as ID | undefined);

  if (!endpointId) return cleanedRoot;

  const payload = await requestEndpointPayload(project, endpointId);
  if (!payload.ok) return cleanedRoot;

  const resolvedNode = await resolveContainerElementTree(cleanedRoot, payload.data);
  if (Array.isArray(resolvedNode)) {
    return resolvedNode.map(stripResolvedComponentApiAttrs);
  }
  return stripResolvedComponentApiAttrs(resolvedNode);
}

function stripResolvedComponentApiAttrs(node: HTMLElementTypes): HTMLElementTypes {
  const attrs = { ...(node.attributes ?? {}) } as Record<string, unknown>;
  delete attrs[CONTENT_API_ENDPOINT_ATTR];
  delete attrs[CONTENT_API_FIELD_ATTR];
  delete attrs[COMPONENT_API_ENDPOINT_ATTR];

  const children = node.children?.map((child) => stripResolvedComponentApiAttrs(child));

  return {
    ...node,
    attributes: Object.keys(attrs).length
      ? (attrs as HTMLElementTypes["attributes"])
      : undefined,
    ...(children ? { children } : {}),
  };
}

async function walkPageNodes(
  nodes: readonly HTMLElementTypes[],
  project: ProjectSchema,
): Promise<HTMLElementTypes[]> {
  const resolved: HTMLElementTypes[] = [];

  for (const node of nodes) {
    if (isComponentInstanceRoot(node)) {
      const resolvedRoot = await resolveComponentRootTree(node, project);
      if (Array.isArray(resolvedRoot)) {
        resolved.push(...resolvedRoot);
      } else {
        resolved.push(resolvedRoot);
      }
      continue;
    }

    if (node.children?.length) {
      resolved.push({
        ...node,
        children: await walkPageNodes(node.children, project),
      });
      continue;
    }

    resolved.push(node);
  }

  return resolved;
}

async function resolvePageComponentBindings(
  page: Page,
  project: ProjectSchema,
): Promise<Page> {
  if (!page.content?.length) return page;
  return {
    ...page,
    content: await walkPageNodes(page.content, project),
  };
}

export namespace ComponentDataRuntimeController {
  export async function fetchEndpointPayload(
    project: ProjectSchema,
    endpointId: ID,
  ): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
    return requestEndpointPayload(project, endpointId);
  }

  export async function applyComponentDataBindings(
    doc: Document,
    project: ProjectSchema,
    options?: LiveDataBindingOptions,
  ): Promise<void> {
    const searchRoot = options?.scopeRoot ?? doc.body;
    if (!searchRoot) return;

    const roots = searchRoot.querySelectorAll(`[${BLOCK_COMPONENT_ATTR}]`);
    if (!roots.length) return;

    if (!resolveProjectApiBaseUrl(project)) return;

    await Promise.all(
      Array.from(roots).map(async (root) => {
        if (!(root instanceof HTMLElement)) return;
        await applyComponentRootDomBindings(root, project, options);
      }),
    );
  }

  export async function applyComponentEditCanvasBindings(
    container: HTMLElement,
    project: ProjectSchema,
    componentId: ID,
    options?: LiveDataBindingOptions,
  ): Promise<void> {
    if (!resolveProjectApiBaseUrl(project)) return;
    await applyComponentEditRoots(container, project, componentId, options);
  }

  export async function resolveBindingsForProject(
    project: ProjectSchema,
  ): Promise<ProjectSchema> {
    if (!project.pages?.length) return project;

    const pages = await Promise.all(
      project.pages.map((page) => resolvePageComponentBindings(page, project)),
    );

    return { ...project, pages };
  }
}
