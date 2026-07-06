/**
 * @fileoverview Çok sayfalı statik site ZIP export
 * @module editor/static-site-export
 */
import { zipSync, strToU8 } from "fflate";
import type { ID } from "../../modules/common/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import { buildCanvasContentForPage } from "../layout/layout-compose.helpers";
import { RenderControllers } from "../render/render.controllers";
import { StylesheetRuntimeController } from "../stylesheet/stylesheet-runtime.controllers";
import { ScriptRuntimeController } from "../script/script-runtime.controllers";

export interface StaticSiteExportOptions {
  readonly publishedOnly?: boolean;
  readonly themeCss?: string;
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
  const combinedCss = [themeCss, runtimeCss].filter(Boolean).join("\n\n");

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${page.title}</title>
<style>${combinedCss}</style>
${runtimeScripts}
</head>
<body>
${parts.join("\n")}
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

  const files: Record<string, Uint8Array> = {};
  const themeCss = options.themeCss ?? "";

  for (const page of pages) {
    const html = buildPageHtml(project, page, themeCss);
    if (!html) continue;
    const path = routeToFilePath(String(page.route ?? page.name));
    files[path] = strToU8(html);
  }

  if (!Object.keys(files).length && project.pages?.length) {
    const fallback = project.pages[0]!;
    const html = buildPageHtml(project, fallback, themeCss);
    if (html) {
      files["index.html"] = strToU8(html);
    }
  }

  files["project.json"] = strToU8(
    JSON.stringify(
      {
        metadata: project.metadata,
        exportedAt: new Date().toISOString(),
        pageIds: pages.map((page) => page.id),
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
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName}-site.zip`;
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
