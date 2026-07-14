/**
 * @fileoverview Proje ve sayfa script'lerini canvas/önizlemeye enjekte eder
 * @module script/runtime
 */
import type { ID } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import {
  collectDisabledExtensionIds,
  isOwnedByDisabledExtension,
} from "../extension/extension-content-visibility.helpers";

export const RUNTIME_SCRIPTS_ID = "wm-runtime-scripts" as const;

export interface RuntimeScriptContext {
  readonly pageId?: ID;
  readonly componentId?: ID;
  readonly pageContent?: readonly HTMLElementTypes[];
}

export interface RuntimeScriptSpec {
  readonly key: string;
  readonly src?: string;
  readonly inline?: string;
  readonly type?: string;
}

function decodeDataUrlScript(url: string): { src?: string; inline?: string } {
  if (!url.startsWith("data:")) {
    return { src: url };
  }

  const commaIndex = url.indexOf(",");
  if (commaIndex === -1) return { src: url };

  const meta = url.slice(5, commaIndex).toLowerCase();
  const payload = url.slice(commaIndex + 1);

  if (meta.includes("base64")) {
    try {
      return { inline: atob(payload) };
    } catch {
      return { src: url };
    }
  }

  try {
    return { inline: decodeURIComponent(payload) };
  } catch {
    return { inline: payload };
  }
}

function resolveAssetScript(asset: Asset): Omit<RuntimeScriptSpec, "key"> {
  const source = asset.url ?? asset.path;
  if (!source || typeof source !== "string") {
    return { type: asset.mimeType || "text/javascript" };
  }

  const decoded = decodeDataUrlScript(source);
  return {
    ...decoded,
    type: asset.mimeType || "text/javascript",
  };
}

function collectGlobalAssetScripts(
  project: ProjectSchema,
  assets: readonly Asset[] | undefined,
): RuntimeScriptSpec[] {
  const ids = project.config?.globalScriptAssetIds ?? [];
  if (!ids.length || !assets?.length) return [];

  const specs: RuntimeScriptSpec[] = [];
  const disabled = collectDisabledExtensionIds(project);
  for (const id of ids) {
    const asset = assets.find((entry) => entry.id === id && entry.type === "script");
    if (!asset) continue;
    if (isOwnedByDisabledExtension(asset, disabled)) continue;
    specs.push({
      key: `asset:${asset.id}`,
      ...resolveAssetScript(asset),
    });
  }
  return specs;
}

function walkScriptElements(
  nodes: readonly HTMLElementTypes[] | undefined,
  assets: readonly Asset[] | undefined,
  specs: RuntimeScriptSpec[],
  seen: Set<string>,
): void {
  if (!nodes?.length) return;

  for (const node of nodes) {
    if (String(node.tag).toLowerCase() === "script") {
      const attrs = (node.attributes ?? {}) as Record<string, unknown>;
      const assetId = attrs["data-asset-id"];
      let spec: RuntimeScriptSpec | null = null;

      if (typeof assetId === "string" && assets?.length) {
        const asset = assets.find((entry) => entry.id === assetId);
        if (asset) {
          spec = {
            key: `asset:${asset.id}`,
            ...resolveAssetScript(asset),
          };
        }
      }

      if (!spec) {
        const src = attrs.src;
        if (typeof src === "string" && src.trim()) {
          const decoded = decodeDataUrlScript(src.trim());
          spec = {
            key: `src:${src}`,
            ...decoded,
            type: typeof attrs.type === "string" ? attrs.type : "text/javascript",
          };
        } else if (node.content?.trim()) {
          spec = {
            key: `inline:${node.content}`,
            inline: node.content,
            type: typeof attrs.type === "string" ? attrs.type : "text/javascript",
          };
        }
      }

      if (spec && !seen.has(spec.key)) {
        seen.add(spec.key);
        specs.push(spec);
      }
    }

    if (node.children?.length) {
      walkScriptElements(node.children as readonly HTMLElementTypes[], assets, specs, seen);
    }
  }
}

function collectPageScriptElements(
  project: ProjectSchema,
  pageContent: readonly HTMLElementTypes[] | undefined,
): RuntimeScriptSpec[] {
  const specs: RuntimeScriptSpec[] = [];
  const seen = new Set<string>();
  walkScriptElements(pageContent, project.assets, specs, seen);
  return specs;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function escapeInlineScript(value: string): string {
  return value.replace(/<\/script/gi, "<\\/script");
}

export namespace ScriptRuntimeController {
  export function collectRuntimeScripts(
    project: ProjectSchema,
    context: RuntimeScriptContext = {},
  ): readonly RuntimeScriptSpec[] {
    const specs: RuntimeScriptSpec[] = [];
    const seen = new Set<string>();

    for (const spec of collectGlobalAssetScripts(project, project.assets)) {
      if (seen.has(spec.key)) continue;
      seen.add(spec.key);
      specs.push(spec);
    }

    for (const spec of collectPageScriptElements(project, context.pageContent)) {
      if (seen.has(spec.key)) continue;
      seen.add(spec.key);
      specs.push(spec);
    }

    return specs;
  }

  export function buildPreviewScriptMarkup(
    project: ProjectSchema,
    context: RuntimeScriptContext = {},
  ): string {
    return collectRuntimeScripts(project, context)
      .map((spec) => {
        const typeAttr = spec.type ? ` type="${escapeHtmlAttr(spec.type)}"` : "";
        if (spec.src) {
          return `<script src="${escapeHtmlAttr(spec.src)}"${typeAttr}></script>`;
        }
        if (spec.inline) {
          return `<script${typeAttr}>${escapeInlineScript(spec.inline)}</script>`;
        }
        return "";
      })
      .filter(Boolean)
      .join("");
  }

  export function injectRuntimeScripts(
    doc: Document,
    specs: readonly RuntimeScriptSpec[],
  ): void {
    let container = doc.getElementById(RUNTIME_SCRIPTS_ID);

    if (!specs.length) {
      container?.remove();
      return;
    }

    if (!container) {
      container = doc.createElement("div");
      container.id = RUNTIME_SCRIPTS_ID;
      container.hidden = true;
      doc.head.appendChild(container);
    }

    container.replaceChildren();

    for (const spec of specs) {
      const script = doc.createElement("script");
      if (spec.type) script.type = spec.type;
      if (spec.src) {
        script.src = spec.src;
      } else if (spec.inline) {
        script.textContent = spec.inline;
      } else {
        continue;
      }
      script.setAttribute("data-wm-runtime-script", spec.key);
      container.appendChild(script);
    }
  }

  export function applyRuntimeScripts(
    doc: Document,
    project: ProjectSchema,
    context: RuntimeScriptContext = {},
  ): void {
    const specs = collectRuntimeScripts(project, context);
    injectRuntimeScripts(doc, specs);
  }
}
