import { describe, expect, it } from "vitest";
import type { ID, Path } from "../../modules/common/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import {
  createProjectSettingsOverlayShell,
  listProjectPagesMeta,
  mountLocaleSettingsSection,
} from "./editor-overlay.helpers";
import {
  buildStandalonePreviewHtml,
  sanitizeDownloadFileStem,
} from "./editor-preview-html.helpers";
import {
  buildStylePanelCssCacheKey,
  resolveRuntimeCanvasPageContent,
} from "./editor-runtime-canvas.helpers";
import {
  DISABLED_VALIDATION_OK,
  validateEditorElement,
  validateEditorPage,
  validateEditorProject,
} from "./editor-validation.helpers";

describe("download + preview HTML", () => {
  it("sanitizes file stems", () => {
    expect(sanitizeDownloadFileStem("Benim Proje!")).toBe("Benim-Proje");
    expect(sanitizeDownloadFileStem("   ")).toBe("proje");
    expect(sanitizeDownloadFileStem(undefined)).toBe("proje");
  });

  it("builds a standalone preview document", () => {
    const html = buildStandalonePreviewHtml({
      pageTitle: "Ana",
      bodyHtml: "<h1>Merhaba</h1>",
      themeCss: "body{color:red}",
      runtimeCss: ".x{display:block}",
      runtimeScripts: "<script>window.wm=1</script>",
    });
    expect(html).toContain("<title>Ana</title>");
    expect(html).toContain("<h1>Merhaba</h1>");
    expect(html).toContain("body{color:red}");
    expect(html).toContain(".x{display:block}");
    expect(html).toContain("window.wm=1");
  });
});

describe("settings overlay shell", () => {
  it("mounts dialog and closes on destroy", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    let closed = 0;
    const shell = createProjectSettingsOverlayShell(root, {
      title: "Proje Ayarları",
      closeLabel: "Kapat",
      onClose: () => {
        closed += 1;
      },
    });
    expect(root.querySelector(".wm-settings-overlay")).toBeTruthy();
    expect(root.querySelector(".wm-settings-header strong")?.textContent).toBe(
      "Proje Ayarları",
    );
    expect(shell.body.className).toContain("wm-settings-body");
    mountLocaleSettingsSection({
      body: shell.body,
      current: "tr",
      onChange: () => undefined,
    });
    expect(shell.body.querySelector("#wm-locale-select")).toBeTruthy();
    shell.destroy();
    expect(root.querySelector(".wm-settings-overlay")).toBeNull();
    document.body.replaceChildren();
    expect(closed).toBe(0);
  });

  it("lists page meta with fallback names", () => {
    const meta = listProjectPagesMeta({
      pages: [
        { id: "p1" as ID, name: "home", title: "Ana", route: "/" },
        { id: "p2" as ID, title: "Hakkında" },
      ],
    });
    expect(meta).toEqual([
      { id: "p1", name: "home", route: "/" },
      { id: "p2", name: "Hakkında", route: undefined },
    ]);
  });
});

describe("runtime canvas helpers", () => {
  it("builds style panel cache keys", () => {
    expect(
      buildStylePanelCssCacheKey({
        epoch: 2,
        currentPage: "home" as ID,
        componentEditMode: undefined,
        layoutEditMode: "lay" as ID,
      }),
    ).toBe("2|home||lay");
  });

  it("resolves component content before page content", () => {
    const project: ProjectSchema = {
      metadata: { name: "P", version: "1.0.0" },
      components: [
        {
          id: "c1" as ID,
          name: "Card",
          element: { tag: "article" },
        } as never,
      ],
    };
    const content = resolveRuntimeCanvasPageContent({
      project,
      pageId: "home" as ID,
      componentId: "c1" as ID,
      buildPageContent: () => [{ tag: "section" }],
    });
    expect(content?.[0]?.tag).toBe("article");
  });
});

describe("editor validation", () => {
  it("returns ok when disabled", () => {
    expect(validateEditorProject(false, { metadata: { name: "P", version: "1" } })).toEqual(
      DISABLED_VALIDATION_OK,
    );
    expect(validateEditorPage(false, undefined, "x" as ID).valid).toBe(true);
    expect(validateEditorElement(false, { tag: "" }).valid).toBe(true);
  });

  it("flags missing pages and required page fields", () => {
    expect(validateEditorPage(true, undefined, "gone" as ID).errors[0]?.code).toBe(
      "NOT_FOUND",
    );
    const page = {
      id: "p" as ID,
      name: "x",
      title: "",
      route: "" as Path,
      content: [],
    } as Page;
    const result = validateEditorPage(true, page, "p" as ID);
    expect(result.valid).toBe(false);
    expect(result.errors.map((error) => error.field)).toEqual(["title", "route"]);
  });

  it("flags missing element tags and required content", () => {
    expect(validateEditorElement(true, { tag: "" }).errors[0]?.field).toBe("tag");
    const required = validateEditorElement(
      true,
      { tag: "p" },
      [{ type: "required", message: "İçerik gerekli" }],
    );
    expect(required.errors[0]?.field).toBe("content");
  });
});
