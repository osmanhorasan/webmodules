/**
 * @fileoverview Konteyner API veri bağlama (component + sayfa elementleri)
 * @module api/container-runtime
 */
import type { HTMLElementTypes } from "../../modules/html/index";
import {
  BIND_FIELD_ATTR,
  BIND_MODE_ATTR,
  BIND_TARGET_ATTR,
  LIST_CLONE_ATTR,
  LIST_TEMPLATE_ATTR,
  looksLikeSerializedApiDump,
  applyBindingToElement,
  applyComponentBindingsToTree,
} from "../component/component-bind.helpers";
import { readApiFieldValue } from "./api-field.helpers";

export interface ContainerDomBindingOptions {
  /** Editör canvas: liste klonlamaz, yalnızca şablon satırında önizleme */
  readonly editorPreview?: boolean;
  /** API bağlama aramasını bu köke sınırla (örn. önizleme paneli) */
  readonly scopeRoot?: HTMLElement;
}

export type LiveDataBindingOptions = ContainerDomBindingOptions;

function clearDirectTextNodes(element: HTMLElement): void {
  for (const child of [...element.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) {
      child.remove();
    }
  }
}

function hasWmRowClass(classAttr: unknown): boolean {
  return typeof classAttr === "string" && classAttr.split(/\s+/).includes("wm-row");
}

export function isListTemplateElement(element: HTMLElement): boolean {
  return element.hasAttribute(LIST_TEMPLATE_ATTR) || element.classList.contains("wm-row");
}

export function isListTemplateNode(node: HTMLElementTypes): boolean {
  const attrs = node.attributes as Record<string, unknown> | undefined;
  return attrs?.[LIST_TEMPLATE_ATTR] !== undefined || hasWmRowClass(node.attributes?.class);
}

function isElementNode(node: Node): node is HTMLElement {
  return node.nodeType === Node.ELEMENT_NODE;
}

export function applyBindingToDomNode(node: HTMLElement, data: unknown): void {
  const mode = node.getAttribute(BIND_MODE_ATTR);
  const fieldPath = node.getAttribute(BIND_FIELD_ATTR)?.trim();
  if (mode !== "api" || !fieldPath) return;

  const target = node.getAttribute(BIND_TARGET_ATTR) ?? "content";
  const value = readApiFieldValue(data, fieldPath);

  if (target === "src" || target === "href") {
    node.setAttribute(target, value);
    return;
  }

  if (node.tagName === "INPUT" || node.tagName === "TEXTAREA") {
    (node as HTMLInputElement).value = value;
    return;
  }

  if (node.children.length > 0) return;

  node.textContent = value;
}

export function applyBindingsToSubtree(root: HTMLElement, data: unknown): void {
  if (root.matches(`[${BIND_MODE_ATTR}="api"][${BIND_FIELD_ATTR}]`)) {
    applyBindingToDomNode(root, data);
  }

  root.querySelectorAll(`[${BIND_MODE_ATTR}="api"][${BIND_FIELD_ATTR}]`).forEach((node) => {
    if (isElementNode(node)) applyBindingToDomNode(node, data);
  });
}

export function findListTemplate(root: HTMLElement): HTMLElement | null {
  if (isListTemplateElement(root)) return root;

  const explicit = root.querySelector<HTMLElement>(`[${LIST_TEMPLATE_ATTR}]`);
  if (explicit) return explicit;

  const row = root.querySelector<HTMLElement>(".wm-row");
  return row;
}

export function findListTemplateIndex(rootNode: HTMLElementTypes): number | null {
  if (isListTemplateNode(rootNode)) return null;

  const children = rootNode.children ?? [];
  const explicitIndex = children.findIndex((child) => {
    const attrs = child.attributes as Record<string, unknown> | undefined;
    return attrs?.[LIST_TEMPLATE_ATTR] !== undefined;
  });
  if (explicitIndex >= 0) return explicitIndex;

  const rowIndex = children.findIndex((child) => {
    const cls = child.attributes?.class;
    return typeof cls === "string" && cls.split(/\s+/).includes("wm-row");
  });
  return rowIndex >= 0 ? rowIndex : children.length === 1 ? 0 : null;
}

function cloneRootForEachItem(root: HTMLElement, items: readonly unknown[]): void {
  if (!items.length) return;

  const parent = root.parentElement;
  if (!parent) {
    applySingleBindingsToRoot(root, items[0]);
    return;
  }

  const anchor = root.nextSibling;
  const prototype = root;
  prototype.remove();

  for (const item of items) {
    const clone = prototype.cloneNode(true) as HTMLElement;
    clone.hidden = false;
    clone.removeAttribute(LIST_TEMPLATE_ATTR);
    clone.removeAttribute(LIST_CLONE_ATTR);
    applyBindingsToSubtree(clone, item);
    parent.insertBefore(clone, anchor);
  }
}

export function applyListBindingsToRoot(root: HTMLElement, items: readonly unknown[]): void {
  const template = findListTemplate(root);
  if (!template?.parentElement) {
    cloneRootForEachItem(root, items);
    return;
  }

  const container = template.parentElement;
  container.querySelectorAll(`[${LIST_CLONE_ATTR}="true"]`).forEach((node) => node.remove());

  if (!items.length) {
    template.hidden = false;
    return;
  }

  template.hidden = true;

  for (const item of items) {
    const clone = template.cloneNode(true) as HTMLElement;
    clone.hidden = false;
    clone.setAttribute(LIST_CLONE_ATTR, "true");
    clone.removeAttribute(LIST_TEMPLATE_ATTR);
    applyBindingsToSubtree(clone, item);
    container.appendChild(clone);
  }
}

function applyListPreviewToRoot(root: HTMLElement, items: readonly unknown[]): void {
  root.querySelectorAll(`[${LIST_CLONE_ATTR}="true"]`).forEach((node) => node.remove());

  const template = findListTemplate(root);
  if (template) {
    template.hidden = false;
    if (items.length) {
      applyBindingsToSubtree(template, items[0]);
    }
    return;
  }

  if (items.length) {
    applySingleBindingsToRoot(root, items[0]);
  }
}

function applyListBindingsWhenRootIsTemplate(
  root: HTMLElement,
  items: readonly unknown[],
  options?: ContainerDomBindingOptions,
): boolean {
  if (!isListTemplateElement(root)) return false;

  root.querySelectorAll(`[${LIST_CLONE_ATTR}="true"]`).forEach((node) => node.remove());

  if (options?.editorPreview) {
    if (items.length) applyBindingsToSubtree(root, items[0]);
    return true;
  }

  const parent = root.parentElement;
  if (!parent) {
    if (items.length) applyBindingsToSubtree(root, items[0]);
    return true;
  }

  const anchor = root.nextSibling;
  root.remove();

  for (const item of items) {
    const clone = root.cloneNode(true) as HTMLElement;
    clone.hidden = false;
    clone.removeAttribute(LIST_TEMPLATE_ATTR);
    clone.removeAttribute(LIST_CLONE_ATTR);
    applyBindingsToSubtree(clone, item);
    parent.insertBefore(clone, anchor);
  }

  return true;
}

export function applySingleBindingsToRoot(root: HTMLElement, data: unknown): void {
  root.querySelectorAll(`[${LIST_CLONE_ATTR}="true"]`).forEach((node) => node.remove());
  const template = findListTemplate(root);
  if (template) template.hidden = false;

  applyBindingsToSubtree(root, data);
}

export function clearUnboundApiDumpContent(root: HTMLElement): void {
  const nodes = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const node of nodes) {
    if (!isElementNode(node)) continue;
    if (node.getAttribute(BIND_MODE_ATTR) === "api") continue;
    if (!looksLikeSerializedApiDump(node.textContent)) continue;

    if (node.children.length === 0) {
      node.textContent = "";
      continue;
    }

    clearDirectTextNodes(node);
  }
}

export async function resolveContainerElementTree(
  rootNode: HTMLElementTypes,
  data: unknown,
): Promise<HTMLElementTypes | HTMLElementTypes[]> {
  if (Array.isArray(data)) {
    if (isListTemplateNode(rootNode)) {
      const clones = await Promise.all(
        data.map((item) =>
          applyComponentBindingsToTree([rootNode], item).then((nodes) => nodes[0]!),
        ),
      );
      return clones;
    }

    const templateChild = findListTemplateIndex(rootNode);
    if (templateChild === null) return rootNode;

    const template = rootNode.children?.[templateChild];
    if (!template) return rootNode;

    const clones = await Promise.all(
      data.map((item) =>
        applyComponentBindingsToTree([template], item).then((nodes) => nodes[0]!),
      ),
    );

    const nextChildren = [...(rootNode.children ?? [])];
    nextChildren.splice(templateChild, 1, ...clones);
    return { ...rootNode, children: nextChildren };
  }

  const children = rootNode.children?.length
    ? await applyComponentBindingsToTree(rootNode.children, data)
    : rootNode.children;

  return children ? { ...rootNode, children } : rootNode;
}

export function applyContainerPayloadToDom(
  root: HTMLElement,
  data: unknown,
  options?: ContainerDomBindingOptions,
): void {
  clearUnboundApiDumpContent(root);
  root.classList.remove("wm-api-data-placeholder");

  if (root.tagName === "INPUT" || root.tagName === "TEXTAREA") {
    (root as HTMLInputElement).value = "";
  } else {
    clearDirectTextNodes(root);
  }

  if (Array.isArray(data)) {
    if (applyListBindingsWhenRootIsTemplate(root, data, options)) {
      return;
    }

    if (options?.editorPreview) {
      applyListPreviewToRoot(root, data);
      return;
    }
    applyListBindingsToRoot(root, data);
    return;
  }

  applySingleBindingsToRoot(root, data);
}
