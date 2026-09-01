/**
 * @fileoverview Yeni sekme önizleme HTML ve dosya indirme
 * @module editor/preview-html
 */
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { Theme } from "../../modules/theme/index";
import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";
import { RenderControllers } from "../render/render.controllers";
import { StylesheetRuntimeController } from "../stylesheet/stylesheet-runtime.controllers";
import { ScriptRuntimeController } from "../script/script-runtime.controllers";

export function sanitizeDownloadFileStem(name: string | undefined): string {
  return (
    (name || "proje")
      .trim()
      .replace(/[^\w\-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "proje"
  );
}

export function triggerBrowserDownload(params: {
  content: string;
  filename: string;
  mimeType: string;
}): void {
  const blob = new Blob([params.content], { type: params.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = params.filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function openHtmlBlobInNewTab(html: string, revokeAfterMs = 60_000): void {
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), revokeAfterMs);
}

export function buildStandalonePreviewHtml(params: {
  pageTitle: string;
  bodyHtml: string;
  themeCss: string;
  runtimeCss: string;
  runtimeScripts: string;
}): string {
  const combinedCss = [params.themeCss, params.runtimeCss]
    .filter(Boolean)
    .join("\n\n");
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${params.pageTitle}</title><style>${combinedCss}</style>${params.runtimeScripts}</head><body>${params.bodyHtml}</body></html>`;
}

export type LivePreviewDocumentResult =
  | { ok: true; html: string }
  | { ok: false; reason: "missing-page" | "render-failed" };

export async function buildLivePreviewDocument(params: {
  project: ProjectSchema;
  pageId: ID;
  theme: Theme | undefined;
  themeCss: string;
}): Promise<LivePreviewDocumentResult> {
  const project = await ContentApiRuntimeController.resolveLivePreviewProject(
    params.project,
    params.theme,
  );
  const page = project.pages?.find((entry) => entry.id === params.pageId);
  if (!page) {
    return { ok: false, reason: "missing-page" };
  }

  const renderResult = RenderControllers.renderPage(page);
  if (renderResult.status !== "completed") {
    return { ok: false, reason: "render-failed" };
  }

  const runtimeCss = StylesheetRuntimeController.collectRuntimeCss(project, {
    pageId: params.pageId,
  });
  const runtimeScripts = ScriptRuntimeController.buildPreviewScriptMarkup(project, {
    pageId: params.pageId,
    pageContent: page.content ?? [],
  });

  return {
    ok: true,
    html: buildStandalonePreviewHtml({
      pageTitle: page.title,
      bodyHtml: renderResult.output,
      themeCss: params.themeCss,
      runtimeCss,
      runtimeScripts,
    }),
  };
}
