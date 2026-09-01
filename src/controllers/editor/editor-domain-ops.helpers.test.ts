import { describe, expect, it } from "vitest";
import type { ID, Path, Timestamp } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import { createLayout } from "../layout/layout.controllers";
import { RouteControllers } from "../route/route.controllers";
import { NavigationControllers } from "../navigation/navigation.controllers";
import { ThemeLibraryController } from "../theme/theme-library.controllers";
import {
  DEFAULT_THEME_PRESETS,
  DEFAULT_DARK_THEME_ID,
  DEFAULT_LIGHT_THEME_ID,
} from "../../modules/theme/theme.defaults";
import { DEFAULT_EDITOR_PANEL_LAYOUT } from "../../modules/panel/index";
import { PanelControllers } from "../panel/panel.controllers";
import {
  applyAddLayout,
  applyLayoutToPage,
  applyRemoveLayout,
  applyUpdateLayout,
} from "./editor-layout-ops.helpers";
import {
  applyAddRoute,
  applyRemoveRoute,
  applyReorderRoute,
  applyUpdateRoute,
  createRouteLinkElement,
  resolveNavigate,
} from "./editor-route-ops.helpers";
import {
  applyAddNavigation,
  applyRemoveNavigation,
  applyReorderNavigationItem,
  createNavigationElement,
  createNavigationItemElement,
  getNavigationFromProject,
} from "./editor-navigation-ops.helpers";
import {
  applySetActiveTheme,
  cloneThemeSnapshot,
  exportThemeCssFromProject,
  listVisibleThemes,
  resolveThemeFamilyRemovalTarget,
  resolveThemeOrThrow,
} from "./editor-theme-ops.helpers";
import {
  clonePanelLayout,
  rememberLeftPanelBeforeEdit,
  resolveLeftPanelRestore,
} from "./editor-panel-ops.helpers";
import { appendChildOrReplaceRoot } from "./element-tree";

const NOW = "2026-09-01T00:00:00.000Z" as Timestamp;

function baseProject(): ProjectSchema {
  return {
    metadata: { name: "P", version: "1.0.0" },
    pages: [
      {
        id: "home" as ID,
        name: "home",
        title: "Ana",
        route: "/" as Path,
        content: [{ tag: "p", content: "Hi" }],
      },
    ],
    themes: DEFAULT_THEME_PRESETS.map((theme) => ({ ...theme })),
    theme: DEFAULT_THEME_PRESETS[0],
    config: { defaultTheme: DEFAULT_LIGHT_THEME_ID },
  };
}

function sampleLayout() {
  return createLayout(
    "lay-1" as ID,
    "İskelet",
    { tag: "div", children: [] },
    { content: { required: true, description: "İçerik" } },
  );
}

describe("editor-layout-ops", () => {
  it("adds, updates, applies and removes a layout", () => {
    const layout = sampleLayout();
    const added = applyAddLayout(baseProject(), layout);
    expect(added.layouts).toHaveLength(1);

    const updated = applyUpdateLayout(added, layout.id, { name: "Ana" }, NOW);
    expect(updated.updated.name).toBe("Ana");
    expect(updated.updated.updatedAt).toBe(NOW);

    const applied = applyLayoutToPage(updated.project, layout.id, "home" as ID, NOW);
    expect(applied.project.pages?.[0]?.layout).toBe(layout.id);

    const removed = applyRemoveLayout(applied.project, layout.id);
    expect(removed.layouts ?? []).toHaveLength(0);
  });

  it("throws when applying a missing layout", () => {
    expect(() =>
      applyLayoutToPage(baseProject(), "missing" as ID, "home" as ID, NOW),
    ).toThrow(/Layout bulunamadı/);
  });
});

describe("editor-route-ops", () => {
  it("adds updates reorders and removes routes", () => {
    const home = RouteControllers.create("r-home" as ID, "/" as Path, "Home", {
      page: "home" as ID,
    });
    const about = RouteControllers.create("r-about" as ID, "/about" as Path, "About", {
      page: "home" as ID,
    });
    let project = applyAddRoute(baseProject(), home);
    project = applyAddRoute(project, about);
    expect(project.routes).toHaveLength(2);

    const renamed = applyUpdateRoute(project, "r-about" as ID, { name: "Hakkında" });
    expect(renamed.updated.name).toBe("Hakkında");

    const reordered = applyReorderRoute(
      renamed.project,
      "r-about" as ID,
      "r-home" as ID,
      "before",
    );
    expect(reordered?.routes?.[0]?.id).toBe("r-about");

    const removed = applyRemoveRoute(reordered!, "r-about" as ID);
    expect(removed.routes).toHaveLength(1);
  });

  it("resolves navigate page, redirect and missing", () => {
    const routes = [
      RouteControllers.create("r-home" as ID, "/" as Path, "Home", {
        page: "home" as ID,
      }),
      RouteControllers.create("r-old" as ID, "/eski" as Path, "Eski", {
        redirect: "/" as Path,
      }),
    ];
    expect(resolveNavigate(routes, "/" as Path)).toMatchObject({
      kind: "page",
      pageId: "home",
    });
    expect(resolveNavigate(routes, "/eski" as Path)).toMatchObject({
      kind: "redirect",
      path: "/",
    });
    expect(resolveNavigate(routes, "/yok" as Path).kind).toBe("not-found");
  });

  it("builds a route link element", () => {
    const route = RouteControllers.create("r1" as ID, "/x" as Path, "X", {
      page: "home" as ID,
    });
    const el = createRouteLinkElement(route);
    expect(el.tag).toBe("a");
    expect(el.attributes?.href).toBe("/x");
    expect(el.content).toBe("X");
  });
});

describe("editor-navigation-ops", () => {
  it("adds, reorders items, builds elements and removes", () => {
    const itemA = NavigationControllers.createItem("i-a" as ID, "A", {
      url: "/a",
    });
    const itemB = NavigationControllers.createItem("i-b" as ID, "B", {
      url: "/b",
    });
    const nav = NavigationControllers.create("nav-1" as ID, "Main", "header", [
      itemA,
      itemB,
    ]);
    let project = applyAddNavigation(baseProject(), nav);
    expect(getNavigationFromProject(project, "nav-1" as ID).type).toBe("header");

    project = applyReorderNavigationItem(
      project,
      "nav-1" as ID,
      "i-b" as ID,
      "i-a" as ID,
      "before",
    )!;
    expect(getNavigationFromProject(project, "nav-1" as ID).items[0]?.id).toBe("i-b");

    const el = createNavigationElement(getNavigationFromProject(project, "nav-1" as ID));
    expect(el.tag).toBe("header");
    expect(el.children).toHaveLength(2);
    expect(createNavigationItemElement(itemA).attributes?.href).toBe("/a");

    project = applyRemoveNavigation(project, "nav-1" as ID);
    expect(project.navigations ?? []).toHaveLength(0);
  });
});

describe("editor-theme-ops", () => {
  it("lists, clones, switches active theme and exports css", () => {
    const project = baseProject();
    expect(listVisibleThemes(project).length).toBeGreaterThan(0);
    const cloned = cloneThemeSnapshot(ThemeLibraryController.getActiveTheme(project));
    expect(cloned.id).toBe(DEFAULT_LIGHT_THEME_ID);
    cloned.name = "mutated";
    expect(ThemeLibraryController.getActiveTheme(project).name).not.toBe("mutated");

    const switched = applySetActiveTheme(project, DEFAULT_DARK_THEME_ID);
    expect(ThemeLibraryController.getActiveThemeId(switched)).toBe(DEFAULT_DARK_THEME_ID);

    const css = exportThemeCssFromProject(switched);
    expect(css).toContain("--");
    expect(resolveThemeOrThrow(switched).themeId).toBe(DEFAULT_DARK_THEME_ID);
    expect(resolveThemeFamilyRemovalTarget(switched)).toBeTruthy();
  });
});

describe("editor-panel-ops", () => {
  it("clones layout and remembers left panel around blocks", () => {
    const layout = clonePanelLayout(DEFAULT_EDITOR_PANEL_LAYOUT);
    expect(layout.panels).not.toBe(DEFAULT_EDITOR_PANEL_LAYOUT.panels);

    const state = PanelControllers.createState(layout);
    expect(rememberLeftPanelBeforeEdit("layers" as ID, "palette" as ID)).toBe("layers");
    expect(rememberLeftPanelBeforeEdit("palette" as ID, "palette" as ID)).toBeUndefined();
    expect(resolveLeftPanelRestore("layers" as ID, state.panels)).toBe("layers");
    expect(resolveLeftPanelRestore("missing" as ID, state.panels)).toBeUndefined();
  });
});

describe("appendChildOrReplaceRoot", () => {
  it("appends into a div and replaces a paragraph", () => {
    const child = { tag: "span", content: "x" };
    const appended = appendChildOrReplaceRoot({ tag: "div" }, child);
    expect(appended.tag).toBe("div");
    expect(appended.children).toHaveLength(1);
    expect(appendChildOrReplaceRoot({ tag: "p", content: "t" }, child).tag).toBe("span");
  });
});
