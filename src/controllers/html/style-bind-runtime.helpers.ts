/**
 * @fileoverview Stil alanı bind çözümleme (tema + API)
 * @module html/style-bind-runtime
 */
import type { Theme } from "../../modules/theme/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { ThemeControllers } from "../theme/theme.controllers";
import { readApiFieldValue } from "../api/api-field.helpers";
import {
  CONTENT_API_ENDPOINT_ATTR,
  ContentApiRuntimeController,
} from "../api/content-api-runtime.controllers";
import {
  applyStyleProperty,
  readStyleProperty,
} from "./inline-style.helpers";
import {
  readBaseStyle,
  resolveEffectiveStyle,
  writeStyleLayer,
  type StyleEditPreset,
} from "./responsive-style.helpers";
import { readStyleFieldBinds, type StyleFieldBinds } from "../ui/style-controls/style-bind.helpers";

export interface StyleBindResolveContext {
  readonly project?: ProjectSchema;
  readonly theme?: Theme | null;
  readonly viewport?: CanvasViewportPreset;
  /** Önceden çözülmüş API alanları: `${endpointId}:${fieldPath}` → değer */
  readonly apiCache?: ReadonlyMap<string, string>;
}

function normalizeThemeKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.startsWith("--")) return trimmed;
  if (trimmed.startsWith("color-") || trimmed.startsWith("color.")) {
    return `--color-${trimmed.replace(/^color[.-]/, "")}`;
  }
  if (trimmed.includes(".")) {
    const [cat, ...rest] = trimmed.split(".");
    const token = rest.join(".");
    const prefix =
      cat === "colors"
        ? "--color-"
        : cat === "spacing"
          ? "--space-"
          : cat === "radius"
            ? "--radius-"
            : cat === "typography" || cat === "font"
              ? "--font-"
              : cat === "shadows"
                ? "--shadow-"
                : `--${cat}-`;
    return `${prefix}${token.replace(/\./g, "-")}`;
  }
  return `--color-${trimmed}`;
}

export function resolveThemeBindValue(
  bindKey: string,
  theme: Theme | null | undefined,
): string | undefined {
  if (!theme) return undefined;
  const raw = bindKey.replace(/^theme[.:]/i, "").trim();
  if (!raw) return undefined;

  const cssVar = normalizeThemeKey(raw);
  const variables = ThemeControllers.toVariables(theme);
  const resolved = variables[cssVar];
  if (resolved?.trim()) return resolved.trim();
  return `var(${cssVar})`;
}

function parseApiBindKey(bindKey: string): { endpointId?: string; fieldPath: string } {
  const trimmed = bindKey.trim();
  const withoutPrefix = trimmed.replace(/^api[.:]/i, "");
  const parts = withoutPrefix.split(".").filter(Boolean);
  if (parts.length >= 2 && /^[\w-]+$/.test(parts[0]!)) {
    const maybeEndpoint = parts[0]!;
    if (maybeEndpoint.length > 2 && !/^\d+$/.test(maybeEndpoint)) {
      return { endpointId: maybeEndpoint, fieldPath: parts.slice(1).join(".") };
    }
  }
  return { fieldPath: withoutPrefix };
}

function readEndpointIdFromElement(element: HTMLElementTypes): string | undefined {
  const attrs = (element.attributes ?? {}) as Record<string, unknown>;
  const raw = attrs[CONTENT_API_ENDPOINT_ATTR];
  return typeof raw === "string" && raw.trim() ? raw.trim() : undefined;
}

function findNearestEndpointId(
  element: HTMLElementTypes,
  ancestors: readonly HTMLElementTypes[],
): string | undefined {
  const self = readEndpointIdFromElement(element);
  if (self) return self;
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const id = readEndpointIdFromElement(ancestors[i]!);
    if (id) return id;
  }
  return undefined;
}

export async function resolveApiBindValue(
  bindKey: string,
  project: ProjectSchema,
  endpointId: string | undefined,
  cache?: Map<string, string>,
): Promise<string | undefined> {
  const parsed = parseApiBindKey(bindKey);
  const ep = parsed.endpointId ?? endpointId;
  if (!ep) return undefined;

  const cacheKey = `${ep}:${parsed.fieldPath}`;
  if (cache?.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  const result = await ContentApiRuntimeController.fetchEndpointFieldData(
    project,
    ep as import("../../modules/common/index").ID,
    parsed.fieldPath || undefined,
  );
  if (!result.ok) return undefined;
  const value = result.value.trim();
  if (cache) cache.set(cacheKey, value);
  return value || undefined;
}

export function resolveStyleBindValueSync(
  bindKey: string,
  ctx: StyleBindResolveContext,
): string | undefined {
  const key = bindKey.trim();
  if (!key) return undefined;

  if (/^theme[.:]/i.test(key)) {
    return resolveThemeBindValue(key, ctx.theme);
  }

  if (ctx.apiCache) {
    for (const [cacheKey, value] of ctx.apiCache) {
      if (cacheKey.endsWith(`:${key}`) || cacheKey === key) {
        return value;
      }
    }
  }

  return undefined;
}

export function mergeStyleBindsIntoCss(
  baseStyle: string,
  binds: StyleFieldBinds,
  ctx: StyleBindResolveContext,
): string {
  let style = baseStyle;
  for (const [cssProp, bindKey] of Object.entries(binds)) {
    if (!bindKey?.trim()) continue;
    const resolved = resolveStyleBindValueSync(bindKey, ctx);
    if (resolved !== undefined) {
      style = applyStyleProperty(style, cssProp, resolved);
    }
  }
  return style;
}

export function mergeStyleBindsOnElement(
  element: HTMLElementTypes,
  viewport: CanvasViewportPreset,
  ctx: StyleBindResolveContext,
): string {
  const binds = readStyleFieldBinds(element);
  if (!Object.keys(binds).length) {
    return resolveEffectiveStyle(element, viewport);
  }
  const effective = resolveEffectiveStyle(element, viewport);
  return mergeStyleBindsIntoCss(effective, binds, ctx);
}

async function resolveBindsOnNode(
  node: HTMLElementTypes,
  project: ProjectSchema,
  theme: Theme | null | undefined,
  ancestors: HTMLElementTypes[],
  cache: Map<string, string>,
): Promise<HTMLElementTypes> {
  const binds = readStyleFieldBinds(node);
  let next = node;

  if (Object.keys(binds).length) {
    const endpointId = findNearestEndpointId(node, ancestors);
    const layer: StyleEditPreset = "base";
    let layerStyle = readBaseStyle(node);

    for (const [cssProp, bindKey] of Object.entries(binds)) {
      let value = resolveStyleBindValueSync(bindKey, { theme, project, apiCache: cache });
      if (value === undefined && project) {
        value = await resolveApiBindValue(bindKey, project, endpointId, cache);
      }
      if (value !== undefined) {
        layerStyle = applyStyleProperty(layerStyle, cssProp, value);
      }
    }

    next = writeStyleLayer(next, layer, layerStyle);
  }

  if (node.children?.length) {
    const children = await Promise.all(
      node.children.map((child) =>
        resolveBindsOnNode(child, project, theme, [...ancestors, next], cache),
      ),
    );
    next = { ...next, children };
  }

  return next;
}

export namespace StyleBindRuntimeController {
  export async function resolveStyleBindsForProject(
    project: ProjectSchema,
    theme?: Theme | null,
  ): Promise<ProjectSchema> {
    const pages = project.pages ?? [];
    if (!pages.length) return project;

    const cache = new Map<string, string>();
    const resolvedPages = await Promise.all(
      pages.map(async (page) => {
        if (!page.content?.length) return page;
        return {
          ...page,
          content: await Promise.all(
            page.content.map((node) =>
              resolveBindsOnNode(node, project, theme ?? null, [], cache),
            ),
          ),
        };
      }),
    );

    return { ...project, pages: resolvedPages };
  }
}
