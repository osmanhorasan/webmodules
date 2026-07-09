import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import JsonConverter from "../common/bundle";
import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";
import { ComponentDataRuntimeController } from "../api/component-data-runtime.controllers";
import { stripEditorChromeFromDom } from "../editor/element-clone.helpers";
import { buildCanvasContentForPage } from "../layout/layout-compose.helpers";
import { buildDemoPageContent } from "../demo/demo-page-content.helpers";
import { BlockControllers } from "../block/block.controllers";
import { createProductListTemplateBlock } from "../demo/starter-templates.helpers";
import type { ID, Path } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";

function buildDemoProject(): ProjectSchema {
  const productsEndpointId = "api-products" as ID;
  return {
    metadata: {
      name: "Test",
      version: "1.0.0",
    },
    api: {
      id: "api-main" as ID,
      name: "Test API",
      baseUrl: "https://fakestoreapi.com",
      endpoints: [
        {
          id: productsEndpointId,
          name: "Products",
          method: "GET",
          path: "/products",
        },
      ],
    },
    pages: [
      {
        id: "page-home" as ID,
        name: "home",
        title: "Home",
        route: "/" as Path,
        content: [...buildDemoPageContent(productsEndpointId)],
      },
    ],
  };
}

describe("simulator preview live data", () => {
  it("resolvePreviewPageContent embeds live API data in rendered HTML", async () => {
    let project = buildDemoProject();
    project = await ContentApiRuntimeController.resolveBindingsForProject(project);
    project = await ComponentDataRuntimeController.resolveBindingsForProject(project);

    const page = project.pages![0]!;
    const pageContent = buildCanvasContentForPage(page, project);

    const dom = new JSDOM("<div id='host'></div>");
    const host = dom.window.document.getElementById("host")!;

    JsonConverter.renderAll(pageContent, host);

    const html = host.innerHTML;
    expect(html).toContain("Fjallraven");
    expect(html).not.toContain("Paragraf metni");
    expect(html).not.toContain("placehold.co/400x200");
  });

  it("starter template block instance resolves in preview pipeline", async () => {
    const productsEndpointId = "api-products" as ID;
    const block = createProductListTemplateBlock(productsEndpointId);
    const instance = BlockControllers.instantiate(block);
    let project = buildDemoProject();
    project = {
      ...project,
      pages: [
        {
          ...project.pages![0]!,
          content: [instance.element],
        },
      ],
    };

    project = await ContentApiRuntimeController.resolveBindingsForProject(project);
    project = await ComponentDataRuntimeController.resolveBindingsForProject(project);

    const page = project.pages![0]!;
    const pageContent = buildCanvasContentForPage(page, project);
    const dom = new JSDOM("<div id='host'></div>");
    const host = dom.window.document.getElementById("host")!;

    JsonConverter.renderAll(pageContent, host);

    expect(host.innerHTML).toContain("Fjallraven");
  });

  it("applyDataBindings fills preview viewport when model is unresolved", async () => {
    const project = buildDemoProject();
    const page = project.pages![0]!;
    const pageContent = buildCanvasContentForPage(page, project);

    const dom = new JSDOM("<div id='host'></div>");
    const doc = dom.window.document;
    const host = doc.getElementById("host")!;

    JsonConverter.renderAll(pageContent, host);

    await ContentApiRuntimeController.applyDataBindings(doc, project, {
      scopeRoot: host,
      editorPreview: false,
    });

    const html = host.innerHTML;
    expect(html).toContain("Fjallraven");
    expect(html).not.toContain("Paragraf metni");
  });

  it("simulator strip + bindings keeps live list rows", async () => {
    const productsEndpointId = "api-products" as ID;
    const block = createProductListTemplateBlock(productsEndpointId);
    const instance = BlockControllers.instantiate(block);
    const baseProject = buildDemoProject();
    const project: ProjectSchema = {
      ...baseProject,
      pages: [
        {
          ...baseProject.pages![0]!,
          content: [instance.element],
        },
      ],
    };

    const page = project.pages![0]!;
    const pageContent = buildCanvasContentForPage(page, project);
    const dom = new JSDOM("<div id='host'></div>");
    const doc = dom.window.document;
    const viewport = doc.createElement("div");
    viewport.className = "wm-simulator-viewport";
    doc.body.appendChild(viewport);

    JsonConverter.renderAll(pageContent, viewport);
    stripEditorChromeFromDom(viewport);

    await ContentApiRuntimeController.applyDataBindings(doc, project, {
      scopeRoot: viewport,
      editorPreview: false,
    });
    await ComponentDataRuntimeController.applyComponentDataBindings(doc, project, {
      scopeRoot: viewport,
      editorPreview: false,
    });
    stripEditorChromeFromDom(viewport);

    expect(viewport.textContent).toContain("Fjallraven");
    expect(viewport.textContent).not.toContain("Paragraf metni");
  });
});
