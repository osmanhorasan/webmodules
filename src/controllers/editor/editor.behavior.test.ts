import { describe, expect, it, afterEach, beforeAll } from "vitest";
import Editor from "./editor.controllers";
import type { ID, Path } from "../../modules/common/index";
import { PageControllers } from "../page/page.controllers";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { DEFAULT_LOCAL_STORAGE_PROJECT_KEY } from "./project-persistence.helpers";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
});

function host(): HTMLElement {
  const el = document.createElement("div");
  document.body.appendChild(el);
  return el;
}

function pageProject(content = [
  HTMLElementControllers.create("h1", {
    attributes: { "data-wm-element-id": "el-title" } as Record<string, unknown>,
    content: "Başlık",
  }),
]) {
  return {
    metadata: { name: "Davranış", version: "1.0.0" },
    pages: [
      {
        id: "page-home" as ID,
        name: "home",
        title: "Ana",
        route: "/" as Path,
        content,
      },
    ],
  };
}

describe("Editor behavior safety net", () => {
  afterEach(() => {
    document.body.replaceChildren();
    localStorage.clear();
  });

  it("boots, renders, destroy is idempotent", () => {
    const container = host();
    const editor = new Editor({
      container,
      project: pageProject(),
      features: { onboarding: false },
    });

    const rendered = editor.renderPage("page-home" as ID);
    expect(rendered).toBeTruthy();
    expect(editor.getProject().pages?.[0]?.id).toBe("page-home");

    editor.destroy();
    expect(() => editor.destroy()).not.toThrow();
  });

  it("adds, updates, patches route and removes a page", () => {
    const editor = new Editor({
      container: host(),
      project: pageProject(),
      features: { onboarding: false },
    });

    const extra = PageControllers.create(
      "page-about" as ID,
      "about",
      "Hakkında",
      "/about" as Path,
      [{ tag: "p", content: "About" }],
    );
    editor.addPage(extra);
    expect(editor.exportProject().pages?.map((p) => p.id)).toContain("page-about");

    editor.updatePage("page-about" as ID, { title: "Hakkımızda" });
    expect(
      editor.exportProject().pages?.find((p) => p.id === "page-about")?.title,
    ).toBe("Hakkımızda");

    editor.patchPageRoute("page-about" as ID, "/biz" as Path);
    expect(
      editor.exportProject().pages?.find((p) => p.id === "page-about")?.route,
    ).toBe("/biz");

    editor.removePage("page-about" as ID);
    expect(editor.exportProject().pages?.map((p) => p.id)).not.toContain(
      "page-about",
    );
    editor.destroy();
  });

  it("undoes and redoes page mutations", () => {
    const editor = new Editor({
      container: host(),
      project: pageProject(),
      features: { history: true, onboarding: false },
    });

    const beforeCount = editor.exportProject().pages?.length ?? 0;
    const extra = PageControllers.create(
      "page-two" as ID,
      "two",
      "İki",
      "/two" as Path,
      [{ tag: "p", content: "Two" }],
    );
    editor.addPage(extra);
    expect(editor.exportProject().pages).toHaveLength(beforeCount + 1);
    expect(editor.canUndo()).toBe(true);

    let steps = 0;
    while (
      editor.canUndo() &&
      (editor.exportProject().pages ?? []).some((p) => p.id === "page-two") &&
      steps < 12
    ) {
      editor.undo();
      steps += 1;
    }
    expect(editor.exportProject().pages?.map((p) => p.id)).not.toContain("page-two");
    expect(editor.canRedo()).toBe(true);

    steps = 0;
    while (
      editor.canRedo() &&
      !(editor.exportProject().pages ?? []).some((p) => p.id === "page-two") &&
      steps < 12
    ) {
      editor.redo();
      steps += 1;
    }
    expect(editor.exportProject().pages?.map((p) => p.id)).toContain("page-two");
    editor.destroy();
  });

  it("selects, updates and deletes an element", () => {
    const editor = new Editor({
      container: host(),
      project: pageProject(),
      features: { onboarding: false },
    });

    editor.renderPage("page-home" as ID);
    editor.selectElement("el-title");
    expect(editor.getSelectedElement()?.content).toBe("Başlık");

    editor.updateSelectedElement({ content: "Yeni" });
    expect(editor.getSelectedElement()?.content).toBe("Yeni");
    expect(
      editor.exportProject().pages?.[0]?.content?.[0]?.content,
    ).toBe("Yeni");

    editor.deleteElement();
    expect(editor.getSelectedElement()).toBeNull();
    expect(editor.exportProject().pages?.[0]?.content ?? []).toHaveLength(0);
    editor.destroy();
  });

  it("saveProject writes to localStorage", async () => {
    const editor = new Editor({
      container: host(),
      project: pageProject(),
      features: { onboarding: false, validation: false },
    });

    await editor.saveProject();
    const raw = localStorage.getItem(DEFAULT_LOCAL_STORAGE_PROJECT_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).metadata.name).toBe("Davranış");
    editor.destroy();
  });

  it("headless ui:false still exports the project", () => {
    const editor = new Editor({
      container: host(),
      project: pageProject(),
      ui: false,
      features: { onboarding: false },
    });

    expect(editor.exportProject().metadata.name).toBe("Davranış");
    expect(editor.getContainer().querySelector("[data-wm-topbar]")).toBeNull();
    editor.destroy();
  });

  it("adds layout, route, navigation and switches theme", () => {
    const editor = new Editor({
      container: host(),
      project: pageProject(),
      features: { onboarding: false },
    });

    editor.addLayout({
      id: "lay-main" as ID,
      name: "İskelet",
      structure: { tag: "div", children: [] },
      slots: { content: { required: true } },
    });
    expect(editor.exportProject().layouts?.map((l) => l.id)).toContain("lay-main");
    editor.applyLayout("lay-main" as ID, "page-home" as ID);
    expect(editor.exportProject().pages?.[0]?.layout).toBe("lay-main");

    editor.addRoute({
      id: "r-home" as ID,
      path: "/" as Path,
      name: "Home",
      page: "page-home" as ID,
    });
    editor.navigate("/" as Path);
    expect(editor.getState().currentPage).toBe("page-home");

    editor.addNavigation({
      id: "nav-1" as ID,
      name: "Main",
      type: "menu",
      items: [{ id: "i-1" as ID, label: "Ana", url: "/" }],
    });
    expect(editor.exportProject().navigations?.some((n) => n.id === "nav-1")).toBe(true);

    const themes = editor.getThemes();
    const other = themes.find((t) => t.id !== editor.getTheme()?.id);
    if (other) {
      editor.setActiveTheme(other.id);
      expect(editor.getTheme()?.id).toBe(other.id);
    }
    editor.destroy();
  });
});
