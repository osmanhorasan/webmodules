/**
 * @fileoverview Çok sayfalı statik site ZIP export
 * @module editor/static-site-export
 */
import { zipSync, strToU8 } from "fflate";
import type { ID } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { CONTENT_API_ENDPOINT_ATTR } from "../api/content-api-runtime.controllers";
import { COMPONENT_API_ENDPOINT_ATTR } from "../component/component-bind.helpers";
import { buildCanvasContentForPage } from "../layout/layout-compose.helpers";
import { RenderControllers } from "../render/render.controllers";
import { StylesheetRuntimeController } from "../stylesheet/stylesheet-runtime.controllers";
import { ScriptRuntimeController } from "../script/script-runtime.controllers";
import {
  assetRelativePrefix,
  buildUrlMapForPrefix,
  collectUsedAssets,
  prepareAssetExport,
  rewriteUrlsInText,
  type AssetExportManifestEntry,
} from "./asset-export.helpers";
import { buildResponsiveExportCss } from "./responsive-export.helpers";

export interface StaticSiteExportOptions {
  readonly publishedOnly?: boolean;
  readonly themeCss?: string;
  readonly resolveContentApi?: boolean;
}

function sanitizeFileName(value: string): string {
  return value.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "page";
}

function routeToFilePath(route: string): string {
  const trimmed = route.trim() || "/";
  if (trimmed === "/") return "index.html";
  const withoutLeading = trimmed.replace(/^\/+/, "").replace(/\/+$/, "");
  return `${withoutLeading}/index.html`;
}

function buildPageHtml(
  project: ProjectSchema,
  page: Page,
  themeCss: string,
  urlMap: Map<string, string>,
  responsiveCss: string,
): string | null {
  const canvasContent = buildCanvasContentForPage(page, project);
  const parts: string[] = [];
  for (const element of canvasContent) {
    const renderResult = RenderControllers.renderElement(element);
    if (renderResult.status !== "completed") return null;
    parts.push(renderResult.output);
  }

  const runtimeCss = StylesheetRuntimeController.collectRuntimeCss(project, {
    pageId: page.id,
    pageContent: canvasContent,
  });
  const runtimeScripts = ScriptRuntimeController.buildPreviewScriptMarkup(project, {
    pageId: page.id,
    pageContent: canvasContent,
  });
  const combinedCss = rewriteUrlsInText(
    [themeCss, runtimeCss, responsiveCss].filter(Boolean).join("\n\n"),
    urlMap,
  );
  const bodyHtml = rewriteUrlsInText(parts.join("\n"), urlMap);
  const headScripts = rewriteUrlsInText(runtimeScripts, urlMap);

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${page.title}</title>
<style>${combinedCss}</style>
${headScripts}
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export interface StaticSiteExportResult {
  readonly blob: Blob;
  readonly pageCount: number;
  readonly skippedPageCount: number;
  readonly assetCount: number;
}

export function exportStaticSiteZip(
  project: ProjectSchema,
  options: StaticSiteExportOptions = {},
): Blob {
  return buildStaticSiteZip(project, options).blob;
}

export function buildStaticSiteZip(
  project: ProjectSchema,
  options: StaticSiteExportOptions = {},
): StaticSiteExportResult {
  const pages = (project.pages ?? []).filter((page) =>
    options.publishedOnly ? page.published === true : true,
  );

  const usedAssets = collectUsedAssets(project);
  const assetBundle = prepareAssetExport(usedAssets);
  const files: Record<string, Uint8Array> = { ...assetBundle.zipEntries };
  const themeCss = options.themeCss ?? "";
  const responsiveCss = buildResponsiveExportCss(project);
  const manifest: AssetExportManifestEntry[] = [...assetBundle.manifest];
  let skippedPageCount = 0;
  let exportedPageCount = 0;

  for (const page of pages) {
    const htmlPath = routeToFilePath(String(page.route ?? page.name));
    const urlMap = buildUrlMapForPrefix(
      usedAssets,
      assetBundle.fileByAssetId,
      assetRelativePrefix(htmlPath),
    );
    const html = buildPageHtml(project, page, themeCss, urlMap, responsiveCss);
    if (!html) {
      skippedPageCount += 1;
      continue;
    }
    files[htmlPath] = strToU8(html);
    exportedPageCount += 1;
  }

  if (!Object.keys(files).some((path) => path.endsWith(".html")) && project.pages?.length) {
    const fallback = project.pages[0]!;
    const htmlPath = "index.html";
    const urlMap = buildUrlMapForPrefix(
      usedAssets,
      assetBundle.fileByAssetId,
      assetRelativePrefix(htmlPath),
    );
    const html = buildPageHtml(project, fallback, themeCss, urlMap, responsiveCss);
    if (html) {
      files[htmlPath] = strToU8(html);
      exportedPageCount += 1;
    } else {
      skippedPageCount += 1;
    }
  }

  files["project.json"] = strToU8(
    JSON.stringify(
      {
        metadata: project.metadata,
        exportedAt: new Date().toISOString(),
        pageIds: pages.map((page) => page.id),
        assets: manifest,
        contentApiResolved: options.resolveContentApi === true,
        responsiveRuleCount: responsiveCss ? responsiveCss.split("@media").length - 1 : 0,
        skippedPageCount,
      },
      null,
      2,
    ),
  );

  const zipped = zipSync(files, { level: 6 });
  return {
    blob: new Blob([zipped], { type: "application/zip" }),
    pageCount: exportedPageCount,
    skippedPageCount,
    assetCount: usedAssets.length,
  };
}

export function downloadStaticSiteZip(
  project: ProjectSchema,
  options: StaticSiteExportOptions = {},
): StaticSiteExportResult {
  const result = buildStaticSiteZip(project, options);
  const safeName = sanitizeFileName(project.metadata.name);
  const suffix = options.resolveContentApi ? "-live" : "";
  const url = URL.createObjectURL(result.blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName}-site${suffix}.zip`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return result;
}

export function listExportablePageIds(
  project: ProjectSchema,
  publishedOnly = false,
): readonly ID[] {
  return (project.pages ?? [])
    .filter((page) => (publishedOnly ? page.published === true : true))
    .map((page) => page.id);
}

export function listExportableAssets(project: ProjectSchema): readonly Asset[] {
  return collectUsedAssets(project);
}

function collectEndpointIdsFromNodes(
  nodes: readonly HTMLElementTypes[] | undefined,
  endpointIds: Set<string>,
): void {
  if (!nodes?.length) return;

  for (const node of nodes) {
    const attrs = (node.attributes ?? {}) as Record<string, unknown>;

    const pageEndpoint = attrs[CONTENT_API_ENDPOINT_ATTR];
    if (typeof pageEndpoint === "string" && pageEndpoint.trim()) {
      endpointIds.add(pageEndpoint.trim());
    }

    const componentEndpoint = attrs[COMPONENT_API_ENDPOINT_ATTR];
    if (typeof componentEndpoint === "string" && componentEndpoint.trim()) {
      endpointIds.add(componentEndpoint.trim());
    }

    if (node.children?.length) {
      collectEndpointIdsFromNodes(node.children, endpointIds);
    }
  }
}

/** Export edilen projede kullanılan benzersiz API endpoint id sayısı */
export function countEmbeddedApiEndpoints(project: ProjectSchema): number {
  const endpointIds = new Set<string>();

  for (const page of project.pages ?? []) {
    collectEndpointIdsFromNodes(buildCanvasContentForPage(page, project), endpointIds);
  }

  for (const component of project.components ?? []) {
    if (component.dataSource?.endpointId) {
      endpointIds.add(String(component.dataSource.endpointId));
    }
    collectEndpointIdsFromNodes([component.element], endpointIds);
  }

  return endpointIds.size;
}
