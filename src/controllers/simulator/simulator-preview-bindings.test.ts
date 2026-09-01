import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";
import { JSDOM } from "jsdom";
import JsonConverter from "../common/bundle";
import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";
import { stripEditorChromeFromDom } from "../editor/element-clone.helpers";
import { buildCanvasContentForPage } from "../layout/layout-compose.helpers";
import { buildDemoPageContent } from "../demo/demo-page-content.helpers";
import { BlockControllers } from "../block/block.controllers";
import { createProductListTemplateBlock } from "../demo/starter-templates.helpers";
import type { ID, Path } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";

const FAKESTORE_SAMPLE = [
  {
    id: 1,
    title: "Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops",
    price: 109.95,
    description: "Your perfect pack",
    image: "https://example.com/fjallraven.jpg",
  },
];

beforeAll(() => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response(JSON.stringify(FAKESTORE_SAMPLE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
  );
});

afterAll(() => {
  vi.unstubAllGlobals();
});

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
  it("resolveLivePreviewProject is the single source for preview HTML", async () => {
    let project = buildDemoProject();
    project = await ContentApiRuntimeController.resolveLivePreviewProject(project);

    const page = project.pages![0]!;
    const pageContent = buildCanvasContentForPage(page, project);

    const dom = new JSDOM("<div id='host'></div>");
    const host = dom.window.document.getElementById("host")!;

    JsonConverter.renderAll(pageContent, host);
    stripEditorChromeFromDom(host);

    const html = host.innerHTML;
    expect(html).toContain("Fjallraven");
    expect(html).not.toContain("Paragraf metni");
    expect(html).not.toContain("placehold.co/400x200");
    expect(html).not.toContain("data-wm-api-endpoint");
  });

  it("starter template block instance resolves via resolveLivePreviewProject", async () => {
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

    project = await ContentApiRuntimeController.resolveLivePreviewProject(project);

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
    stripEditorChromeFromDom(host);

    const html = host.innerHTML;
    expect(html).toContain("Fjallraven");
    expect(html).not.toContain("Paragraf metni");
    expect(html).not.toContain("placehold.co/400x200");
  });

  it("DOM bind path keeps live data when API container also has wm-row", async () => {
    const productsEndpointId = "api-products" as ID;
    let project = buildDemoProject();
    project = {
      ...project,
      pages: [
        {
          ...project.pages![0]!,
          content: [
            {
              tag: "div",
              attributes: {
                class: "wm-row wm-editor-block",
                "data-wm-api-endpoint": productsEndpointId,
                style: "width:100%",
              } as Record<string, unknown>,
              children: [
                {
                  tag: "div",
                  attributes: {
                    class: "wm-row",
                    style: "display:flex;gap:1rem",
                  } as Record<string, unknown>,
                  children: [
                    {
                      tag: "img",
                      attributes: {
                        "data-wm-bind-mode": "api",
                        "data-wm-bind-field": "image",
                        "data-wm-bind-target": "src",
                        src: "https://placehold.co/400x200",
                        alt: "Ürün",
                      } as Record<string, unknown>,
                    },
                    {
                      tag: "p",
                      attributes: {
                        "data-wm-bind-mode": "api",
                        "data-wm-bind-field": "title",
                        "data-wm-bind-target": "content",
                      } as Record<string, unknown>,
                      content: "Paragraf metni",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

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
    stripEditorChromeFromDom(host);

    expect(host.innerHTML).toContain("Fjallraven");
    expect(host.innerHTML).not.toContain("Paragraf metni");
    expect(host.innerHTML).not.toContain("placehold.co/400x200");
  });

  it("resolveLivePreviewProject fills flat API container without wm-row", async () => {
    const productsEndpointId = "api-products" as ID;
    let project = buildDemoProject();
    project = {
      ...project,
      pages: [
        {
          ...project.pages![0]!,
          content: [
            {
              tag: "div",
              attributes: {
                class: "wm-editor-block",
                "data-wm-api-endpoint": productsEndpointId,
                style: "display:grid",
              } as Record<string, unknown>,
              children: [
                {
                  tag: "img",
                  attributes: {
                    "data-wm-bind-mode": "api",
                    "data-wm-bind-field": "image",
                    "data-wm-bind-target": "src",
                    src: "https://placehold.co/400x200",
                    alt: "Ürün",
                  } as Record<string, unknown>,
                },
                {
                  tag: "p",
                  attributes: {
                    "data-wm-bind-mode": "api",
                    "data-wm-bind-field": "title",
                    "data-wm-bind-target": "content",
                  } as Record<string, unknown>,
                  content: "Paragraf metni",
                },
                {
                  tag: "p",
                  attributes: {
                    "data-wm-bind-mode": "api",
                    "data-wm-bind-field": "description",
                    "data-wm-bind-target": "content",
                  } as Record<string, unknown>,
                  content: "Paragraf metni",
                },
                {
                  tag: "p",
                  attributes: {
                    "data-wm-bind-mode": "api",
                    "data-wm-bind-field": "price",
                    "data-wm-bind-target": "content",
                  } as Record<string, unknown>,
                  content: "Paragraf metni",
                },
              ],
            },
          ],
        },
      ],
    };

    project = await ContentApiRuntimeController.resolveLivePreviewProject(project);
    const page = project.pages![0]!;
    const pageContent = buildCanvasContentForPage(page, project);

    const dom = new JSDOM("<div id='host'></div>");
    const host = dom.window.document.getElementById("host")!;
    JsonConverter.renderAll(pageContent, host);
    stripEditorChromeFromDom(host);

    const html = host.innerHTML;
    expect(html).toContain("Fjallraven");
    expect(html).not.toContain("Paragraf metni");
    expect(html).not.toContain("placehold.co/400x200");
    expect(html).not.toContain("data-wm-api-endpoint");
  });
});
