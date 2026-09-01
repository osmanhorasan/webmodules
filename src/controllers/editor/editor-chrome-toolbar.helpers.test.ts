import { describe, expect, it } from "vitest";
import type { ID, Path } from "../../modules/common/index";
import type { PageFolder } from "../../modules/page/index";
import { DEFAULT_EDITOR_PANEL_LAYOUT } from "../../modules/panel/index";
import { applyPanelContainersToLayout, resolvePanelIdByType, shouldMountZoneRail } from "./editor-panel-ops.helpers";
import {
  canRemovePage,
  derivePageRoute,
  derivePageSlug,
  parsePageIdentityForm,
  resolveFolderPathPrefixes,
} from "./editor-folder-path.helpers";
import { resolvePanelToolbarCommand } from "./editor-panel-toolbar.helpers";
import {
  buildLayoutFromCreateForm,
  parseApiEndpointCreateForm,
  parseNavigationCreateForm,
  parseRouteCreateForm,
} from "./editor-chrome-forms.helpers";

describe("resolvePanelToolbarCommand", () => {
  it("maps layers folder/add and import-html", () => {
    expect(resolvePanelToolbarCommand("layers", "folder")).toBe("page-folder-add");
    expect(resolvePanelToolbarCommand("layers", "add")).toBe("page-add");
    expect(resolvePanelToolbarCommand("palette", "import-html")).toBe("palette-import-html");
    expect(resolvePanelToolbarCommand("api", "delete")).toBe("api-delete");
    expect(resolvePanelToolbarCommand("canvas", "add")).toBeUndefined();
  });
});

describe("folder path + page identity", () => {
  it("derives slug/route with folder prefixes", () => {
    expect(derivePageSlug("Hakkımızda", "")).toBe("hakkimizda");
    expect(derivePageSlug("Haber", "news")).toBe("news-haber");
    expect(derivePageRoute("Haber", "news")).toBe("/news/haber");
    expect(canRemovePage([{ id: "a" as ID } as never])).toBe(false);
    expect(canRemovePage([{ id: "a" as ID } as never, { id: "b" as ID } as never])).toBe(true);
  });

  it("resolves ancestor prefixes from the page tree", () => {
    const folders: PageFolder[] = [
      { id: "f-news" as ID, name: "News", childOrder: ["f-tr" as ID], collapsed: false },
      { id: "f-tr" as ID, name: "TR", childOrder: [], collapsed: false },
    ];
    const prefixes = resolveFolderPathPrefixes(
      { pageFolders: folders, pageTreeOrder: ["f-news" as ID] },
      "f-tr" as ID,
    );
    expect(prefixes.slugPrefix).toContain("news");
    expect(prefixes.routePrefix).toContain("news");
  });

  it("parses create form and uniquifies colliding routes", () => {
    const parsed = parsePageIdentityForm(
      { title: "Ana", name: "", route: "/" },
      { slugPrefix: "", routePrefix: "" },
      [{ id: "home" as ID, name: "home", title: "Ana", route: "/" as Path, content: [] }],
      [],
    );
    expect(parsed.title).toBe("Ana");
    expect(parsed.route).not.toBe("/");
  });
});

describe("chrome forms", () => {
  it("builds layout, route, navigation and api payloads", () => {
    const layout = buildLayoutFromCreateForm(
      { template: "blank", name: "İskelet", description: "d", category: "layout" },
      "lay-1" as ID,
      [],
    );
    expect(layout.name).toBe("İskelet");
    expect(layout.description).toBe("d");

    const route = parseRouteCreateForm(
      { name: "Home", path: "/x", pageId: "p1" },
      "r1" as ID,
    );
    expect(route.path).toBe("/x");
    expect(route.page).toBe("p1");

    const nav = parseNavigationCreateForm({ name: "Menü", type: "header" }, "n1" as ID);
    expect(nav.type).toBe("header");

    expect(parseApiEndpointCreateForm({ name: "List", path: "items", method: "get" })).toEqual({
      name: "List",
      path: "/items",
      method: "GET",
    });
  });
});

describe("panel shell helpers", () => {
  it("applies containers and resolves panel ids", () => {
    const el = document.createElement("div");
    const next = applyPanelContainersToLayout(DEFAULT_EDITOR_PANEL_LAYOUT, {
      palette: el,
    } as Partial<Record<ID, HTMLElement>>);
    expect(next.panels.find((p) => p.id === "palette")?.container).toBe(el);
    expect(resolvePanelIdByType(DEFAULT_EDITOR_PANEL_LAYOUT, "theme", "theme")).toBeTruthy();
    expect(shouldMountZoneRail(el, ["a" as ID])).toBe(false);
    expect(shouldMountZoneRail(el, ["a" as ID, "b" as ID])).toBe(true);
  });
});
