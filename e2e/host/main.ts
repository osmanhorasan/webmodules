import { Editor, PersistenceController } from "@horasan/webmodules";
import type { ID, Path } from "@horasan/webmodules";

export interface WmE2EHost {
  editor: Editor;
  scenario: string;
  persistence: typeof PersistenceController;
}

declare global {
  interface Window {
    __wm?: WmE2EHost;
  }
}

const params = new URLSearchParams(window.location.search);
const scenario = params.get("scenario") ?? "default";

const defaultProject = {
  metadata: { name: "E2E Proje", version: "1.0.0" },
  pages: [
    {
      id: "page-home" as ID,
      name: "home",
      title: "Ana Sayfa",
      route: "/" as Path,
      content: [{ tag: "h1", content: "E2E Host" }],
    },
  ],
  layouts: [
    {
      id: "layout-1" as ID,
      name: "İskelet",
      category: "layout" as const,
      structure: {
        tag: "div",
        attributes: { class: "p-4" },
        content: "Layout",
      },
      slots: [],
    },
  ],
  components: [
    {
      id: "comp-1" as ID,
      name: "Kart",
      category: "ui" as const,
      element: {
        tag: "div",
        attributes: { class: "p-4 border rounded" },
        content: "Kart",
      },
      metadata: {
        id: "comp-1" as ID,
        type: "component" as const,
        category: "ui" as const,
        label: "Kart",
      },
    },
  ],
};

const emptyProject = {
  metadata: { name: "", version: "1.0.0" },
  pages: [],
};

const project =
  scenario === "empty" || scenario === "onboarding"
    ? emptyProject
    : defaultProject;

sessionStorage.removeItem("webmodules.onboarding.dismissed");

const editor = new Editor({
  container: "#wm",
  project,
  features: {
    onboarding: scenario === "onboarding" || scenario === "empty",
    autoSave: false,
    validation: false,
  },
  ui: {
    assets: { accept: "image/*" },
  },
});

window.__wm = { editor, scenario, persistence: PersistenceController };
