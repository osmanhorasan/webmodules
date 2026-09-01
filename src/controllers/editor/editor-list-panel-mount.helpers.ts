/**
 * @fileoverview Chrome liste / inspector / theme / blocks panel mount
 * @module editor/list-panel-mount
 */
import type { ID } from "../../modules/common/index";
import type { Page } from "../../modules/page/index";
import type { BlockLibrary } from "../../modules/block/index";
import type {
  ResolvedAssetsPanel,
  ResolvedBlocksPanel,
  ResolvedPanelMount,
} from "../../modules/editor/editor.types";
import type Editor from "./editor.controllers";
import {
  AssetLibraryController,
  type AssetLibraryMountResult,
} from "../panel/asset-library.controllers";
import {
  LayoutListController,
  type LayoutListMountResult,
} from "../panel/layout-list.controllers";
import {
  RouteListController,
  type RouteListMountResult,
} from "../panel/route-list.controllers";
import {
  NavigationListController,
  type NavigationListMountResult,
} from "../panel/navigation-list.controllers";
import {
  ComponentListController,
  type ComponentListMountResult,
} from "../panel/component-list.controllers";
import {
  ApiEndpointsController,
  type ApiEndpointsMountResult,
} from "../panel/api-endpoints.controllers";
import {
  ExtensionsPanelController,
  type ExtensionsPanelEditorHost,
  type ExtensionsPanelMountResult,
} from "../panel/extensions.controllers";
import {
  ThemePropertiesController,
  type ThemePropertiesMountResult,
} from "../panel/theme-properties.controllers";
import {
  InspectorController,
  type InspectorMountResult,
} from "../panel/inspector.controllers";
import {
  BlocksController,
  type BlocksMountResult,
} from "../panel/blocks.controllers";
import type { RouteInsertPosition } from "../route/route-tree.helpers";
import type { NavInsertPosition } from "../navigation/nav-tree.helpers";
import {
  createPagesPanelShell,
  tryMountConfiguredPanel,
  type EditorPanelMountResolver,
} from "./editor-panel-mount.helpers";

export function mountEditorAssetsPanel(params: {
  config: ResolvedAssetsPanel | null | undefined;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
  onSelect: (id: ID) => void;
}): AssetLibraryMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    "assets",
    params.resolveContainer,
    (container) =>
      AssetLibraryController.mount({
        container,
        editor: params.editor,
        gridColumns: params.config?.gridColumns,
        accept: params.config?.accept,
        onSelect: params.onSelect,
      }),
  );
}

export function mountEditorLayoutsPanel(params: {
  config: ResolvedPanelMount | null | undefined;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
  onSelect: (id: ID) => void;
  onDesign: (id: ID) => void;
}): LayoutListMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    "layouts",
    params.resolveContainer,
    (container) =>
      LayoutListController.mount({
        container,
        editor: params.editor,
        onSelect: params.onSelect,
        onDesign: params.onDesign,
      }),
  );
}

export function mountEditorRoutesPanel(params: {
  config: ResolvedPanelMount | null | undefined;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
  onSelect: (id: ID) => void;
  onReorder: (
    sourceId: ID,
    targetId: ID,
    position: RouteInsertPosition,
  ) => void;
}): RouteListMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    "routes",
    params.resolveContainer,
    (container) =>
      RouteListController.mount({
        container,
        editor: params.editor,
        onSelect: params.onSelect,
        onReorder: params.onReorder,
      }),
  );
}

export function mountEditorNavigationsPanel(params: {
  config: ResolvedPanelMount | null | undefined;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
  onNavigationSelect: (id: ID) => void;
  onReorder: (
    sourceId: ID,
    targetId: ID,
    position: NavInsertPosition,
  ) => void;
}): NavigationListMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    "navigations",
    params.resolveContainer,
    (container) =>
      NavigationListController.mount({
        container,
        editor: params.editor,
        onNavigationSelect: params.onNavigationSelect,
        onReorder: params.onReorder,
      }),
  );
}

export function mountEditorComponentsPanel(params: {
  config: ResolvedPanelMount | null | undefined;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
  onSelect: (id: ID) => void;
  onFocusSection: (
    sectionTitle: string,
    options?: { readonly clearSelection?: boolean },
  ) => void;
  onDesign: (id: ID) => void;
}): ComponentListMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    "components",
    params.resolveContainer,
    (container) =>
      ComponentListController.mount({
        container,
        editor: params.editor,
        onSelect: params.onSelect,
        onFocusSection: params.onFocusSection,
        onDesign: params.onDesign,
      }),
  );
}

export function mountEditorApiPanel(params: {
  config: ResolvedPanelMount | null | undefined;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
}): ApiEndpointsMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    "api",
    params.resolveContainer,
    (container) =>
      ApiEndpointsController.mount({
        container,
        editor: params.editor,
      }),
  );
}

export function createExtensionsPanelEditorHost(
  editor: Editor,
  canPublish: boolean,
): ExtensionsPanelEditorHost {
  return {
    listExtensions: () => editor.listExtensions(),
    installExtension: (pkg, opts) => editor.installExtension(pkg, opts),
    uninstallExtension: (id, opts) => editor.uninstallExtension(id, opts),
    setExtensionEnabled: (id, enabled) =>
      editor.setExtensionEnabled(id, enabled),
    exportUiKit: (opts) => editor.exportUiKit(opts),
    getProject: () => editor.getProject(),
    publishExtension: canPublish
      ? (pkg) => editor.publishExtension(pkg)
      : undefined,
  };
}

export function mountEditorExtensionsPanel(params: {
  config: ResolvedPanelMount | null | undefined;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
  canPublish: boolean;
}): ExtensionsPanelMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    "extensions",
    params.resolveContainer,
    (container) =>
      ExtensionsPanelController.mount({
        container,
        editor: createExtensionsPanelEditorHost(
          params.editor,
          params.canPublish,
        ),
      }),
    (panelId) => {
      console.warn(
        `[Editor] Eklentiler paneli mount edilemedi. Panel: ${panelId}`,
      );
    },
  );
}

export function mountEditorThemePanel(params: {
  config: ResolvedPanelMount | null | undefined;
  fallbackPanelId: ID;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
}): ThemePropertiesMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    params.fallbackPanelId,
    params.resolveContainer,
    (container) =>
      ThemePropertiesController.mount({
        container,
        editor: params.editor,
      }),
    (panelId) => {
      console.warn(`[Editor] Tema paneli mount edilemedi. Panel: ${panelId}`);
    },
  );
}

export function mountEditorInspectorPanel(params: {
  config: ResolvedPanelMount | null | undefined;
  fallbackPanelId: ID;
  resolveContainer: EditorPanelMountResolver;
  editor: Editor;
  page?: Page;
  onPageChange: (updates: Partial<Page>) => void;
}): InspectorMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    params.fallbackPanelId,
    params.resolveContainer,
    (container) =>
      InspectorController.mount({
        container,
        editor: params.editor,
        page: params.page,
        onPageChange: params.onPageChange,
      }),
    (panelId) => {
      console.warn(`[Editor] Inspector mount edilemedi. Panel: ${panelId}`);
    },
  );
}

export function mountEditorBlocksPanel(params: {
  config: ResolvedBlocksPanel | null | undefined;
  fallbackPanelId: ID;
  resolveContainer: EditorPanelMountResolver;
  library: BlockLibrary;
  listExtensions: () => ReturnType<Editor["listExtensions"]>;
  onInsert: (blockId: ID) => void;
  onDragStart: (blockId: ID) => void;
}): BlocksMountResult | undefined {
  return tryMountConfiguredPanel(
    params.config,
    params.fallbackPanelId,
    params.resolveContainer,
    (container) =>
      BlocksController.mount({
        container,
        library: params.library,
        listExtensions: params.listExtensions,
        onInsert: params.onInsert,
        onDragStart: params.onDragStart,
      }),
    (panelId) => {
      console.warn(
        `[Editor] Blocks paneli mount edilemedi. Panel: ${panelId}`,
      );
    },
  );
}

export function resolvePagesPanelShell(params: {
  config: ResolvedPanelMount | null | undefined;
  resolveContainer: EditorPanelMountResolver;
}):
  | {
      container: HTMLElement;
      pagesBody: HTMLElement;
      layersBody: HTMLElement;
    }
  | undefined {
  const container = tryMountConfiguredPanel(
    params.config,
    "layers",
    params.resolveContainer,
    (el) => el,
    (panelId) => {
      console.warn(
        `[Editor] Sayfa listesi mount edilemedi. Panel: ${panelId}`,
      );
    },
  );
  if (!container) return undefined;
  return { container, ...createPagesPanelShell(container) };
}
