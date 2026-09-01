import { describe, expect, it, vi } from "vitest";
import type { ID, Path } from "../../modules/common/index";
import type { Page } from "../../modules/page/index";
import {
  dispatchPanelToolbarCommand,
  resolvePanelToolbarCommand,
  type PanelToolbarCommandHost,
} from "./editor-panel-toolbar.helpers";
import {
  buildPageCreateModalConfig,
  openPageCreateToolbarModal,
  openPageDeleteToolbarModal,
} from "./editor-toolbar-modals.helpers";
import {
  buildHtmlImportGlobalStyleAsset,
  runHtmlImportSubmitPipeline,
  shouldOpenImportedComponentInEditor,
  shouldRegisterImportedGlobalStyle,
} from "./editor-html-import.helpers";
import {
  PANEL_SYNC_BINDINGS,
  TOPBAR_HOST_ATTR,
  createTopBarHost,
  panelSyncEventKeys,
  resolveTopBarCenterZone,
} from "./editor-topbar-sync.helpers";
import {
  buildEnterComponentEditState,
  buildEnterLayoutEditState,
  planBlocksWorkspace,
  prepareEditWorkspaceWithBlocksPanel,
  refreshEditModeChrome,
} from "./editor-edit-canvas.helpers";
import {
  assetTypeFromMime,
  createMultiFileUploadInput,
  isStyleAssetBlockedByTailwind,
  mediaPickerAssetTypes,
  resolveMediaPickerBind,
} from "./editor-asset-picker.helpers";
import { resolveOnboardingGate } from "./editor-onboarding-gate.helpers";
import { clearedChromeMountFields } from "./editor-chrome.helpers";

describe("toolbar command dispatch", () => {
  it("routes mapped commands to the host table", () => {
    const calls: string[] = [];
    const host = new Proxy(
      {},
      {
        get: (_target, key: string) => () => {
          calls.push(key);
        },
      },
    ) as PanelToolbarCommandHost;
    dispatchPanelToolbarCommand("page-add", host);
    dispatchPanelToolbarCommand("palette-import-html", host);
    expect(calls).toEqual(["page-add", "palette-import-html"]);
    expect(resolvePanelToolbarCommand("layers", "add")).toBe("page-add");
  });
});

describe("toolbar modal builders", () => {
  it("prefixes page-create fields from the folder path", () => {
    const config = buildPageCreateModalConfig({
      slugPrefix: "news",
      routePrefix: "news",
    });
    const name = config.fields.find((field) => field.name === "name");
    const route = config.fields.find((field) => field.name === "route");
    expect(config.description).toContain("news");
    expect(name?.placeholder).toBe("news-sayfa-adi");
    expect(route?.placeholder).toBe("/news/sayfa-adi");
  });

  it("parses create submit into uniquified identity", () => {
    let captured: { title: string; name: string; route: Path } | undefined;
    openPageCreateToolbarModal((options) => {
      void options.onSubmit({
        values: { title: "Ana", name: "", route: "/" },
        mode: "create",
      });
    }, {
      prefixes: { slugPrefix: "", routePrefix: "" },
      pages: [
        {
          id: "home" as ID,
          name: "home",
          title: "Ana",
          route: "/" as Path,
          content: [],
        } as Page,
      ],
      routes: [],
      onCreated: (identity) => {
        captured = identity;
      },
    });
    expect(captured?.title).toBe("Ana");
    expect(captured?.route).not.toBe("/");
  });

  it("forwards delete confirm", () => {
    let confirmed = 0;
    openPageDeleteToolbarModal((options) => {
      void options.onSubmit({ values: {}, mode: "delete" });
    }, {
      page: { title: "Ana", route: "/" as Path },
      onConfirm: () => {
        confirmed += 1;
      },
    });
    expect(confirmed).toBe(1);
  });
});

describe("HTML import pipeline", () => {
  it("returns empty for blank HTML", () => {
    const result = runHtmlImportSubmitPipeline({
      values: { html: "  ", name: "X" },
      document,
      existingGroups: [],
      componentId: "comp-1" as ID,
      elementId: "el-1" as ID,
    });
    expect(result.status).toBe("empty");
  });

  it("blocks @tailwind directives", () => {
    const result = runHtmlImportSubmitPipeline({
      values: {
        html: "<div class='p-4'>Hi</div>",
        css: "@tailwind base;",
        name: "Hero",
        category: "content",
      },
      document,
      existingGroups: [],
      componentId: "comp-1" as ID,
      elementId: "el-1" as ID,
    });
    expect(result.status).toBe("blocked");
  });

  it("warns when HTML has classes but CSS is missing", () => {
    const result = runHtmlImportSubmitPipeline({
      values: {
        html: '<section class="hero">Merhaba</section>',
        css: "",
        name: "Hero",
        category: "content",
      },
      document,
      existingGroups: [],
      componentId: "comp-1" as ID,
      elementId: "el-1" as ID,
    });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.evaluation.missingCssWarning).toBe(true);
    expect(result.component.name).toBe("Hero");
    expect(shouldOpenImportedComponentInEditor({ openInEditor: true })).toBe(true);
    expect(shouldRegisterImportedGlobalStyle({ alsoRegisterGlobalStyle: true }, "")).toBe(
      false,
    );
  });

  it("builds a global style asset from merged CSS", () => {
    const asset = buildHtmlImportGlobalStyleAsset({
      id: "asset-1" as ID,
      name: "Hero",
      css: ".hero{color:red}",
      createdAt: 1 as never,
    });
    expect(asset.type).toBe("style");
    expect(asset.metadata?.applyGlobally).toBe(true);
    expect(String(asset.path)).toContain("text/css");
  });
});

describe("TopBar host + panel sync catalog", () => {
  it("creates a data-wm-topbar host in the center zone", () => {
    const root = document.createElement("div");
    const center = document.createElement("div");
    center.setAttribute("data-wm-zone", "center");
    root.appendChild(center);
    expect(resolveTopBarCenterZone(root)).toBe(center);
    const host = createTopBarHost(center);
    expect(host.getAttribute(TOPBAR_HOST_ATTR)).toBe("true");
    expect(center.firstElementChild).toBe(host);
  });

  it("lists sync catalog keys used by Editor", () => {
    const keys = panelSyncEventKeys();
    expect(keys).toContain("asset:created");
    expect(keys).toContain("layout:applied");
    expect(keys).toContain("inspector:context");
    expect(PANEL_SYNC_BINDINGS).toHaveLength(keys.length);
  });
});

describe("edit canvas workspace", () => {
  it("remembers the previous left panel when switching to blocks", () => {
    const plan = planBlocksWorkspace("layers" as ID, "palette" as ID);
    expect(plan.remember).toBe("layers");
    expect(plan.activate).toBe("palette");
    const remembered: ID[] = [];
    const activated: ID[] = [];
    prepareEditWorkspaceWithBlocksPanel(
      {
        setRememberedLeft: (id) => remembered.push(id),
        activateLeftPanel: (id) => activated.push(id),
      },
      "layers" as ID,
      "palette" as ID,
    );
    expect(remembered).toEqual(["layers"]);
    expect(activated).toEqual(["palette"]);
  });

  it("builds exclusive enter-edit state patches", () => {
    expect(
      buildEnterLayoutEditState(
        { componentEditMode: "c1" as ID, layoutEditMode: undefined },
        "lay-1" as ID,
      ),
    ).toEqual({
      layoutEditMode: "lay-1",
      componentEditMode: undefined,
      selectedElement: undefined,
      inspectorContext: { type: "layout", id: "lay-1" },
    });
    expect(
      buildEnterComponentEditState({ layoutEditMode: "lay-1" as ID }, "c1" as ID)
        .componentEditMode,
    ).toBe("c1");
    let inspector = 0;
    let empty = 0;
    refreshEditModeChrome({
      refreshInspector: () => {
        inspector += 1;
      },
      refreshEmpty: () => {
        empty += 1;
      },
    });
    expect(inspector).toBe(1);
    expect(empty).toBe(1);
  });
});

describe("asset upload + media picker", () => {
  it("maps mime types and accept attributes", () => {
    expect(assetTypeFromMime("image/png")).toBe("image");
    expect(assetTypeFromMime("text/css")).toBe("style");
    expect(assetTypeFromMime("font/woff2")).toBe("font");
    expect(isStyleAssetBlockedByTailwind("style", true)).toBe(true);
    expect(mediaPickerAssetTypes("img")).toEqual(["image", "icon"]);
    expect(resolveMediaPickerBind("video", "blob:1")).toEqual({
      attribute: "src",
      url: "blob:1",
    });
    expect(resolveMediaPickerBind("img", undefined)).toBeUndefined();
  });

  it("creates a multi-file input with accept", () => {
    const onFiles = vi.fn();
    const input = createMultiFileUploadInput({
      document,
      accept: "image/*",
      onFiles,
    });
    expect(input.type).toBe("file");
    expect(input.multiple).toBe(true);
    expect(input.accept).toBe("image/*");
  });
});

describe("onboarding gate + chrome reset", () => {
  it("marks complete when the project already has pages", () => {
    expect(
      resolveOnboardingGate({
        destroyed: false,
        featureEnabled: true,
        uiEnabled: true,
        alreadyHandled: false,
        needsOnboarding: false,
        doneFlag: false,
        lifecycle: "idle",
        dismissedThisSession: false,
      }),
    ).toEqual({ kind: "mark-complete" });
  });

  it("reopens after a stale done flag unless dismissed this session", () => {
    expect(
      resolveOnboardingGate({
        destroyed: false,
        featureEnabled: true,
        uiEnabled: true,
        alreadyHandled: false,
        needsOnboarding: true,
        doneFlag: true,
        lifecycle: "done",
        dismissedThisSession: false,
      }),
    ).toEqual({ kind: "open", resetLifecycle: true });
    expect(
      resolveOnboardingGate({
        destroyed: false,
        featureEnabled: true,
        uiEnabled: true,
        alreadyHandled: false,
        needsOnboarding: true,
        doneFlag: true,
        lifecycle: "done",
        dismissedThisSession: true,
      }).kind,
    ).toBe("skip-dismissed");
  });

  it("aborts when chrome or onboarding is disabled", () => {
    expect(
      resolveOnboardingGate({
        destroyed: true,
        featureEnabled: true,
        uiEnabled: true,
        alreadyHandled: false,
        needsOnboarding: true,
        doneFlag: false,
        lifecycle: "idle",
        dismissedThisSession: false,
      }).kind,
    ).toBe("abort");
  });

  it("clears chrome mount fields in one object", () => {
    const cleared = clearedChromeMountFields();
    expect(cleared.pageListMount).toBeUndefined();
    expect(cleared.toolbarMounts).toEqual([]);
    expect(cleared.topBarMount).toBeUndefined();
  });
});
