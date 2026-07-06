/**
 * @fileoverview Çok sayfalı statik site ZIP export
 * @module editor/static-site-export
 */
import { zipSync, strToU8 } from "fflate";
import type { ID } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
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
    [themeCss, runtimeCss].filter(Boolean).join("\n\n"),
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

export function exportStaticSiteZip(
  project: ProjectSchema,
  options: StaticSiteExportOptions = {},
): Blob {
  const pages = (project.pages ?? []).filter((page) =>
    options.publishedOnly ? page.published === true : true,
  );

  const usedAssets = collectUsedAssets(project);
  const assetBundle = prepareAssetExport(usedAssets);
  const files: Record<string, Uint8Array> = { ...assetBundle.zipEntries };
  const themeCss = options.themeCss ?? "";
  const manifest: AssetExportManifestEntry[] = [...assetBundle.manifest];

  for (const page of pages) {
    const htmlPath = routeToFilePath(String(page.route ?? page.name));
    const urlMap = buildUrlMapForPrefix(
      usedAssets,
      assetBundle.fileByAssetId,
      assetRelativePrefix(htmlPath),
    );
    const html = buildPageHtml(project, page, themeCss, urlMap);
    if (!html) continue;
    files[htmlPath] = strToU8(html);
  }

  if (!Object.keys(files).some((path) => path.endsWith(".html")) && project.pages?.length) {
    const fallback = project.pages[0]!;
    const htmlPath = "index.html";
    const urlMap = buildUrlMapForPrefix(
      usedAssets,
      assetBundle.fileByAssetId,
      assetRelativePrefix(htmlPath),
    );
    const html = buildPageHtml(project, fallback, themeCss, urlMap);
    if (html) {
      files[htmlPath] = strToU8(html);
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
      },
      null,
      2,
    ),
  );

  const zipped = zipSync(files, { level: 6 });
  return new Blob([zipped], { type: "application/zip" });
}

export function downloadStaticSiteZip(
  project: ProjectSchema,
  options: StaticSiteExportOptions = {},
): void {
  const blob = exportStaticSiteZip(project, options);
  const safeName = sanitizeFileName(project.metadata.name);
  const suffix = options.resolveContentApi ? "-live" : "";
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName}-site${suffix}.zip`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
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
