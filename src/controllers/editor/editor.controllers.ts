/**
 * @fileoverview Ana Web Editor sınıfı
 * @module core/Editor
 *
 * Ne iş yapar?
 * `Editor` sınıfı proje, sayfa, bileşen, tema, route, navigation, drag-drop, history, auto-save, render ve event yönetimini tek API'de birleştirir.
 *
 * Nerede kullanılır?
 * - Harici tüketici uygulamalar (web editör UI) — paket index'inden henüz export edilmiyor
 */
import { Asset } from "../../modules/asset/asset.types";
import { ID, Timestamp, Path, type Selector } from "../../modules/common/core.types";
import { Component } from "../../modules/component/component.types";
import { normalizeComponentGroup } from "../../modules/component/component-category.registry";
import {
  collectComponentGroups,
  resolveComponentFormDefaults,
  resolveComponentGroupChoice,
  withComponentGroupField,
} from "../../modules/component/component-group.helpers";
import { DragDropState, DropZone } from "../../modules/dragdrop/dragdrop.types";
import { EventType, EventHandler } from "../../modules/event/event.types";
import { isHTMLElement, isComponent, isPage, isAsset } from "../../modules/guards/type-guards";
import { Layout } from "../../modules/layout/layout.types";
import {
  buildCanvasContentForPage,
  insertIntoPageContentSlot,
  isLayoutContentSlotTarget,
  resolvePageLayoutId,
} from "../layout/layout-compose.helpers";
import { findEditableElement } from "../layout/layout-element-resolution.helpers";
import { normalizeProjectLayoutEditorIds, ensureLayoutStructureEditorIds } from "../layout/layout-editor-id.helpers";
import { normalizeProjectPageEditorIds } from "./editor-element-id.helpers";
import { Navigation } from "../../modules/navigation/navigation.types";
import { Page, type PageFolder } from "../../modules/page/page.types";
import { ProjectSchema, ProjectMetadata } from "../../modules/project/project.types";
import { RenderConfig, RenderResult } from "../../modules/render/render.types";
import { Route } from "../../modules/route/route.types";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import { Theme } from "../../modules/theme/theme.types";
import { ValidationResult, ValidationRule } from "../../modules/validation/validation.types";
import { EventEmitter } from "../event/event.controllers";
import { FactoryRegistry } from "../factory/factory.controllers";
import JsonConverter from "../common/bundle";
import { HTMLElementTypes } from "../../modules/html/html_element.types";
import { ProjectControllers } from "../project/project.controllers";
import { ThemeControllers } from "../theme/theme.controllers";
import { ThemeLibraryController } from "../theme/theme-library.controllers";
import { ThemeRuntimeController } from "../theme/theme-runtime.controllers";
import { ComponentBuilder, ComponentControllers } from "../component/component.controllers";
import { RenderControllers } from "../render/render.controllers";
import { HTMLElementBuilder } from "../html/html_element.controllers";
import { PageBuilder, PageControllers } from "../page/page.controllers";
import {
  addFolderToTree,
  addPageToTree,
  movePageTreeNode,
  collectFolderAncestorNames,
  findNodeParentFolderId,
  removeFolderCascadeFromTree,
  removeIdFromTree,
  resolvePageTree,
  slugifyPathSegment,
  toggleFolderCollapsed,
  updateFolderInTree,
} from "../page/page-tree.helpers";
import type { PageTreeInsertPosition } from "../page/page-tree.helpers";
import type {
  AssetPickerOptions,
  EditorOptions,
  EditorState,
  InspectorContext,
  ResolvedEditorOptions,
  ResolvedPanelMount,
  SaveElementAsComponentOptions,
  SaveElementAsLayoutOptions,
} from "../../modules/editor/editor.types";
import type { ElementCategory } from "../../modules/element/index";
import { normalizeEditorOptions } from "./editor-options";
import {
  LEFT_PANEL_PREFERENCE_KEYS,
  loadEditorUiPreferences,
  panelPreferenceKeyFromPanelId,
  resolvePanelIdForPreference,
  saveEditorUiPreferences,
} from "./editor-runtime-preferences.helpers";
import type {
  EditorPanelPreferenceKey,
  EditorUiPreferences,
} from "../../modules/editor/runtime-preferences.types";
import type {
  BlockInsertOptions,
  BlockLibrary,
} from "../../modules/block/index";
import { BlockControllers } from "../block/block.controllers";
import {
  EDITOR_PANEL_ATTR,
  type EditorPanel,
  type EditorPanelInput,
  type EditorPanelLayout,
  type EditorPanelState,
  type PanelToolbarBuiltinAction,
  type PanelZone,
} from "../../modules/panel/index";
import { RouteControllers } from "../route/route.controllers";
import {
  findRouteInTree,
  moveRoute,
  type RouteInsertPosition,
} from "../route/route-tree.helpers";
import { NavigationControllers } from "../navigation/navigation.controllers";
import {
  findNavigationItem,
  moveNavigationItem,
  type NavInsertPosition,
} from "../navigation/nav-tree.helpers";
import { PanelControllers } from "../panel/panel.controllers";
import {
  PageListController,
  type PageListMountResult,
} from "../panel/page-list.controllers";
import {
  InspectorController,
  type InspectorMountResult,
} from "../panel/inspector.controllers";
import {
  ThemePropertiesController,
  type ThemePropertiesMountResult,
} from "../panel/theme-properties.controllers";
import {
  extractElementFromTree,
  findElementInTree,
  getElementId,
  insertElementRelative,
  moveElementInTree,
  removeElementFromTree,
  replaceElementInTree,
  updateElementInTree,
  type ElementMovePosition,
} from "./element-tree";
import {
  buildLayoutFromElement,
  cloneElementForTemplate,
  suggestElementDisplayName,
} from "./element-clone.helpers";
import { ElementSchemaController } from "../html/element-schema.controllers";
import {
  HtmlImportError,
  parseHtmlToComponentTree,
} from "../html/html-deserializer.helpers";
import { StylesheetRuntimeController } from "../stylesheet/stylesheet-runtime.controllers";
import {
  encodeCssAsDataUrl,
  elementTreeHasClassAttributes,
  evaluateCssImport,
  htmlSourceHasClassAttributes,
} from "../stylesheet/tailwind-import.helpers";
import { ScriptRuntimeController } from "../script/script-runtime.controllers";
import { ElementStyleController } from "../html/element-style.controllers";
import {
  CanvasSelectionController,
  type CanvasSelectionMountResult,
} from "../canvas/canvas-selection.controllers";
import {
  CanvasReorderController,
  type CanvasReorderMountResult,
} from "../canvas/canvas-reorder.controllers";
import {
  CanvasResizeController,
  type CanvasResizeMountResult,
} from "../canvas/canvas-resize.controllers";
import {
  CanvasViewportController,
  type CanvasViewportMountResult,
  type CanvasViewportPreset,
} from "../canvas/canvas-viewport.controllers";
import {
  BlocksController,
  type BlocksMountResult,
} from "../panel/blocks.controllers";
import {
  CANVAS_DROP_ZONE_ID,
  DragDropDomBridge,
} from "../dragdrop/dragdrop.dom";
import {
  PanelToolbarController,
  type PanelToolbarMountResult,
} from "../panel/panel-toolbar.controllers";
import {
  ModalController,
  PAGE_CREATE_MODAL,
  PAGE_DELETE_MODAL,
  PAGE_EDIT_MODAL,
  PAGE_FOLDER_CREATE_MODAL,
  PAGE_FOLDER_DELETE_MODAL,
  PAGE_FOLDER_EDIT_MODAL,
  ASSET_EDIT_MODAL,
  ASSET_DELETE_MODAL,
  LAYOUT_CREATE_MODAL,
  LAYOUT_DELETE_MODAL,
  ROUTE_CREATE_MODAL,
  ROUTE_EDIT_MODAL,
  ROUTE_DELETE_MODAL,
  NAVIGATION_CREATE_MODAL,
  NAV_ITEM_MODAL,
  COMPONENT_CREATE_MODAL,
  COMPONENT_HTML_IMPORT_MODAL,
  SAVE_AS_COMPONENT_MODAL,
  SAVE_AS_LAYOUT_MODAL,
  API_ENDPOINT_CREATE_MODAL,
  API_ENDPOINT_EDIT_MODAL,
  THEME_FAMILY_CREATE_MODAL,
} from "../ui/modal/index";
import {
  buildDefaultPanelLayout,
  getLeftRailGroups,
} from "../panel/panel-layout.builder";
import {
  AssetLibraryController,
  openAssetPickerOverlay,
  type AssetLibraryMountResult,
} from "../panel/asset-library.controllers";
import {
  createElementFromAsset,
  getAssetTypesForMediaTag,
  getMediaAttributeForTag,
  resolveAssetUrl,
  shouldPromptMediaAsset,
} from "../asset/media-asset.helpers";
import {
  LayoutListController,
  type LayoutListMountResult,
} from "../panel/layout-list.controllers";
import {
  createLayoutFromTemplate,
} from "../panel/layout-editor.controllers";
import {
  RouteListController,
  type RouteListMountResult,
} from "../panel/route-list.controllers";
import {
  removePageDependents,
  syncAllPagesDependents,
  syncPageDependents,
  uniquifyPageRoutePath,
} from "./page-sync.helpers";
import {
  NavigationListController,
  type NavigationListMountResult,
} from "../panel/navigation-list.controllers";
import {
  ComponentListController,
  type ComponentListMountResult,
} from "../panel/component-list.controllers";
import {
  findElementInComponent,
  getComponentOrThrow,
  componentRootHasEditorIds,
} from "../component/component-edit.helpers";
import { syncComponentInstancesInProject } from "../component/component-instance-sync.helpers";
import {
  collectLayoutGroups,
  resolveLayoutGroupChoice,
  withLayoutGroupField,
} from "../../modules/layout/layout-group.helpers";
import {
  collectSlotsFromStructure,
  countPagesUsingLayout,
  findElementInLayout,
  getLayoutFromProject,
} from "../layout/layout-edit.helpers";
import {
  ApiEndpointsController,
  addApiEndpoint,
  ensureProjectApi,
  type ApiEndpointsMountResult,
} from "../panel/api-endpoints.controllers";
import {
  CodeEditorController,
  type CodeEditorMountResult,
} from "../panel/code-editor.controllers";
import { TopBarController, type TopBarMountResult } from "../panel/top-bar.controllers";
import { ProjectSettingsController } from "../panel/project-settings.controllers";
import { PersistenceSettingsController } from "../panel/persistence-settings.controllers";
import { EditorUiSettingsController } from "../panel/editor-ui-settings.controllers";
import { ValidationResultsController } from "../panel/validation-results.controllers";
import {
  ExtensionsPanelController,
  type ExtensionsPanelMountResult,
} from "../panel/extensions.controllers";
import {
  OnboardingWizardController,
  projectNeedsOnboarding,
  dismissOnboardingThisSession,
  isOnboardingDismissedThisSession,
  isOnboardingDone,
  markOnboardingDone,
  getOnboardingWizardLifecycle,
  setOnboardingWizardLifecycle,
} from "../onboarding/index";
import {
  exportUiKitFromProject,
  installExtensionIntoHost,
  listInstalledExtensions,
  parseExtensionPackage,
  packExtensionToWmkit,
  downloadWmkitBytes,
  setExtensionEnabledOnHost,
  uninstallExtensionFromHost,
  purgeOrphanExtensionsOnHost,
  activateExtensionPackage,
  deactivateExtensionRuntime,
  deactivateAllExtensionRuntimes,
  migrateProjectExtensions,
  seedDemoUiKitRegistry,
  applyExtensionContributions,
  clearExtensionContributions,
  listAllExtensionBlocks,
  activateSandboxedPlugin,
  terminateSandbox,
  verifyExtensionIntegrity,
  createHttpExtensionRegistry,
  setExtensionRegistryClient,
  publishExtensionToHttpRegistry,
  setExtensionTelemetrySink,
  filterOutDisabledExtensionContent,
  collectDisabledExtensionIds,
} from "../extension/index";
import type {
  ExtensionExportOptions,
  ExtensionInstallOptions,
  ExtensionInstallResult,
  ExtensionPackage,
  ExtensionSource,
  ExtensionUninstallOptions,
  InstalledExtension,
} from "../../modules/extension/index";
import { ZONE_RAIL_BTN_CLASS } from "../panel/panel-zone-rail.controllers";
import {
  loadPersistencePreferences,
  loadProjectFromDatabase,
  resolveInitialProject,
  testPersistenceConnection,
  validateDatabaseConfig,
} from "./project-persistence.helpers";
import { downloadStaticSiteZip, countEmbeddedApiEndpoints } from "./static-site-export.helpers";
import { createSimulatorHost } from "./editor-preview-host.helpers";
import { prepareProjectForStaticExport } from "./editor-export.helpers";
import {
  parseAndValidateImportedProject,
  persistExportedProject,
} from "./editor-persistence.helpers";
import {
  claimEditorContainer,
  releaseEditorContainer,
} from "./editor-instance-registry.helpers";
import {
  resolveEnterComponentEdit,
  resolveEnterLayoutEdit,
  resolveExitComponentEdit,
  resolveExitLayoutEdit,
} from "./editor-page-ops.helpers";
import {
  highlightCanvasElement as highlightCanvasElementDom,
  isCanvasInteractionBlocked as computeCanvasInteractionBlocked,
  resolveElementDomId as resolveElementDomIdFromAttrs,
  resolveSelectionAfterRender,
} from "./editor-selection-sync.helpers";
import {
  appendPageToProject,
  createFolderId,
  createPageId,
} from "./editor-project-ops.helpers";

import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";
import { ComponentDataRuntimeController } from "../api/component-data-runtime.controllers";
import { inferApiFieldPaths } from "../api/api-schema.helpers";
import {
  CONTENT_API_SCHEMA_ATTR,
  findPageApiContainerContext,
  parseSchemaFieldPaths,
  serializeSchemaFieldPaths,
  type PageApiContainerContext,
} from "../api/page-api-container.helpers";
import {
  CONTENT_API_ENDPOINT_ATTR,
  CONTENT_API_FIELD_ATTR,
} from "../api/content-api-runtime.controllers";
import {
  COMPONENT_API_ENDPOINT_ATTR,
  resolveComponentBindingContext,
  stripLegacyElementApiBindings,
  type ComponentBindingContext,
} from "../component/component-bind.helpers";
import {
  deleteAssetBlob,
  hydrateProjectAssets,
  projectNeedsAssetHydration,
} from "./project-asset-blob-storage.helpers";
import {
  EDITOR_PANEL_BODY_CLASS,
  EDITOR_ROOT_CLASS,
  PanelShell,
  resolvePanelSelector,
} from "../panel/panel.shell";
import { PanelZoneRail, ZONE_RAIL_PANEL_CLASS } from "../panel/panel-zone-rail.controllers";
import { CanvasEmptyStateController } from "../canvas/canvas-empty-state.controllers";
import { CanvasApiBindBadgesController } from "../canvas/canvas-api-bind-badges.controllers";
import type { StyleEditPreset } from "../html/responsive-style.helpers";
import { viewportToStyleEditPreset } from "../html/responsive-style.helpers";
import { applyEffectiveStylesToContainer } from "../html/responsive-style-canvas.helpers";
import type { StyleBindResolveContext } from "../html/style-bind-runtime.helpers";
import { DomLayersListController } from "../panel/dom-layers-list.controllers";
import {
  SimulatorController,
} from "../simulator/index";
import { EditorKeyboardController } from "./editor-keyboard.controllers";
import { EditorClipboardController } from "./editor-clipboard.helpers";
import { ToastController } from "../ui/toast.controllers";
import { getMessages, loadStoredLocale, saveStoredLocale, type Locale } from "../../i18n";
export type {
  BlockManagerBlockInput,
  EditorBlocksOptions,
  EditorFeaturesOptions,
  EditorOptions,
  EditorPagesPanelOptions,
  EditorUiOptions,
  EditorAssetsPanelOptions,
  EditorLayoutsPanelOptions,
  EditorRoutesPanelOptions,
  EditorNavigationsPanelOptions,
  EditorComponentsPanelOptions,
  EditorTopBarOptions,
  InspectorContext,
  InspectorContextType,
  AssetPickerOptions,
  PanelMountOptions,
  EditorState,
} from "../../modules/editor/editor.types";

export class Editor {
  private readonly eventEmitter = new EventEmitter();
  private readonly options: ResolvedEditorOptions;
  private readonly factoryRegistry = new FactoryRegistry();
  private project: ProjectSchema;
  private state: EditorState = { isDirty: false };
  private rootContainer: HTMLElement;
  private canvasPanelHost!: HTMLElement;
  private canvasContainer!: HTMLElement;
  private canvasViewportMount?: CanvasViewportMountResult;
  private codeEditorMount?: CodeEditorMountResult;
  private autoSaveTimer?: number;
  private history: ProjectSchema[] = [];
  private historyIndex = -1;
  private dragDropState: DragDropState = {
    isDragging: false,
    draggedElement: null,
    draggedElementId: null,
    dropTarget: null,
    dropZoneId: null,
    isValidDrop: false,
  };
  private dropZones: Map<ID, DropZone> = new Map();
  private panelLayout: EditorPanelLayout;
  private panelState: EditorPanelState;
  private autoMounted: HTMLElement[] = [];
  private addedRootClass = false;
  private pageListMount?: PageListMountResult;
  private pageCreateTargetFolderId?: ID;
  /** Sayfalar tree — seçili klasör (toolbar ekleme hedefi) */
  private selectedPageFolderId?: ID;
  private pageFolderCreateTargetId?: ID;
  private inspectorMount?: InspectorMountResult;
  private themeMount?: ThemePropertiesMountResult;
  private blocksMount?: BlocksMountResult;
  private blockLibrary: BlockLibrary = {};
  private dragDropDomCleanup?: () => void;
  private draggedBlockId: ID | null = null;
  private canvasSelectionMount?: CanvasSelectionMountResult;
  private canvasReorderMount?: CanvasReorderMountResult;
  private canvasResizeMount?: CanvasResizeMountResult;
  private toolbarMounts: PanelToolbarMountResult[] = [];
  private customToolbarHandlers = new Map<ID, Map<ID, () => void>>();
  private activeModalClose?: () => void;
  private themeSystemCleanup?: () => void;
  private leftRailMount?: { setActive: (panelId: ID) => void; destroy: () => void };
  private rightRailMount?: { setActive: (panelId: ID) => void; destroy: () => void };
  private topBarMount?: TopBarMountResult;
  private assetsMount?: AssetLibraryMountResult;
  private layoutsMount?: LayoutListMountResult;
  private layoutEditorMount?: { destroy(): void };
  private routesMount?: RouteListMountResult;
  private navigationsMount?: NavigationListMountResult;
  private componentsMount?: ComponentListMountResult;
  private apiMount?: ApiEndpointsMountResult;
  private extensionsMount?: ExtensionsPanelMountResult;
  private bootExtensionPackages = new Map<string, ExtensionPackage>();
  private domLayersMount?: ReturnType<typeof DomLayersListController.mount>;
  private canvasEmptyMount?: ReturnType<typeof CanvasEmptyStateController.mount>;
  private apiBindBadgesMount?: ReturnType<typeof CanvasApiBindBadgesController.mount>;
  private keyboardMount?: ReturnType<typeof EditorKeyboardController.mount>;
  private editorChromeDark = false;
  private selectedAssetId?: ID;
  private selectedRouteId?: ID;
  private selectedLayoutId?: ID;
  private selectedNavigationId?: ID;
  private selectedComponentId?: ID;
  /** Bileşen ağacında son odaklanan klasör/bölüm (yeni component formu için) */
  private focusedComponentSection?: string;
  private leftPanelBeforeEditMode?: ID;
  private assetPickerClose?: () => void;
  private settingsOverlayClose?: () => void;
  private onboardingWizardClose?: () => void;
  /** Bu Editor örneğinde sihirbaz bir kez ele alındı (açıldı / gerekmedi) */
  private onboardingHandled = false;
  private destroyed = false;
  private previewOverlayClose?: () => void;
  private styleEditPreset: StyleEditPreset = "base";
  private topBarKeyDownHandler?: (event: KeyboardEvent) => void;
  private lastSaveError?: string;
  private uiPreferences: EditorUiPreferences;
  /** DB backend açıkken seed→DB overwrite yarışını engeller */
  private databaseBootstrapPending = false;

  constructor(options: EditorOptions) {
    this.uiPreferences = loadEditorUiPreferences();
    this.options = normalizeEditorOptions(options);
    const initialProject =
      resolveInitialProject(this.options.project) ?? this.options.project;
    this.project = this.prepareProject(initialProject);
    void this.hydratePersistedAssetBlobs();
    this.rootContainer = this.resolveContainer(this.options.container);
    claimEditorContainer(this.rootContainer, this);
    this.panelLayout = this.initializePanelLayout();
    this.mountPanelShell();
    this.panelState = PanelControllers.createState(this.panelLayout);
    this.state = { isDirty: false, panels: this.panelState };

    if (this.options.ui.enabled) {
      this.mountTopBar();
      this.mountLeftPanelRail();
      this.mountRightPanelRail();
      this.mountPanelToolbars();
      this.mountPageList();
      this.mountInspector();
      this.mountThemePanel();
      this.mountBlocks();
      this.mountAssets();
      this.mountLayouts();
      this.mountRoutes();
      this.mountNavigations();
      this.mountComponents();
      this.mountApiPanel();
      this.mountExtensionsPanel();
      this.bindPanelSyncEvents();
    }

    this.mountCanvasEmptyState();
    this.mountEditorKeyboard();

    this.mountCanvasSelection();
    this.mountCanvasReorder();
    this.mountCanvasResize();
    this.applyTheme();
    this.mountThemeSystemWatcher();
    this.bootstrapHostExtensions();

    if (this.options.features.autoSave) {
      this.startAutoSave();
    }

    syncAllPagesDependents(this);
    this.routesMount?.update();
    this.navigationsMount?.update();

    if (this.options.features.history) {
      this.saveToHistory();
    }

    this.emit('editor:initialized', { editor: this });
    ElementStyleController.setClassStyleCssResolver((element) =>
      this.collectStylesheetCssForStylePanel(element),
    );
    const prefs = loadPersistencePreferences();
    if (prefs.backend === "database" && prefs.database?.apiUrl) {
      this.databaseBootstrapPending = true;
    }
    void this.tryLoadFromDatabaseIfConfigured().finally(() => {
      if (this.destroyed) return;
      if (this.databaseBootstrapPending) {
        this.databaseBootstrapPending = false;
        if (!this.state.currentPage) {
          const pages = this.project.pages ?? [];
          if (pages.length > 0) this.renderPage(pages[0]!.id);
        }
      }
      // StrictMode: destroy→create aynı frame’de olabilsin diye bir tick bekle
      window.setTimeout(() => {
        if (this.destroyed) return;
        this.maybeOpenOnboardingWizard();
      }, 0);
    });
    this.syncPanelDomFromPreferences();
  }

  private async hydratePersistedAssetBlobs(): Promise<void> {
    const prefs = loadPersistencePreferences();
    if (prefs.backend !== "localStorage") return;
    if (!projectNeedsAssetHydration(this.project)) return;

    const pagesBefore = this.project.pages?.length ?? 0;

    try {
      const hydrated = await hydrateProjectAssets(
        this.project,
        prefs.localStorageKey,
      );
      // Onboarding sonrası yeni sayfaların üzerine eski snapshot binmesin
      const pagesAfter = hydrated.pages?.length ?? 0;
      if (pagesBefore > 0 && pagesAfter < pagesBefore) {
        console.warn(
          "[Editor] Asset hydrate atlandı — güncel sayfa sayısı daha fazla.",
        );
        return;
      }
      this.project = this.prepareProject(hydrated);
      this.applyRuntimeStylesToCanvas();
      this.assetsMount?.update();
      this.refreshCurrentPageCanvas();
    } catch (error) {
      console.warn("[Editor] Kayıtlı asset verileri yüklenemedi:", error);
    }
  }

  private toastError(message: string): void {
    ToastController.error(this.rootContainer.ownerDocument, message);
  }

  private toastSuccess(message: string): void {
    ToastController.success(this.rootContainer.ownerDocument, message);
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message.trim()) return error.message;
    if (typeof error === "string" && error.trim()) return error;
    return fallback;
  }

  private async tryLoadFromDatabaseIfConfigured(): Promise<void> {
    const prefs = loadPersistencePreferences();
    if (prefs.backend !== "database" || !prefs.database?.apiUrl) {
      return;
    }

    const validationError = validateDatabaseConfig(prefs.database);
    if (validationError) {
      this.toastError(getMessages().toast.dbLoadFailedDetail(validationError));
      return;
    }

    try {
      const loaded = await loadProjectFromDatabase(prefs.database);
      if (!loaded) return;
      this.applyExternalProject(loaded);
      this.toastSuccess(getMessages().toast.dbLoaded);
    } catch (error) {
      console.warn("[Editor] Veritabanından proje yüklenemedi:", error);
      this.toastError(
        getMessages().toast.dbLoadFailedDetail(
          this.errorMessage(error, getMessages().toast.dbLoadFailed),
        ),
      );
    }
  }

  /** Sayfa yoksa (veya proje adı boşsa) ilk açılış sihirbazını aç */
  private maybeOpenOnboardingWizard(): void {
    if (this.destroyed) return;
    if (!this.options.features.onboarding) return;
    if (!this.options.ui.enabled) return;
    if (this.onboardingHandled) return;

    // Sayfalar varken tamamlanmış say
    if (!projectNeedsOnboarding(this.project)) {
      this.onboardingHandled = true;
      markOnboardingDone();
      setOnboardingWizardLifecycle("done");
      return;
    }

    // Daha önce tamamlandı ama proje boş kaldıysa bayrağı temizle
    if (isOnboardingDone() || getOnboardingWizardLifecycle() === "done") {
      // Tutarsız durum: done + pages yok → yeniden göster
      // (eski oturum yarışı). Kullanıcı bilerek "daha sonra" dediyse session dismiss yeter.
      if (isOnboardingDismissedThisSession()) {
        this.onboardingHandled = true;
        return;
      }
      // done bayrağını düşür, sihirbazı bir kez daha göster
      setOnboardingWizardLifecycle("idle");
    }

    if (isOnboardingDismissedThisSession()) {
      this.onboardingHandled = true;
      return;
    }

    this.onboardingHandled = true;
    const handle = OnboardingWizardController.open({
      container: this.rootContainer,
      initialProjectName: this.project.metadata.name,
      onDismiss: () => {
        dismissOnboardingThisSession();
        this.onboardingWizardClose = undefined;
      },
      onComplete: (values) => {
        markOnboardingDone();
        setOnboardingWizardLifecycle("done");
        this.onboardingWizardClose = undefined;
        this.updateMetadata({ name: values.projectName });

        if (!(this.project.pages?.length)) {
          const id = createPageId();
          const page = PageControllers.create(
            id,
            values.pageName,
            values.pageTitle,
            values.pageRoute as Path,
            [
              {
                tag: "div",
                content: values.pageTitle,
                attributes: { class: "p-4" },
              },
            ],
          );
          this.addPage(page);
          this.renderPage(id);
        }

        void persistExportedProject(this.exportProject(), false).catch(
          (error) => {
            console.warn("[Editor] Onboarding kaydı başarısız:", error);
            void this.saveProject().catch(() => undefined);
          },
        );
      },
    });
    this.onboardingWizardClose = handle.close;
  }

  private applyExternalProject(project: ProjectSchema): void {
    this.importProject(project);
    const pages = this.project.pages ?? [];
    const currentExists = pages.some(
      (page) => page.id === this.state.currentPage,
    );
    if (!currentExists && pages.length > 0) {
      this.renderPage(pages[0]!.id);
    } else {
      this.refreshCurrentPageCanvas();
    }
    this.syncPageList();
    this.routesMount?.update();
    this.navigationsMount?.update();
    this.assetsMount?.update();
    this.layoutsMount?.update();
    this.componentsMount?.update();
    this.apiMount?.update();
    if (this.options.features.history) {
      this.clearHistory();
      this.saveToHistory();
    }
    this.markSaved();
  }

  /**
   * Proje şemasını döndürür
   */
  getProject(): Readonly<ProjectSchema> {
    return this.cloneProject(this.project);
  }

  listExtensions(): readonly InstalledExtension[] {
    return listInstalledExtensions(this.project);
  }

  /** Kurulu olmayan eklentilere ait yetim bileşen/layout/tema içeriğini temizler */
  purgeOrphanExtensions(): boolean {
    const { changed } = purgeOrphanExtensionsOnHost({
      getProject: () => this.project,
      commitProject: (next) => this.commitProject(next),
      afterContentChanged: () => {
        this.syncBlocksFromProject();
        this.componentsMount?.update(this.project.components ?? []);
        this.layoutsMount?.update();
        this.assetsMount?.update();
        this.themeMount?.refresh();
        this.extensionsMount?.refresh();
      },
    });
    return changed;
  }

  installExtension(
    pkg: ExtensionPackage,
    options: ExtensionInstallOptions = {},
  ): ExtensionInstallResult {
    const wasInstalled = this.listExtensions().some(
      (e) => e.id === pkg.manifest.id,
    );
    const result = installExtensionIntoHost(
      {
        getProject: () => this.project,
        commitProject: (next) => this.commitProject(next),
        afterContentChanged: () => {
          this.syncBlocksFromProject();
          this.componentsMount?.update();
          this.layoutsMount?.update();
          this.assetsMount?.update();
          this.themeMount?.refresh();
          this.extensionsMount?.refresh();
          this.applyTheme();
        },
      },
      pkg,
      options,
    );

    if (result.ok) {
      this.bootExtensionPackages.set(pkg.manifest.id, pkg);
      const installed = this.listExtensions().find(
        (e) => e.id === pkg.manifest.id,
      );
      if (installed?.enabled) {
        void this.activateInstalledExtension(pkg);
      }
      this.emit(wasInstalled ? "extension:updated" : "extension:installed", {
        extensionId: pkg.manifest.id,
        version: pkg.manifest.version,
        result,
      });
    } else {
      this.emit("extension:failed", {
        extensionId: pkg.manifest.id,
        errors: result.errors,
      });
    }

    return result;
  }

  async installExtensionFromFile(
    file: File,
    options?: ExtensionInstallOptions,
  ): Promise<ExtensionInstallResult> {
    const pkg = await parseExtensionPackage(file);
    return this.installExtension(pkg, { ...options, source: "file" });
  }

  uninstallExtension(
    extensionId: string,
    options: ExtensionUninstallOptions = {},
  ): { ok: boolean; errors: string[] } {
    clearExtensionContributions(
      extensionId,
      this.extensionContributionHost(),
    );
    terminateSandbox(extensionId);
    void deactivateExtensionRuntime(extensionId);
    this.bootExtensionPackages.delete(extensionId);
    const beforeIds = new Set(
      (this.project.components ?? []).map((c) => String(c.id)),
    );
    const result = uninstallExtensionFromHost(
      {
        getProject: () => this.project,
        commitProject: (next) => this.commitProject(next),
        afterContentChanged: () => {
          this.syncBlocksFromProject();
          this.componentsMount?.update();
          this.layoutsMount?.update();
          this.assetsMount?.update();
          this.themeMount?.refresh();
          this.extensionsMount?.refresh();
        },
      },
      extensionId,
      options,
    );
    if (result.ok) {
      const removedComponents = [...beforeIds].filter(
        (id) => !(this.project.components ?? []).some((c) => String(c.id) === id),
      );
      for (const id of removedComponents) {
        this.emit("component:deleted", { componentId: id });
      }
      this.emit("extension:uninstalled", { extensionId });
      // Panel cache’leri kesin tazelensin
      this.syncBlocksFromProject();
      this.componentsMount?.update(this.project.components ?? []);
      this.layoutsMount?.update();
      this.extensionsMount?.refresh();
    }
    return result;
  }

  setExtensionEnabled(
    extensionId: string,
    enabled: boolean,
  ): { ok: boolean; errors: string[] } {
    const result = setExtensionEnabledOnHost(
      {
        getProject: () => this.project,
        commitProject: (next) => this.commitProject(next),
      },
      extensionId,
      enabled,
    );
    if (result.ok) {
      const pkg = this.bootExtensionPackages.get(extensionId);
      if (enabled && pkg) {
        void this.activateInstalledExtension(pkg);
      } else {
        clearExtensionContributions(
          extensionId,
          this.extensionContributionHost(),
        );
        void deactivateExtensionRuntime(extensionId);
      }
      this.syncUiAfterExtensionEnabledChange(extensionId, enabled);
      this.emit(enabled ? "extension:enabled" : "extension:disabled", {
        extensionId,
      });
    }
    return result;
  }

  /** Devre dışı eklenti UI'sını panellerden gizle / geri getir */
  private syncUiAfterExtensionEnabledChange(
    extensionId: string,
    enabled: boolean,
  ): void {
    if (!enabled) {
      this.clearSelectionOwnedByExtension(extensionId);
      this.ensureActiveThemeNotFromDisabledExtensions();
    }

    this.syncBlocksFromProject();
    this.componentsMount?.update(
      filterOutDisabledExtensionContent(
        this.project.components,
        this.project,
      ),
      this.selectedComponentId,
    );
    this.layoutsMount?.update(
      filterOutDisabledExtensionContent(this.project.layouts, this.project),
      this.selectedLayoutId,
    );
    this.assetsMount?.update(
      filterOutDisabledExtensionContent(this.project.assets, this.project),
    );
    this.themeMount?.refresh();
    this.applyRuntimeStylesToCanvas();
    this.extensionsMount?.refresh();
  }

  private clearSelectionOwnedByExtension(extensionId: string): void {
    const owns = (item?: { readonly extensionId?: string } | null) =>
      item?.extensionId === extensionId;

    if (
      this.state.componentEditMode &&
      owns(
        this.project.components?.find(
          (c) => c.id === this.state.componentEditMode,
        ),
      )
    ) {
      this.exitComponentEditMode();
    }

    if (
      this.selectedComponentId &&
      owns(
        this.project.components?.find((c) => c.id === this.selectedComponentId),
      )
    ) {
      this.selectedComponentId = undefined;
    }

    if (
      this.selectedLayoutId &&
      owns(this.project.layouts?.find((l) => l.id === this.selectedLayoutId))
    ) {
      this.selectedLayoutId = undefined;
    }
  }

  private ensureActiveThemeNotFromDisabledExtensions(): void {
    const disabled = collectDisabledExtensionIds(this.project);
    const active = ThemeLibraryController.getActiveTheme(this.project);
    if (!active?.extensionId || !disabled.has(active.extensionId)) return;

    const fallback = ThemeLibraryController.getThemes(this.project).find(
      (theme) =>
        !theme.extensionId || !disabled.has(theme.extensionId),
    );
    if (fallback && fallback.id !== active.id) {
      this.setActiveTheme(fallback.id);
    }
  }

  exportUiKit(options: ExtensionExportOptions): ExtensionPackage {
    return exportUiKitFromProject(this.project, options);
  }

  downloadUiKit(options: ExtensionExportOptions): void {
    const pkg = this.exportUiKit(options);
    const bytes = packExtensionToWmkit(pkg);
    downloadWmkitBytes(
      bytes,
      `${pkg.manifest.id}.wmkit`,
      this.rootContainer.ownerDocument,
    );
  }

  /** Sayfa oluşturulunca route / menü otomatik senkronu açık mı */
  isPageSyncEnabled(): boolean {
    if (!this.options.ui.enabled) return false;
    return this.options.ui.routes?.syncWithPages ?? true;
  }

  /**
   * Mevcut editör durumunu döndürür
   */
  getState(): Readonly<EditorState> {
    return { ...this.state };
  }

  setInspectorContext(context?: InspectorContext): void {
    this.updateState({
      inspectorContext: context,
      selectedElement: context?.type === "element" ? context.id : this.state.selectedElement,
    });
    if (context && context.type !== "apiEndpoint") {
      this.rightRailMount?.setActive("properties");
    }
    this.inspectorMount?.refresh();
    this.emit("inspector:context", { context });
  }

  enterLayoutEditMode(layoutId: ID): void {
    const cleared = resolveEnterLayoutEdit(
      {
        componentEditMode: this.state.componentEditMode,
        layoutEditMode: this.state.layoutEditMode,
      },
      layoutId,
    );
    if (this.state.componentEditMode) {
      this.exitComponentEditMode();
    }

    const layout = this.project.layouts?.find((entry) => entry.id === layoutId);
    if (!layout) return;

    let structure = layout.structure;
    const idResult = ensureLayoutStructureEditorIds(structure, layoutId);
    if (idResult.changed) {
      structure = idResult.structure;
      this.updateLayout(layoutId, { structure });
    }

    this.updateState({
      layoutEditMode: cleared.layoutEditMode,
      componentEditMode: cleared.componentEditMode,
      selectedElement: undefined,
      inspectorContext: { type: "layout", id: layoutId },
    });

    this.renderLayoutCanvas(layoutId);
    this.topBarMount?.updateLayoutModeBanner(layout.name);
    this.selectedLayoutId = layoutId;
    this.layoutsMount?.update(undefined, layoutId);
    this.prepareEditWorkspaceWithBlocksPanel();
    this.inspectorMount?.refresh();
    this.canvasEmptyMount?.refresh();
    this.emit("layout:edit-started", { layoutId, layout });
  }

  exitLayoutEditMode(): void {
    const layoutId = this.state.layoutEditMode;
    if (!layoutId) return;

    const layout = this.project.layouts?.find((entry) => entry.id === layoutId);
    if (layout) {
      const stripped = cloneElementForTemplate(layout.structure);
      const slots = collectSlotsFromStructure(stripped);
      this.updateLayout(layoutId, { structure: stripped, slots });
    }

    const affectedPageCount = this.propagateLayoutToPages(layoutId);

    this.updateState({
      layoutEditMode: undefined,
      selectedElement: undefined,
      inspectorContext: undefined,
    });

    this.topBarMount?.updateLayoutModeBanner();
    // Bloklar’da kalmasın — Layout sekmesine dön (Bileşenler ile aynı)
    this.leftPanelBeforeEditMode = undefined;
    this.activateLeftPanel(this.resolveLayoutsPanelId());
    this.selectedLayoutId = layoutId;
    this.layoutsMount?.update(this.project.layouts ?? [], layoutId);

    const pageId = this.state.currentPage;
    if (pageId) {
      this.renderPage(pageId);
    }
    this.inspectorMount?.refresh();
    this.canvasEmptyMount?.refresh();
    this.emit("layout:edit-ended", { layoutId, affectedPageCount });
  }

  /**
   * Component içeriğini canvas üzerinde düzenleme moduna geçer
   */
  enterComponentEditMode(componentId: ID): void {
    const cleared = resolveEnterComponentEdit(
      {
        componentEditMode: this.state.componentEditMode,
        layoutEditMode: this.state.layoutEditMode,
      },
      componentId,
    );
    if (this.state.layoutEditMode) {
      this.exitLayoutEditMode();
    }

    const component = this.project.components?.find((entry) => entry.id === componentId);
    if (!component) return;

    let element = component.element;
    if (!componentRootHasEditorIds(component)) {
      element = BlockControllers.prepareElementForEditor(
        element,
        `ced-${componentId}` as ID,
        componentId,
      );
      this.updateComponent(componentId, { element });
    }

    this.updateState({
      componentEditMode: cleared.componentEditMode,
      layoutEditMode: cleared.layoutEditMode,
      selectedElement: undefined,
      inspectorContext: { type: "component", id: componentId },
    });

    this.renderComponentCanvas(componentId);
    this.topBarMount?.updateLayoutModeBanner(undefined, component.name);
    this.selectedComponentId = componentId;
    this.componentsMount?.update(undefined, componentId);
    this.prepareEditWorkspaceWithBlocksPanel();
    this.inspectorMount?.refresh();
    this.canvasEmptyMount?.refresh();
    this.emit("component:edit-started", { componentId, component });
  }

  /**
   * Component düzenleme modundan çıkar; içeriği kaydeder, Bileşenler sekmesine döner, projeyi persist eder
   */
  exitComponentEditMode(): void {
    const componentId = this.state.componentEditMode;
    if (!componentId) return;

    const component = this.project.components?.find((entry) => entry.id === componentId);
    if (component) {
      const stripped = cloneElementForTemplate(component.element);
      this.updateComponent(componentId, { element: stripped });
    }

    const syncedCount = this.propagateComponentInstances(componentId);

    this.updateState({
      componentEditMode: undefined,
      selectedElement: undefined,
      inspectorContext: undefined,
    });

    this.topBarMount?.updateLayoutModeBanner();
    // Bloklar’da kalmasın — Bileşenler sekmesine dön
    this.leftPanelBeforeEditMode = undefined;
    this.activateLeftPanel(this.resolveComponentsPanelId());
    this.selectedComponentId = componentId;
    this.componentsMount?.update(
      this.project.components ?? [],
      componentId,
    );

    const pageId = this.state.currentPage;
    if (pageId) {
      this.renderPage(pageId);
    }
    this.inspectorMount?.refresh();
    this.canvasEmptyMount?.refresh();
    this.emit("component:edit-ended", { componentId, syncedInstanceCount: syncedCount });

    void this.saveProject().catch((error) => {
      this.toastError(
        getMessages().toast.saveFailedDetail(
          this.errorMessage(error, getMessages().toast.saveFailed),
        ),
      );
    });
  }

  /**
   * Master component güncellendiğinde sayfa ve layout'lardaki bağlı örnekleri senkronize eder.
   */
  private propagateComponentInstances(componentId: ID): number {
    const component = this.project.components?.find((entry) => entry.id === componentId);
    if (!component) return 0;

    const { pages, layouts, syncedCount } = syncComponentInstancesInProject(
      this.project.pages,
      this.project.layouts,
      componentId,
      component,
    );

    if (syncedCount === 0) return 0;

    this.commitProject({
      ...this.project,
      pages: [...pages],
      layouts: [...layouts],
    });

    this.emit("component:instances-synced", { componentId, count: syncedCount });
    return syncedCount;
  }

  /**
   * Layout master güncellendiğinde bu layout'u kullanan sayfaları yeniden oluşturur.
   */
  private propagateLayoutToPages(layoutId: ID): number {
    const count = countPagesUsingLayout(this.project, layoutId, resolvePageLayoutId);
    if (count > 0) {
      this.emit("layout:pages-synced", { layoutId, count });
    }
    return count;
  }

  renderLayoutCanvas(layoutId: ID): void {
    const layout = this.project.layouts?.find((entry) => entry.id === layoutId);
    if (!layout) return;

    JsonConverter.renderAll([layout.structure], this.canvasContainer);
    this.syncSelectedElementAfterLayoutRender(layout);
    this.canvasSelectionMount?.refreshHighlight();
    this.canvasResizeMount?.refresh();
    this.syncCodeEditorFromModel();
    this.canvasEmptyMount?.refresh();
    this.emit("layout:canvas-rendered", { layoutId, layout });
  }

  private commitLayoutStructure(
    layoutId: ID,
    structure: HTMLElementTypes,
    createdElement?: HTMLElementTypes,
    pageId?: ID,
  ): void {
    this.updateLayout(layoutId, { structure });

    if (this.state.layoutEditMode === layoutId) {
      this.renderLayoutCanvas(layoutId);
      this.highlightCanvasElement(this.resolveElementDomId(createdElement));
      if (createdElement) {
        this.emit("element:created", { element: createdElement, layoutId });
      }
      return;
    }

    const targetPageId = pageId ?? this.state.currentPage;
    if (targetPageId) {
      this.renderPage(targetPageId);
      this.highlightCanvasElement(this.resolveElementDomId(createdElement));
    }

    if (createdElement && targetPageId) {
      this.emit("element:created", {
        element: createdElement,
        pageId: targetPageId,
        layoutId,
        source: "layout",
      });
    }
  }

  private addElementToLayout(layoutId: ID, element: HTMLElementTypes): void {
    const layout = getLayoutFromProject(this.project, layoutId);
    const root = layout.structure;
    const tag = String(root.tag).toLowerCase();
    const canAppendChild =
      Boolean(root.children) ||
      tag === "div" ||
      tag === "section" ||
      tag === "article" ||
      tag === "main" ||
      tag === "header" ||
      tag === "footer" ||
      tag === "nav" ||
      tag === "aside" ||
      tag === "form";

    if (canAppendChild) {
      const nextRoot: HTMLElementTypes = {
        ...root,
        children: [...(root.children ?? []), element],
      };
      this.commitLayoutStructure(layoutId, nextRoot, element);
      return;
    }

    this.commitLayoutStructure(layoutId, element, element);
  }

  private syncSelectedElementAfterLayoutRender(layout: Layout): void {
    const selectedId = this.state.selectedElement;
    if (!selectedId) return;

    const found = findElementInLayout(layout, selectedId);
    if (!found) {
      this.updateState({ selectedElement: undefined });
      this.emit("element:selected", { elementId: null, element: null });
      this.inspectorMount?.refresh();
      return;
    }

    this.emit("element:selected", {
      elementId: selectedId,
      element: found.element,
      layoutId: layout.id,
      source: "layout",
    });
  }

  setCanvasViewport(preset: CanvasViewportPreset): void {
    this.canvasViewportMount?.setPreset(preset);
    this.updateState({ viewport: preset });
    this.topBarMount?.setViewportActive(preset);
    this.styleEditPreset = viewportToStyleEditPreset(preset);
    this.applyViewportEffectiveStyles();
    this.canvasSelectionMount?.refreshHighlight();
    this.canvasResizeMount?.refresh();
    this.emit("viewport:changed", { preset });
  }

  getCanvasViewport(): CanvasViewportPreset {
    return this.canvasViewportMount?.getPreset() ?? this.state.viewport ?? "full";
  }

  getStyleEditPreset(): StyleEditPreset {
    return this.styleEditPreset;
  }

  setStyleEditPreset(preset: StyleEditPreset): void {
    this.styleEditPreset = preset;
  }

  /** Viewport değişince modeldeki breakpoint stillerini canvas DOM'a uygula */
  private getStyleBindContext(): StyleBindResolveContext {
    return { project: this.project, theme: this.getTheme() };
  }

  private applyViewportEffectiveStyles(): void {
    const container = this.canvasContainer;
    if (!container) return;
    const viewport = this.getCanvasViewport();

    if (this.state.componentEditMode) {
      const component = this.project.components?.find(
        (entry) => entry.id === this.state.componentEditMode,
      );
      if (component) {
        applyEffectiveStylesToContainer(
          container,
          [component.element],
          viewport,
          this.getStyleBindContext(),
        );
      }
      return;
    }

    if (this.state.layoutEditMode) {
      const layout = this.project.layouts?.find(
        (entry) => entry.id === this.state.layoutEditMode,
      );
      if (layout) {
        applyEffectiveStylesToContainer(
          container,
          [layout.structure],
          viewport,
          this.getStyleBindContext(),
        );
      }
      return;
    }

    const pageId = this.state.currentPage;
    if (!pageId) return;
    try {
      const page = this.getPageOrThrow(pageId);
      applyEffectiveStylesToContainer(
        container,
        this.buildCanvasContent(page),
        viewport,
        this.getStyleBindContext(),
      );
    } catch {
      /* sayfa yoksa sessizce geç */
    }
  }

  openAssetPicker(options: AssetPickerOptions): void {
    this.assetPickerClose?.();
    const handle = openAssetPickerOverlay(this, this.rootContainer, options);
    this.assetPickerClose = () => {
      handle.close();
      this.assetPickerClose = undefined;
    };
  }

  /**
   * Editörün ana kapsayıcısını döndürür (root shell)
   */
  getContainer(): HTMLElement {
    return this.rootContainer;
  }

  /**
   * Canvas panelinin render hedefini döndürür
   */
  getCanvasContainer(): HTMLElement {
    return this.canvasContainer;
  }

  duplicateSelectedElement(): void {
    EditorClipboardController.duplicateSelected(this);
  }

  copySelectedElement(): void {
    EditorClipboardController.copySelected(this);
  }

  pasteClipboardElement(): void {
    EditorClipboardController.pasteClipboard(this);
  }

  openPreviewOverlayPublic(): void {
    this.openPreviewOverlay();
  }

  openProjectSettingsPublic(): void {
    this.openProjectSettings();
  }

  getLocale(): Locale {
    return loadStoredLocale();
  }

  setLocale(locale: Locale): void {
    saveStoredLocale(locale);
    this.remountTopBar();
    this.canvasEmptyMount?.refresh();
    this.inspectorMount?.refresh();
  }

  getPageCanvasContent(pageId: ID): readonly HTMLElementTypes[] {
    return this.buildCanvasContent(this.getPageOrThrow(pageId));
  }

  applyPreviewBindings(doc: Document, pageId: ID, container: HTMLElement): Promise<void> {
    return this.applyLivePreviewDataBindings(doc, pageId, container, false);
  }

  openPreviewInNewTabPublic(): void {
    this.openPreviewInNewTab();
  }

  removeApiEndpoint(endpointId: ID): void {
    const api = ensureProjectApi(this);
    const endpoints = (api.endpoints ?? []).filter((entry) => entry.id !== endpointId);
    this.updateProjectApi({ endpoints });
    if (this.state.inspectorContext?.type === "apiEndpoint" && this.state.inspectorContext.id === endpointId) {
      this.setInspectorContext({ type: "page" });
    }
    ToastController.info(this.rootContainer.ownerDocument, "Endpoint silindi");
  }

  toggleEditorChromeDarkMode(): void {
    this.editorChromeDark = !this.editorChromeDark;
    this.rootContainer.classList.toggle("wm-editor-chrome-dark", this.editorChromeDark);
  }

  isEditorChromeDarkMode(): boolean {
    return this.editorChromeDark;
  }

  toggleApiBindBadges(): void {
    const next = !this.apiBindBadgesMount?.isEnabled();
    this.apiBindBadgesMount?.setEnabled(next);
    this.apiBindBadgesMount?.refresh();
    ToastController.info(
      this.rootContainer.ownerDocument,
      next ? "API rozetleri açık" : "API rozetleri kapalı",
    );
  }

  isApiBindBadgesEnabled(): boolean {
    return this.apiBindBadgesMount?.isEnabled() ?? false;
  }

  async getEndpointPreviewSample(
    endpointId: ID,
  ): Promise<{ title?: string; image?: string } | null> {
    const payload = await ComponentDataRuntimeController.fetchEndpointPayload(
      this.project,
      endpointId,
    );
    if (!payload.ok) return null;

    const data = payload.data;
    const first = Array.isArray(data) ? data[0] : data;
    if (!first || typeof first !== "object") return null;

    const record = first as Record<string, unknown>;
    const title =
      typeof record.title === "string"
        ? record.title
        : typeof record.name === "string"
          ? record.name
          : undefined;
    const image =
      typeof record.image === "string"
        ? record.image
        : typeof record.thumbnail === "string"
          ? record.thumbnail
          : undefined;

    return { title, image };
  }

  toggleCodeEditor(): void {
    if (!this.isCodeEditorEnabled()) return;
    this.codeEditorMount?.toggle();
    const open = this.codeEditorMount?.isOpen() ?? false;
    this.updateState({ codeEditorOpen: open });
    this.topBarMount?.setCodeEditorActive(open);
  }

  isCodeEditorEnabled(): boolean {
    return this.uiPreferences.topBar.showCodeEditor;
  }

  private syncCodeEditorAvailability(): void {
    const enabled = this.isCodeEditorEnabled();
    this.codeEditorMount?.setEnabled(enabled);
    if (!enabled) {
      this.updateState({ codeEditorOpen: false });
      this.topBarMount?.setCodeEditorActive(false);
    }
  }

  syncCodeEditorFromModel(): void {
    this.codeEditorMount?.syncFromModel();
  }

  /** Sürükle-bırak ve taşıma tutamacının bağlı olduğu viewport çerçevesi */
  private getCanvasDropRoot(): HTMLElement {
    return this.canvasViewportMount?.frame ?? this.canvasContainer;
  }

  /**
   * Canvas üzerinde element seçer veya seçimi kaldırır
   */
  selectElement(elementId: string | null): void {
    if (!elementId) {
      this.updateState({ selectedElement: undefined });
      this.emit("element:selected", { elementId: null, element: null });
      this.inspectorMount?.refresh();
      return;
    }

    const componentId = this.state.componentEditMode;
    if (componentId) {
      const component = this.project.components?.find((entry) => entry.id === componentId);
      if (!component) return;
      const found = findElementInComponent(component, elementId);
      if (!found) {
        this.updateState({ selectedElement: undefined });
        this.emit("element:selected", { elementId: null, element: null });
        this.inspectorMount?.refresh();
        return;
      }

      this.updateState({ selectedElement: elementId });
      this.emit("element:selected", {
        elementId,
        element: found.element,
        componentId,
        source: "component",
      });
      this.inspectorMount?.refresh();
      return;
    }

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      const layout = getLayoutFromProject(this.project, layoutEditId);
      const found = findElementInLayout(layout, elementId);
      if (!found) {
        this.updateState({ selectedElement: undefined });
        this.emit("element:selected", { elementId: null, element: null });
        this.inspectorMount?.refresh();
        return;
      }

      this.updateState({ selectedElement: elementId });
      this.emit("element:selected", {
        elementId,
        element: found.element,
        layoutId: layoutEditId,
        source: "layout",
      });
      this.inspectorMount?.refresh();
      return;
    }

    const pageId = this.state.currentPage;
    if (!pageId) return;

    const page = this.getPageOrThrow(pageId);
    const located = findEditableElement(this.project, page, elementId);
    if (!located) {
      this.updateState({ selectedElement: undefined });
      this.emit("element:selected", { elementId: null, element: null });
      this.inspectorMount?.refresh();
      return;
    }

    this.updateState({ selectedElement: elementId });
    this.emit("element:selected", {
      elementId,
      element: located.element,
      pageId,
      source: located.source,
      layoutId: located.layoutId,
    });
    this.inspectorMount?.refresh();
  }

  /**
   * Seçili elementin JSON modelini döndürür
   */
  getSelectedElement(): HTMLElementTypes | null {
    const elementId = this.state.selectedElement;
    if (!elementId) return null;

    const componentId = this.state.componentEditMode;
    if (componentId) {
      const component = this.project.components?.find((entry) => entry.id === componentId);
      if (!component) return null;
      return findElementInComponent(component, elementId)?.element ?? null;
    }

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      const layout = this.project.layouts?.find((entry) => entry.id === layoutEditId);
      if (!layout) return null;
      return findElementInLayout(layout, elementId)?.element ?? null;
    }

    if (!this.state.currentPage) return null;

    const page = this.getPageOrThrow(this.state.currentPage);
    return findEditableElement(this.project, page, elementId)?.element ?? null;
  }

  getComponentBindingContext(
    element: HTMLElementTypes,
    elementId: string,
  ): ComponentBindingContext | null {
    const componentEditId = this.state.componentEditMode;
    if (componentEditId) {
      const component = this.project.components?.find((entry) => entry.id === componentEditId);
      if (!component) return null;
      return resolveComponentBindingContext(
        this.project,
        [component.element],
        element,
        elementId,
        componentEditId,
      );
    }

    const pageId = this.state.currentPage;
    if (!pageId) return null;
    const page = this.getPageOrThrow(pageId);
    return resolveComponentBindingContext(
      this.project,
      page.content ?? [],
      element,
      elementId,
    );
  }

  async fetchComponentDataSchema(componentId: ID): Promise<readonly string[]> {
    const component = this.project.components?.find((entry) => entry.id === componentId);
    if (!component) return [];

    const rootAttrs = (component.element.attributes ?? {}) as Record<string, unknown>;
    const endpointFromAttr = rootAttrs[COMPONENT_API_ENDPOINT_ATTR];
    const endpointId =
      component.dataSource?.endpointId ??
      (typeof endpointFromAttr === "string" && endpointFromAttr.trim()
        ? (endpointFromAttr.trim() as ID)
        : undefined);
    if (!endpointId) return [];

    if (component.dataSource?.endpointId !== endpointId) {
      this.updateComponent(componentId, {
        dataSource: {
          ...component.dataSource,
          endpointId,
        },
      });
    }

    const payload = await ComponentDataRuntimeController.fetchEndpointPayload(
      this.project,
      endpointId,
    );
    if (!payload.ok) {
      throw new Error(payload.error);
    }

    const fieldPaths = inferApiFieldPaths(payload.data);
    const latest = getComponentOrThrow(this.project, componentId);
    this.updateComponent(componentId, {
      dataSource: {
        ...latest.dataSource,
        endpointId,
        fieldPaths,
      },
    });

    if (this.state.componentEditMode === componentId) {
      this.renderComponentCanvas(componentId);
    } else if (this.state.currentPage) {
      this.refreshCurrentPageCanvas();
    }
    this.inspectorMount?.refresh();

    return fieldPaths;
  }

  getPageApiContainerContext(
    element: HTMLElementTypes,
    elementId: string,
  ): PageApiContainerContext | null {
    if (this.state.componentEditMode) return null;

    const pageId = this.state.currentPage;
    if (!pageId) return null;

    const page = this.getPageOrThrow(pageId);
    return findPageApiContainerContext(page.content ?? [], elementId);
  }

  async fetchPageApiContainerSchema(containerElementId: string): Promise<readonly string[]> {
    const pageId = this.state.currentPage;
    if (!pageId) return [];

    const page = this.getPageOrThrow(pageId);
    const located = findEditableElement(this.project, page, containerElementId);
    if (!located) {
      throw new Error(`Element bulunamadı: ${containerElementId}`);
    }

    const attrs = (located.element.attributes ?? {}) as Record<string, unknown>;
    const endpointId = attrs[CONTENT_API_ENDPOINT_ATTR];
    if (typeof endpointId !== "string" || !endpointId.trim()) {
      throw new Error("Önce konteyner için İçerik API seçin.");
    }

    const payload = await ComponentDataRuntimeController.fetchEndpointPayload(
      this.project,
      endpointId.trim() as ID,
    );
    if (!payload.ok) {
      throw new Error(payload.error);
    }

    const fieldPaths = inferApiFieldPaths(payload.data);
    this.updateElement(containerElementId, {
      attributes: {
        [CONTENT_API_SCHEMA_ATTR]: serializeSchemaFieldPaths(fieldPaths),
      } as HTMLElementTypes["attributes"],
    });

    this.refreshCurrentPageCanvas();
    this.inspectorMount?.refresh();

    return fieldPaths;
  }

  updateComponentDataSource(componentId: ID, endpointId?: ID): void {
    const component = getComponentOrThrow(this.project, componentId);
    const previousEndpointId = component.dataSource?.endpointId;
    const cleanedElement = stripLegacyElementApiBindings(component.element);

    this.updateComponent(componentId, {
      dataSource: {
        ...component.dataSource,
        endpointId,
        fieldPaths:
          endpointId && endpointId === previousEndpointId
            ? component.dataSource?.fieldPaths
            : undefined,
      },
      element: cleanedElement,
    });

    if (this.state.componentEditMode === componentId) {
      this.renderComponentCanvas(componentId);
    } else if (this.state.currentPage) {
      this.refreshCurrentPageCanvas();
    }

    this.inspectorMount?.refresh();

    const shouldFetchSchema =
      Boolean(endpointId) &&
      (endpointId !== previousEndpointId ||
        !component.dataSource?.fieldPaths?.length);

    if (shouldFetchSchema) {
      void this.fetchComponentDataSchema(componentId).catch((error) => {
        console.warn(
          "[Editor] Component API şeması yüklenemedi:",
          error instanceof Error ? error.message : error,
        );
        this.inspectorMount?.refresh();
      });
    }
  }

  updatePageApiContainerEndpoint(containerElementId: string, endpointId?: ID): void {
    const pageId = this.state.currentPage;
    if (!pageId) return;

    const page = this.getPageOrThrow(pageId);
    const located = findEditableElement(this.project, page, containerElementId);
    if (!located) return;

    const attrs = (located.element.attributes ?? {}) as Record<string, unknown>;
    const previousEndpointId = attrs[CONTENT_API_ENDPOINT_ATTR];
    const previous =
      typeof previousEndpointId === "string" ? previousEndpointId.trim() : "";
    const next = endpointId ? String(endpointId) : "";

    this.updateElement(containerElementId, {
      attributes: {
        [CONTENT_API_ENDPOINT_ATTR]: endpointId ?? undefined,
        [CONTENT_API_FIELD_ATTR]: undefined,
        [CONTENT_API_SCHEMA_ATTR]:
          next && next === previous ? attrs[CONTENT_API_SCHEMA_ATTR] : undefined,
      } as HTMLElementTypes["attributes"],
    });

    this.refreshCurrentPageCanvas();
    this.inspectorMount?.refresh();

    const existingSchemaPaths = parseSchemaFieldPaths(attrs);
    const shouldFetchSchema =
      Boolean(endpointId) &&
      (String(endpointId) !== previous || !existingSchemaPaths.length);

    if (shouldFetchSchema) {
      void this.fetchPageApiContainerSchema(containerElementId).catch((error) => {
        console.warn(
          "[Editor] Sayfa API şeması yüklenemedi:",
          error instanceof Error ? error.message : error,
        );
        this.inspectorMount?.refresh();
      });
    }
  }

  updateProjectApi(updates: Partial<ProjectAPI>): void {
    const current = ensureProjectApi(this);
    const nextApi: ProjectAPI = {
      ...current,
      ...updates,
      updatedAt: this.now(),
    };

    this.commitProject({ ...this.project, api: nextApi });
    this.apiMount?.update();
    this.inspectorMount?.refresh();
    this.refreshCurrentPageCanvas();
  }

  updateApiEndpoint(endpointId: ID, updates: Partial<APIEndpoint>): void {
    const api = ensureProjectApi(this);
    const endpoints = (api.endpoints ?? []).map((endpoint) =>
      endpoint.id === endpointId
        ? { ...endpoint, ...updates, id: endpointId, updatedAt: this.now() }
        : endpoint,
    );

    if (!endpoints.some((endpoint) => endpoint.id === endpointId)) {
      throw new Error(`API endpoint bulunamadı: ${endpointId}`);
    }

    this.updateProjectApi({ endpoints });
  }

  /**
   * Seçili elementi günceller
   */
  updateSelectedElement(updates: Partial<HTMLElementTypes>): void {
    const elementId = this.state.selectedElement;
    if (!elementId) return;
    this.updateElement(elementId, updates);
  }

  /**
   * Element siler; argüman verilmezse seçili element silinir
   */
  deleteElement(elementId?: string): void {
    const targetId = elementId ?? this.state.selectedElement;
    if (!targetId) return;

    const wasSelected = this.state.selectedElement === targetId;
    this.removeElement(targetId);

    if (wasSelected) {
      this.selectElement(null);
    }
    ToastController.info(this.rootContainer.ownerDocument, getMessages().toast.deleted);
  }

  /**
   * Seçili öğeyi component olarak kaydetme modalını açar
   */
  promptSaveSelectionAsComponent(): void {
    const element = this.getSelectedElement();
    if (!element || !this.state.selectedElement) return;

    const existingGroups = collectComponentGroups(this.getProject().components);

    this.openEditorModal({
      config: withComponentGroupField(SAVE_AS_COMPONENT_MODAL, existingGroups),
      initialValues: {
        name: suggestElementDisplayName(element),
        category: "custom",
        group: "",
        replaceOnPage: true,
      },
      onSubmit: ({ values }) => {
        this.saveSelectedElementAsComponent({
          name: String(values.name ?? "Component"),
          category: (values.category as ElementCategory) ?? "custom",
          group: resolveComponentGroupChoice(values.group, existingGroups),
          replaceOnPage: values.replaceOnPage !== false,
        });
      },
    });
  }

  /**
   * Seçili öğeyi layout olarak kaydetme modalını açar
   */
  promptSaveSelectionAsLayout(): void {
    const element = this.getSelectedElement();
    if (!element) return;

    this.openEditorModal({
      config: withLayoutGroupField(SAVE_AS_LAYOUT_MODAL, collectLayoutGroups(this.getProject().layouts)),
      initialValues: {
        name: suggestElementDisplayName(element),
        description: "",
        category: "layout",
        group: "",
        applyToCurrentPage: false,
      },
      onSubmit: ({ values }) => {
        this.saveSelectedElementAsLayout({
          name: String(values.name ?? "Layout"),
          description: values.description ? String(values.description) : undefined,
          category: (values.category as ElementCategory) ?? "layout",
          group: resolveLayoutGroupChoice(
            values.group,
            collectLayoutGroups(this.getProject().layouts),
          ),
          applyToCurrentPage: Boolean(values.applyToCurrentPage),
        });
      },
    });
  }

  /**
   * Seçili canvas öğesini component kütüphanesine kaydeder
   */
  saveSelectedElementAsComponent(
    options: SaveElementAsComponentOptions,
  ): Component | null {
    const elementId = this.state.selectedElement;
    if (!elementId) return null;

    const pageId = this.ensureCurrentPage();
    const page = this.getPageOrThrow(pageId);
    const found = findElementInTree(page.content ?? [], elementId);
    if (!found) return null;

    const componentId = `comp-${Date.now()}` as ID;
    const template = cloneElementForTemplate(found.element);
    const component = ComponentControllers.create(componentId, options.name, template, {
      category: options.category ?? "custom",
      group: normalizeComponentGroup(options.group),
      metadata: {
        id: componentId,
        type: "component",
        category: options.category ?? "custom",
        label: options.name,
        description: "Canvas öğesinden oluşturuldu",
      },
    });

    this.addComponent(component);
    this.componentsMount?.update();
    this.syncBlocksFromProject();

    this.selectedComponentId = componentId;

    if (options.replaceOnPage) {
      this.replaceElementWithBlockInstance(elementId, `block-${componentId}`);
    } else {
      this.updateState({ inspectorContext: undefined });
      this.inspectorMount?.refresh();
    }

    return component;
  }

  /**
   * Seçili canvas öğesini layout kütüphanesine kaydeder
   */
  saveSelectedElementAsLayout(
    options: SaveElementAsLayoutOptions,
  ): Layout | null {
    const elementId = this.state.selectedElement;
    if (!elementId) return null;

    const pageId = this.ensureCurrentPage();
    const page = this.getPageOrThrow(pageId);
    const found = findElementInTree(page.content ?? [], elementId);
    if (!found) return null;

    const layoutId = `layout-${Date.now()}` as ID;
    const layout = buildLayoutFromElement(
      found.element,
      layoutId,
      options.name,
      options.description,
    );
    const enriched: Layout = {
      ...layout,
      category: options.category ?? "layout",
      group: normalizeComponentGroup(options.group),
    };

    this.addLayout(enriched);
    this.layoutsMount?.update();

    if (options.applyToCurrentPage) {
      this.applyLayout(layoutId, pageId);
      this.inspectorMount?.refresh();
    }

    this.setInspectorContext({ type: "layout", id: layoutId });

    return enriched;
  }

  private replaceElementWithBlockInstance(elementId: ID, blockId: ID): void {
    const instance = this.createBlockInstance(blockId);
    if (!instance) return;

    const pageId = this.ensureCurrentPage();
    const page = this.getPageOrThrow(pageId);
    const updated = replaceElementInTree(
      [...(page.content ?? [])],
      elementId,
      instance.element,
    );
    if (!updated) return;

    const newElementId = getElementId(instance.element);
    this.commitPageContent(pageId, updated, instance.element);
    if (newElementId) {
      this.selectElement(newElementId);
    }
  }

  /**
   * Belirtilen panelin DOM kapsayıcısını döndürür
   */
  getPanelContainer(panelId: ID): HTMLElement | undefined {
    const panel = this.panelLayout.panels.find((p) => p.id === panelId);
    if (!panel?.container) return undefined;
    return typeof panel.container === "string"
      ? undefined
      : panel.container;
  }

  /**
   * Özel toolbar aksiyonu handler'ı kaydeder
   */
  registerPanelToolbarAction(
    panelId: ID,
    actionId: ID,
    handler: () => void,
  ): void {
    if (!this.customToolbarHandlers.has(panelId)) {
      this.customToolbarHandlers.set(panelId, new Map());
    }
    this.customToolbarHandlers.get(panelId)!.set(actionId, handler);
  }

  unregisterPanelToolbarAction(panelId: ID, actionId: ID): void {
    this.customToolbarHandlers.get(panelId)?.delete(actionId);
  }

  private extensionContributionHost() {
    return {
      registerPanelToolbarAction: (
        panelId: ID,
        actionId: ID,
        handler: () => void,
      ) => this.registerPanelToolbarAction(panelId, actionId, handler),
      unregisterPanelToolbarAction: (panelId: ID, actionId: ID) =>
        this.unregisterPanelToolbarAction(panelId, actionId),
      setActivePanel: (zone: "left" | "right", panelId: ID) =>
        this.setActivePanel(zone, panelId),
      onExtensionBlocksChanged: () => this.syncBlocksFromProject(),
    };
  }

  /**
   * Proje şemasını günceller
   */
  setProject(project: ProjectSchema): void {
    this.commitProject(project);
    this.emit('project:updated', { project: this.project });
  }

  /**
   * Proje metadata'sını günceller
   */
  updateMetadata(metadata: Partial<ProjectMetadata>): void {
    const next: ProjectSchema = {
      ...this.project,
      metadata: {
        ...this.project.metadata,
        ...metadata,
        updatedAt: this.now(),
      },
    };

    this.commitProject(next);
    this.emit('project:metadata:updated', { metadata: this.project.metadata });
  }

  /**
   * Sayfa ekler
   */
  addPage(page: Page, folderId?: ID): void {
    const withPage = appendPageToProject(this.project, page);
    const targetFolder = folderId ?? this.pageCreateTargetFolderId;
    const tree = resolvePageTree(withPage);
    const nextTree = addPageToTree(
      tree.treeOrder,
      tree.folders,
      page.id,
      targetFolder,
    );
    this.pageCreateTargetFolderId = undefined;
    this.commitProject({
      ...withPage,
      pageTreeOrder: nextTree.treeOrder,
      pageFolders: nextTree.folders,
    });
    this.emit('page:created', { page });
    this.afterPageDependentsChanged(page.id);
  }

  /**
   * Sayfa günceller
   */
  updatePage(pageId: ID, updates: Partial<Page>): void {
    const { items, updated } = this.updateCollection(this.project.pages, pageId, page => ({
      ...page,
      ...updates,
      id: pageId,
      updatedAt: this.now(),
    }), `Sayfa bulunamadı: ${pageId}`);

    this.commitProject({ ...this.project, pages: items });
    this.emit('page:updated', { page: updated });

    if (
      updates.route !== undefined ||
      updates.title !== undefined ||
      updates.name !== undefined ||
      updates.layout !== undefined
    ) {
      this.afterPageDependentsChanged(
        pageId,
        updates.route !== undefined ? String(updates.route) : undefined,
      );
    }
  }

  /**
   * Route senkronu path çakışmasını çözünce sayfa.route’u sessiz günceller
   * (yeniden sync tetiklemez).
   */
  patchPageRoute(pageId: ID, route: Path): void {
    const pages = this.project.pages ?? [];
    const current = pages.find((page) => page.id === pageId);
    if (!current || current.route === route) return;

    this.commitProject({
      ...this.project,
      pages: pages.map((page) =>
        page.id === pageId
          ? { ...page, route, updatedAt: this.now() }
          : page,
      ),
    });
  }

  /**
   * Sayfa siler
   */
  removePage(pageId: ID): void {
    const { items } = this.removeFromCollection(this.project.pages, pageId, `Sayfa bulunamadı: ${pageId}`);
    const tree = resolvePageTree(this.project);
    const nextTree = removeIdFromTree(tree.treeOrder, tree.folders, pageId);
    this.commitProject({
      ...this.project,
      pages: items,
      pageTreeOrder: nextTree.treeOrder,
      pageFolders: nextTree.folders,
    });
    this.emit('page:deleted', { pageId });
    removePageDependents(this, pageId);
    this.routesMount?.update();
    this.navigationsMount?.update();
  }

  addPageFolder(name: string, parentFolderId?: ID): void {
    const folder: PageFolder = {
      id: createFolderId(),
      name,
      childOrder: [],
      collapsed: false,
    };
    const tree = resolvePageTree(this.project);
    const targetParent = parentFolderId ?? this.pageFolderCreateTargetId;
    const nextTree = addFolderToTree(
      tree.treeOrder,
      tree.folders,
      folder,
      targetParent,
    );
    this.pageFolderCreateTargetId = undefined;
    this.commitProject({
      ...this.project,
      pageTreeOrder: nextTree.treeOrder,
      pageFolders: nextTree.folders,
    });
    this.syncPageList();
  }

  updatePageFolder(folderId: ID, updates: Partial<PageFolder>): void {
    const tree = resolvePageTree(this.project);
    this.commitProject({
      ...this.project,
      pageFolders: updateFolderInTree(tree.folders, folderId, updates),
    });
    this.syncPageList();
  }

  removePageFolder(folderId: ID): void {
    const tree = resolvePageTree(this.project);
    const nextTree = removeFolderCascadeFromTree(
      tree.treeOrder,
      tree.folders,
      folderId,
    );
    if (nextTree.removedFolderIds.length === 0) {
      return;
    }

    const pages = this.project.pages ?? [];
    const removePageSet = new Set(nextTree.removedPageIds);
    const remainingPages = pages.filter((page) => !removePageSet.has(page.id));

    if (remainingPages.length === 0 && pages.length > 0) {
      console.warn("[Editor] Son sayfaları da sileceği için klasör silinemez");
      this.toastError("Son sayfaları da sileceği için klasör silinemez");
      return;
    }

    const currentDeleted =
      Boolean(this.state.currentPage) &&
      removePageSet.has(this.state.currentPage as ID);

    this.commitProject({
      ...this.project,
      pages: remainingPages,
      pageTreeOrder: nextTree.treeOrder,
      pageFolders: nextTree.folders,
    });

    if (
      this.selectedPageFolderId &&
      nextTree.removedFolderIds.includes(this.selectedPageFolderId)
    ) {
      this.selectedPageFolderId = undefined;
    }

    for (const pageId of nextTree.removedPageIds) {
      this.emit("page:deleted", { pageId });
      removePageDependents(this, pageId);
    }

    if (currentDeleted) {
      const next = remainingPages[0];
      if (next) {
        this.renderPage(next.id);
      }
    }

    this.syncPageList();
    this.routesMount?.update();
    this.navigationsMount?.update();
  }

  togglePageFolder(folderId: ID): void {
    const tree = resolvePageTree(this.project);
    this.commitProject({
      ...this.project,
      pageFolders: toggleFolderCollapsed(tree.folders, folderId),
    });
    this.syncPageList();
  }

  reorderPageTree(
    sourceId: ID,
    targetId: ID,
    position: PageTreeInsertPosition,
  ): void {
    const tree = resolvePageTree(this.project);
    const next = movePageTreeNode(tree, sourceId, targetId, position);
    if (!next) {
      return;
    }

    let folders = next.folders;
    if (position === "inside") {
      folders = folders.map((folder) =>
        folder.id === targetId ? { ...folder, collapsed: false } : folder,
      );
    }

    this.commitProject({
      ...this.project,
      pageTreeOrder: next.treeOrder,
      pageFolders: folders,
    });
    this.syncPageList();
  }

  /**
   * Component ekler
   */
  addComponent(component: Component): void {
    const components = [...(this.project.components || []), component];
    this.commitProject({ ...this.project, components });
    this.emit('component:created', { component });
  }

  /**
   * Component günceller
   */
  updateComponent(componentId: ID, updates: Partial<Component>): void {
    const { items, updated } = this.updateCollection(this.project.components, componentId, component => ({
      ...component,
      ...updates,
      id: componentId,
      updatedAt: this.now(),
    }), `Component bulunamadı: ${componentId}`);

    this.commitProject({ ...this.project, components: items });
    this.emit('component:updated', { component: updated });
  }

  /**
   * Component siler
   */
  removeComponent(componentId: ID): void {
    const { items } = this.removeFromCollection(this.project.components, componentId, `Component bulunamadı: ${componentId}`);
    this.commitProject({ ...this.project, components: items });
    this.emit('component:deleted', { componentId });
  }

  /**
   * Sayfayı render eder
   */
  renderPage(pageId: ID, target?: HTMLElement | string): HTMLElement | null {
    if (this.state.componentEditMode) {
      this.exitComponentEditMode();
    }
    if (this.state.layoutEditMode) {
      this.exitLayoutEditMode();
    }

    const page = this.getPageOrThrow(pageId);
    const renderTarget = target
      ? this.resolveContainer(target)
      : this.canvasContainer;

    const canvasContent = this.buildCanvasContent(page);
    const lastElement = JsonConverter.renderAll(canvasContent, renderTarget);

    const previousPage = this.state.currentPage;
    if (previousPage !== pageId) {
      this.updateState({ currentPage: pageId, selectedElement: undefined });
      this.inspectorMount?.refresh();
    } else {
      this.updateState({ currentPage: pageId });
    }

    this.syncSelectedElementAfterRender(page);
    this.canvasSelectionMount?.refreshHighlight();
    this.canvasResizeMount?.refresh();
    this.applyRuntimeStylesToCanvas(pageId);
    applyEffectiveStylesToContainer(
      renderTarget,
      canvasContent,
      this.getCanvasViewport(),
      this.getStyleBindContext(),
    );
    this.syncCodeEditorFromModel();
    this.emit('page:rendered', { pageId, page });
    this.canvasEmptyMount?.refresh();
    this.domLayersMount?.refresh();
    this.apiBindBadgesMount?.refresh();
    return lastElement;
  }

  /**
   * Element ekler (mevcut sayfaya)
   */
  addElement(element: HTMLElementTypes, pageId?: ID): void {
    const componentId = this.state.componentEditMode;
    if (componentId) {
      this.addElementToComponent(componentId, element);
      return;
    }

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      this.addElementToLayout(layoutEditId, element);
      return;
    }

    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);
    const updatedContent = [...(page.content || []), element];

    this.commitPageContent(targetPageId, updatedContent, element);
  }

  /**
   * Mevcut block kütüphanesini döndürür
   */
  getBlocks(): BlockLibrary {
    return this.blockLibrary;
  }

  /**
   * Paletten blok ekler
   */
  insertBlock(blockId: ID, options?: BlockInsertOptions): void {
    const instance = this.createBlockInstance(blockId, options);
    if (!instance) return;

    if (this.state.componentEditMode) {
      if (options?.targetElementId) {
        this.insertElementAt(options.targetElementId, instance.element);
      } else {
        this.addElement(instance.element);
      }
      this.afterMediaBlockInserted(instance.element, blockId);
      return;
    }

    if (this.state.layoutEditMode) {
      if (options?.targetElementId) {
        this.insertElementAt(options.targetElementId, instance.element);
      } else {
        this.addElement(instance.element);
      }
      this.afterMediaBlockInserted(instance.element, blockId);
      return;
    }

    if (options?.targetElementId) {
      this.insertElementAt(options.targetElementId, instance.element, options.pageId);
    } else {
      this.addElement(instance.element, options?.pageId);
    }

    this.afterMediaBlockInserted(instance.element, blockId);
  }

  /**
   * Hedef element altına yeni element ekler (nested)
   */
  insertElementAt(
    targetElementId: ID,
    element: HTMLElementTypes,
    pageId?: ID,
  ): void {
    const componentId = this.state.componentEditMode;
    if (componentId) {
      const component = getComponentOrThrow(this.project, componentId);
      const updatedRoot = this.insertElementIntoTree(
        [component.element],
        targetElementId,
        element,
      );

      if (updatedRoot) {
        this.commitComponentElement(componentId, updatedRoot[0]!, element);
        return;
      }

      this.addElementToComponent(componentId, element);
      return;
    }

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      const layout = getLayoutFromProject(this.project, layoutEditId);
      const updatedRoot = this.insertElementIntoTree(
        [layout.structure],
        targetElementId,
        element,
      );

      if (updatedRoot) {
        this.commitLayoutStructure(layoutEditId, updatedRoot[0]!, element);
        return;
      }

      this.addElementToLayout(layoutEditId, element);
      return;
    }

    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);

    const updatedContent = this.insertElementIntoTree(
      [...(page.content || [])],
      targetElementId,
      element,
    );

    if (updatedContent) {
      this.commitPageContent(targetPageId, updatedContent, element);
      return;
    }

    const layoutId = resolvePageLayoutId(page, this.project);
    const layout = layoutId
      ? this.project.layouts?.find((item) => item.id === layoutId)
      : undefined;

    if (layout && layoutId) {
      if (isLayoutContentSlotTarget(layout, layoutId, targetElementId)) {
        const nextContent = insertIntoPageContentSlot(page.content ?? [], element);
        this.commitPageContent(targetPageId, nextContent, element);
        return;
      }

      const updatedStructure = this.insertElementIntoTree(
        [layout.structure],
        targetElementId,
        element,
      );

      if (updatedStructure) {
        this.commitLayoutStructure(layoutId, updatedStructure[0]!, element, targetPageId);
        return;
      }
    }

    this.addElement(element, targetPageId);
  }

  /**
   * Canvas öğesini sürükleyerek taşır veya kardeşler arasında sıralar
   */
  moveElement(
    draggedId: ID,
    targetId: ID,
    position: ElementMovePosition = "inside",
    pageId?: ID,
  ): void {
    if (draggedId === targetId) return;

    const componentId = this.state.componentEditMode;
    if (componentId) {
      const component = getComponentOrThrow(this.project, componentId);
      const updated = moveElementInTree(
        [component.element],
        draggedId,
        targetId,
        position,
      );
      if (updated) {
        this.commitComponentElement(componentId, updated[0]!);
        this.selectElement(draggedId);
        this.canvasSelectionMount?.refreshHighlight();
      }
      return;
    }

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      const layout = getLayoutFromProject(this.project, layoutEditId);
      if (draggedId === this.layoutRootElementId(layoutEditId)) return;

      const updated = moveElementInTree(
        [layout.structure],
        draggedId,
        targetId,
        position,
      );
      if (updated) {
        this.commitLayoutStructure(layoutEditId, updated[0]!);
        this.selectElement(draggedId);
        this.canvasSelectionMount?.refreshHighlight();
      }
      return;
    }

    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);
    const layoutId = resolvePageLayoutId(page, this.project);
    const layout = layoutId
      ? this.project.layouts?.find((item) => item.id === layoutId)
      : undefined;

    if (layoutId && draggedId === this.layoutRootElementId(layoutId)) return;

    const dragged = findEditableElement(this.project, page, draggedId);
    const target = findEditableElement(this.project, page, targetId);
    if (!dragged || !target) return;

    if (
      layout &&
      layoutId &&
      isLayoutContentSlotTarget(layout, layoutId, targetId)
    ) {
      this.applyContentSlotMove(
        page,
        layout,
        layoutId,
        targetPageId,
        draggedId,
        position,
      );
      this.selectElement(draggedId);
      this.canvasSelectionMount?.refreshHighlight();
      return;
    }

    if (dragged.source === target.source) {
      if (dragged.source === "page") {
        const updated = moveElementInTree(
          [...(page.content ?? [])],
          draggedId,
          targetId,
          position,
        );
        if (updated) this.commitPageContent(targetPageId, updated);
      } else if (layout) {
        const updated = moveElementInTree(
          [layout.structure],
          draggedId,
          targetId,
          position,
        );
        if (updated) {
          this.updateLayout(layoutId!, { structure: updated[0]! });
          this.refreshCurrentPageCanvas();
        }
      }

      this.selectElement(draggedId);
      this.canvasSelectionMount?.refreshHighlight();
      return;
    }

    this.applyCrossTreeMove(
      page,
      layout,
      layoutId,
      targetPageId,
      draggedId,
      targetId,
      position,
    );
    this.selectElement(draggedId);
    this.canvasSelectionMount?.refreshHighlight();
  }

  /**
   * Sayfa içeriğini günceller ve canvas'ı tek kaynaktan yeniden çizer
   */
  private commitPageContent(
    pageId: ID,
    content: HTMLElementTypes[],
    createdElement?: HTMLElementTypes,
  ): void {
    this.updatePage(pageId, { content });

    if (this.state.currentPage === pageId) {
      this.renderPage(pageId);
      this.highlightCanvasElement(this.resolveElementDomId(createdElement));
    }

    if (createdElement) {
      this.emit("element:created", { element: createdElement, pageId });
    }
  }

  private resolveElementDomId(element?: HTMLElementTypes): ID | undefined {
    return resolveElementDomIdFromAttrs(element);
  }

  private highlightCanvasElement(elementId?: ID): void {
    highlightCanvasElementDom(this.canvasContainer, elementId);
  }

  /**
   * Element günceller (ağaç içinde data-wm-element-id ile)
   */
  updateElement(elementId: string, updates: Partial<HTMLElementTypes>, pageId?: ID): void {
    const componentId = this.state.componentEditMode;
    if (componentId) {
      const component = getComponentOrThrow(this.project, componentId);
      const updatedRoot = updateElementInTree(
        [component.element],
        elementId,
        (current) => ElementSchemaController.mergeElementPatch(current, updates),
      );

      if (!updatedRoot) {
        throw new Error(`Element bulunamadı: ${elementId}`);
      }

      this.commitComponentElement(componentId, updatedRoot[0]!);

      const found = findElementInComponent(
        { ...component, element: updatedRoot[0]! },
        elementId,
      );
      if (found) {
        this.emit("element:updated", {
          elementId,
          element: found.element,
          componentId,
          source: "component",
        });

        if (this.state.selectedElement === elementId) {
          this.emit("element:selected", {
            elementId,
            element: found.element,
            componentId,
            source: "component",
          });
          this.inspectorMount?.refresh();
        }
      }

      this.canvasSelectionMount?.refreshHighlight();
      return;
    }

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      const layout = getLayoutFromProject(this.project, layoutEditId);
      const updatedStructure = updateElementInTree(
        [layout.structure],
        elementId,
        (current) => ElementSchemaController.mergeElementPatch(current, updates),
      );

      if (!updatedStructure) {
        throw new Error(`Element bulunamadı: ${elementId}`);
      }

      this.commitLayoutStructure(layoutEditId, updatedStructure[0]!);

      const found = findElementInLayout(
        { ...layout, structure: updatedStructure[0]! },
        elementId,
      );
      if (found) {
        this.emit("element:updated", {
          elementId,
          element: found.element,
          layoutId: layoutEditId,
          source: "layout",
        });

        if (this.state.selectedElement === elementId) {
          this.emit("element:selected", {
            elementId,
            element: found.element,
            layoutId: layoutEditId,
            source: "layout",
          });
          this.inspectorMount?.refresh();
        }
      }

      this.canvasSelectionMount?.refreshHighlight();
      return;
    }

    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);

    const updatedContent = updateElementInTree(
      [...(page.content || [])],
      elementId,
      (current) => ElementSchemaController.mergeElementPatch(current, updates),
    );

    if (updatedContent) {
      this.commitPageContent(targetPageId, updatedContent);

      const found = findElementInTree(updatedContent, elementId);
      if (found) {
        this.emit("element:updated", {
          elementId,
          element: found.element,
          pageId: targetPageId,
        });

        if (this.state.selectedElement === elementId) {
          this.emit("element:selected", {
            elementId,
            element: found.element,
            pageId: targetPageId,
            source: "page",
          });
          this.inspectorMount?.refresh();
        }
      }

      this.canvasSelectionMount?.refreshHighlight();
      return;
    }

    const layoutId = resolvePageLayoutId(page, this.project);
    const layout = layoutId
      ? this.project.layouts?.find((item) => item.id === layoutId)
      : undefined;

    if (!layout) {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }

    const updatedStructure = updateElementInTree(
      [layout.structure],
      elementId,
      (current) => ElementSchemaController.mergeElementPatch(current, updates),
    );

    if (!updatedStructure) {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }

    this.updateLayout(layoutId!, { structure: updatedStructure[0]! });
    this.refreshCurrentPageCanvas();

    const found = findElementInTree(updatedStructure, elementId);
    if (found) {
      this.emit("element:updated", {
        elementId,
        element: found.element,
        pageId: targetPageId,
        layoutId,
        source: "layout",
      });

      if (this.state.selectedElement === elementId) {
        this.emit("element:selected", {
          elementId,
          element: found.element,
          pageId: targetPageId,
          layoutId,
          source: "layout",
        });
        this.inspectorMount?.refresh();
      }
    }

    this.canvasSelectionMount?.refreshHighlight();
  }

  /**
   * Element siler (nested dahil, data-wm-element-id ile)
   */
  removeElement(elementId: string, pageId?: ID): void {
    const componentId = this.state.componentEditMode;
    if (componentId) {
      const component = getComponentOrThrow(this.project, componentId);
      const updatedRoot = removeElementFromTree([component.element], elementId);
      if (!updatedRoot?.length) {
        return;
      }

      this.commitComponentElement(componentId, updatedRoot[0]!);
      this.emit("element:deleted", { elementId, componentId });
      if (this.state.selectedElement === elementId) {
        this.selectElement(null);
      } else {
        this.inspectorMount?.refresh();
      }
      return;
    }

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      const layout = getLayoutFromProject(this.project, layoutEditId);
      if (elementId === this.layoutRootElementId(layoutEditId)) {
        throw new Error("Layout kök öğesi silinemez");
      }

      const updatedStructure = removeElementFromTree([layout.structure], elementId);
      if (!updatedStructure?.length) {
        return;
      }

      this.commitLayoutStructure(layoutEditId, updatedStructure[0]!);
      this.emit("element:deleted", {
        elementId,
        layoutId: layoutEditId,
        source: "layout",
      });
      if (this.state.selectedElement === elementId) {
        this.selectElement(null);
      } else {
        this.inspectorMount?.refresh();
      }
      return;
    }

    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);

    if (elementId.includes(".children[") || elementId.startsWith("element[")) {
      const result = this.removeElementByPath([...(page.content || [])], elementId);
      if (result) {
        this.commitPageContent(targetPageId, result);
        this.emit("element:deleted", { elementId, pageId: targetPageId });
        return;
      }
    }

    const updatedContent = removeElementFromTree([...(page.content || [])], elementId);
    if (updatedContent) {
      this.commitPageContent(targetPageId, updatedContent);
      this.emit("element:deleted", { elementId, pageId: targetPageId });
      this.inspectorMount?.refresh();
      return;
    }

    const layoutId = resolvePageLayoutId(page, this.project);
    const layout = layoutId
      ? this.project.layouts?.find((item) => item.id === layoutId)
      : undefined;

    if (!layout) {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }

    if (elementId === this.layoutRootElementId(layoutId!)) {
      throw new Error("Layout kök öğesi silinemez");
    }

    const updatedStructure = removeElementFromTree([layout.structure], elementId);
    if (!updatedStructure) {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }

    this.updateLayout(layoutId!, { structure: updatedStructure[0]! });
    this.refreshCurrentPageCanvas();
    this.emit("element:deleted", {
      elementId,
      pageId: targetPageId,
      layoutId,
      source: "layout",
    });
    this.inspectorMount?.refresh();
  }

  /**
   * Path string'e göre element silme (örn: "element[2].children[0]")
   */
  private removeElementByPath(elements: HTMLElementTypes[], path: string): HTMLElementTypes[] | null {
    try {
      // Path'i parse et: "element[2].children[0]" -> [2, 0]
      const parts: number[] = [];
      const matches = path.matchAll(/\[(\d+)\]/g);
      for (const match of matches) {
        parts.push(parseInt(match[1], 10));
      }

      if (parts.length === 0) return null;

      // Root index
      const rootIdx = parts[0];
      if (rootIdx < 0 || rootIdx >= elements.length) return null;

      // Sadece root level ise
      if (parts.length === 1) {
        return [...elements.slice(0, rootIdx), ...elements.slice(rootIdx + 1)];
      }

      // Nested path - root element'i al
      const rootElement = elements[rootIdx] as any;
      if (!rootElement) return null;

      // Child indices (root hariç)
      const childIndices = parts.slice(1);

      // Root element'ten başlayarak tüm path'i yeniden oluştur
      const updatedRoot = this.removeFromElementPath(rootElement, childIndices);
      if (updatedRoot === null) return null;
    
      return [
        ...elements.slice(0, rootIdx),
        updatedRoot,
        ...elements.slice(rootIdx + 1),
      ];
    } catch (err) {
      return null;
    }
  }

  /**
   * Element path'inden belirli bir child'ı sil
   */
  private removeFromElementPath(element: any, path: number[]): any | null {
    if (path.length === 0) return element;

    if (path.length === 1) {
      // Son seviye - child'ı sil
      const idx = path[0];
      if (!element.children || !Array.isArray(element.children)) return null;
      if (idx < 0 || idx >= element.children.length) return null;
      
      const updatedChildren = [
        ...element.children.slice(0, idx),
        ...element.children.slice(idx + 1),
      ];
      return { ...element, children: updatedChildren };
    }

    // Nested - recursive olarak devam et
    const [firstIdx, ...rest] = path;
    if (!element.children || !Array.isArray(element.children)) return null;
    if (firstIdx < 0 || firstIdx >= element.children.length) return null;

    const updatedChild = this.removeFromElementPath(element.children[firstIdx], rest);
    if (updatedChild === null) return null;

    const updatedChildren = [...element.children];
    updatedChildren[firstIdx] = updatedChild;
    
    return { ...element, children: updatedChildren };
  }

  /**
   * Nested element silme helper
   */
  private removeNestedElement(elements: HTMLElementTypes[], elementId: string): HTMLElementTypes[] | null {
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i] as any;
      const elId = el.attributes?.id || el.attributes?.['data-id'];
      
      if (elId === elementId) {
        // Bu element silinecek
        return [...elements.slice(0, i), ...elements.slice(i + 1)];
      }

      // Children'da ara
      if (el.children && Array.isArray(el.children) && el.children.length > 0) {
        const updatedChildren = this.removeNestedElement([...el.children] as HTMLElementTypes[], elementId);
        if (updatedChildren !== null) {
          // Children'da bulundu, güncellenmiş children ile yeni element oluştur
          const updatedEl = { ...el, children: updatedChildren };
          return [
            ...elements.slice(0, i),
            updatedEl,
            ...elements.slice(i + 1),
          ];
        }
      }
    }
    return null;
  }

  /**
   * Event listener ekler
   */
  on<T = any>(type: EventType, handler: EventHandler<T>): () => void {
    return this.eventEmitter.on(type, handler);
  }

  /**
   * Event listener kaldırır
   */
  off<T = any>(type: EventType, handler: EventHandler<T>): void {
    this.eventEmitter.off(type, handler);
  }

  /**
   * Event yayınlar
   */
  private emit<T = any>(type: EventType, data: T): void {
    this.eventEmitter.emit(type, data, 'Editor');
  }

  /**
   * Projeyi kaydeder (dışarı aktarır)
   */
  exportProject(): ProjectSchema {
    return this.cloneProject(this.project);
  }

  exportProjectJson(pretty = true): string {
    return JSON.stringify(this.exportProject(), null, pretty ? 2 : undefined);
  }

  canUndo(): boolean {
    return this.options.features.history && this.historyIndex > 0;
  }

  canRedo(): boolean {
    return (
      this.options.features.history &&
      this.historyIndex < this.history.length - 1
    );
  }

  async saveProject(options?: { download?: boolean }): Promise<void> {
    const project = this.exportProject();
    const config = this.options.ui.topBar;
    this.lastSaveError = undefined;

    try {
      await persistExportedProject(project, Boolean(this.options.features.validation));
      void config?.onSave?.(project);
      if (options?.download) {
        config?.onExport?.(project);
        this.downloadProjectJson();
      }
      this.markSaved();
      ToastController.success(this.rootContainer.ownerDocument, getMessages().toast.saved);
    } catch (error) {
      this.lastSaveError =
        error instanceof Error ? error.message : String(error);
      this.topBarMount?.refresh();
      throw error;
    }
  }

  getLastSaveError(): string | undefined {
    return this.lastSaveError;
  }

  getPersistencePreferences() {
    return loadPersistencePreferences();
  }

  getEditorUiPreferences(): EditorUiPreferences {
    return JSON.parse(JSON.stringify(this.uiPreferences)) as EditorUiPreferences;
  }

  applyEditorUiPreferences(prefs: EditorUiPreferences): void {
    this.uiPreferences = {
      ...prefs,
      features: {
        ...prefs.features,
        autoSaveInterval: Math.max(5_000, prefs.features.autoSaveInterval),
      },
    };
    saveEditorUiPreferences(this.uiPreferences);

    const mutable = this.options as {
      features: ResolvedEditorOptions["features"];
      ui: ResolvedEditorOptions["ui"] & {
        topBar?: ResolvedEditorOptions["ui"] extends { topBar: infer T }
          ? T | null
          : null;
        routes?: { syncWithPages: boolean } | null;
        layouts?: { enableVisualEditor: boolean } | null;
        pages?: { autoRenderFirstPage: boolean } | null;
        blocks?: {
          includeBuiltins: boolean;
          includeProjectComponents: boolean;
        } | null;
      };
    };

    mutable.features = {
      ...mutable.features,
      ...this.uiPreferences.features,
    };

    if (mutable.ui.enabled) {
      this.ensureTopBarConfigFromPreferences();

      if (mutable.ui.routes) {
        mutable.ui.routes.syncWithPages = this.uiPreferences.advanced.syncWithPages;
      }
      if (mutable.ui.layouts) {
        mutable.ui.layouts.enableVisualEditor =
          this.uiPreferences.advanced.enableVisualEditor;
      }
      if (mutable.ui.pages) {
        mutable.ui.pages.autoRenderFirstPage =
          this.uiPreferences.advanced.autoRenderFirstPage;
      }
      if (mutable.ui.blocks) {
        mutable.ui.blocks.includeBuiltins =
          this.uiPreferences.advanced.includeBuiltins;
        mutable.ui.blocks.includeProjectComponents =
          this.uiPreferences.advanced.includeProjectComponents;
        this.blocksMount?.update(this.blockLibrary);
      }
    }

    this.syncPanelDomFromPreferences();
    this.stopAutoSave();
    if (mutable.features.autoSave) {
      this.startAutoSave();
    }
    this.remountTopBar();
    this.syncCodeEditorAvailability();
    this.topBarMount?.refresh();
    this.topBarMount?.updateHistoryState();
  }

  private ensureTopBarConfigFromPreferences(): void {
    if (!this.options.ui.enabled) return;

    const mutable = this.options as {
      ui: ResolvedEditorOptions["ui"] & {
        topBar?: NonNullable<ResolvedEditorOptions["ui"] extends { topBar: infer T } ? T : never> | null;
      };
    };

    if (!this.uiPreferences.topBar.enabled) {
      mutable.ui.topBar = null;
      return;
    }

    const previous = mutable.ui.topBar;
    mutable.ui.topBar = {
      enabled: true,
      showUndoRedo: this.uiPreferences.topBar.showUndoRedo,
      showPreview: this.uiPreferences.topBar.showPreview,
      showCodeEditor: this.uiPreferences.topBar.showCodeEditor,
      showSettings: this.uiPreferences.topBar.showSettings,
      showSave: this.uiPreferences.topBar.showSave,
      showExport: this.uiPreferences.topBar.showExport,
      showImport: this.uiPreferences.topBar.showImport,
      showPageSelector: this.uiPreferences.topBar.showPageSelector,
      showPublishToggle: this.uiPreferences.topBar.showPublishToggle,
      saveDownloadsJson: this.uiPreferences.topBar.saveDownloadsJson,
      onSave: previous?.onSave,
      onExport: previous?.onExport,
      onImport: previous?.onImport,
    };
  }

  private isPanelPreferenceEnabled(panelId: ID): boolean {
    const key = panelPreferenceKeyFromPanelId(this.panelLayout, panelId);
    if (!key) return true;
    return this.uiPreferences.panels[key];
  }

  private reconcileActivePanelsAfterVisibilityChange(): void {
    for (const zone of ["left", "right"] as const) {
      const panelIds = this.panelLayout.zones[zone]?.panels ?? [];
      const visibleIds = panelIds.filter((panelId) =>
        this.isPanelPreferenceEnabled(panelId),
      );
      if (visibleIds.length === 0) continue;

      const activeId = this.state.panels?.activePanelByZone?.[zone];
      if (!activeId || !visibleIds.includes(activeId)) {
        const nextId = visibleIds[0]!;
        this.setActivePanel(zone, nextId);
        if (zone === "left") {
          this.leftRailMount?.setActive(nextId);
        } else {
          this.rightRailMount?.setActive(nextId);
        }
      }
    }
  }

  private syncZoneVisibilityFromPreferences(): void {
    const leftZone = this.rootContainer.querySelector(
      '[data-wm-zone="left"]',
    ) as HTMLElement | null;
    const rightZone = this.rootContainer.querySelector(
      '[data-wm-zone="right"]',
    ) as HTMLElement | null;

    if (leftZone) {
      const anyLeftVisible = LEFT_PANEL_PREFERENCE_KEYS.some(
        (key) => this.uiPreferences.panels[key],
      );
      leftZone.hidden = !anyLeftVisible;
    }

    if (rightZone) {
      const anyRightVisible =
        this.uiPreferences.panels.properties || this.uiPreferences.panels.api;
      rightZone.hidden = !anyRightVisible;
    }
  }

  private syncPanelDomFromPreferences(): void {
    if (!this.options.ui.enabled) return;

    for (const key of Object.keys(this.uiPreferences.panels) as EditorPanelPreferenceKey[]) {
      const enabled = this.uiPreferences.panels[key];
      const panelId = resolvePanelIdForPreference(
        this.options.ui,
        key,
        this.panelLayout,
      );
      if (!panelId) continue;

      const railBtn = this.rootContainer.querySelector(
        `.${ZONE_RAIL_BTN_CLASS}[data-panel-id="${panelId}"]`,
      ) as HTMLElement | null;
      if (railBtn) {
        railBtn.hidden = !enabled;
        railBtn.style.display = enabled ? "" : "none";
      }

      const panelEl = this.rootContainer.querySelector(
        `[${EDITOR_PANEL_ATTR}="${panelId}"]`,
      ) as HTMLElement | null;
      if (panelEl) {
        panelEl.hidden = !enabled;
        if (!enabled) {
          panelEl.classList.remove(ZONE_RAIL_PANEL_CLASS);
          panelEl.style.display = "none";
        } else {
          panelEl.style.removeProperty("display");
        }
      }
    }

    this.reconcileActivePanelsAfterVisibilityChange();
    this.syncZoneVisibilityFromPreferences();

    const topBarHost = this.rootContainer.querySelector(
      "[data-wm-topbar]",
    ) as HTMLElement | null;
    if (topBarHost) {
      topBarHost.hidden = !this.uiPreferences.topBar.enabled;
      topBarHost.style.display = this.uiPreferences.topBar.enabled ? "" : "none";
    }
  }

  private remountTopBar(): void {
    if (!this.options.ui.enabled) return;

    const centerZone = this.rootContainer.querySelector(
      '[data-wm-zone="center"]',
    ) as HTMLElement | null;
    if (!centerZone) return;

    if (this.topBarKeyDownHandler) {
      this.rootContainer.ownerDocument.removeEventListener(
        "keydown",
        this.topBarKeyDownHandler,
      );
      this.topBarKeyDownHandler = undefined;
    }

    this.topBarMount?.destroy();
    this.topBarMount = undefined;
    centerZone.querySelector("[data-wm-topbar]")?.remove();

    if (!this.uiPreferences.topBar.enabled) {
      return;
    }

    this.ensureTopBarConfigFromPreferences();
    if (!this.options.ui.topBar) {
      return;
    }

    this.mountTopBar();
  }

  exportProjectToFile(): void {
    const project = this.exportProject();
    const config = this.options.ui.topBar;
    config?.onExport?.(project);
    this.downloadProjectJson();
    ToastController.success(this.rootContainer.ownerDocument, getMessages().toast.exportedJson);
  }

  exportStaticSiteToFile(
    publishedOnly = false,
    resolveContentApi = false,
  ): void {
    void this.prepareProjectForStaticExport(resolveContentApi)
      .then((project) => {
        const result = downloadStaticSiteZip(project, {
          publishedOnly,
          themeCss: this.exportThemeCss(),
          resolveContentApi,
        });
        const endpointCount = resolveContentApi
          ? countEmbeddedApiEndpoints(project)
          : 0;
        this.toastSuccess(
          resolveContentApi
            ? getMessages().toast.exportedZipLiveSummary(
                result.pageCount,
                result.assetCount,
                endpointCount,
              )
            : getMessages().toast.exportedZipSummary(
                result.pageCount,
                result.assetCount,
              ),
        );
        if (result.skippedPageCount > 0) {
          this.toastError(getMessages().toast.exportPartial(result.skippedPageCount));
        }
      })
      .catch((error) => {
        console.warn("[Editor] Site ZIP dışa aktarılamadı:", error);
        this.toastError(
          getMessages().toast.exportFailedDetail(
            this.errorMessage(error, getMessages().toast.exportFailed),
          ),
        );
      });
  }

  private async prepareProjectForStaticExport(
    resolveContentApi: boolean,
  ): Promise<ProjectSchema> {
    return prepareProjectForStaticExport(this.exportProject(), resolveContentApi);
  }

  async importProjectFromFile(file: File): Promise<void> {
    try {
      const text = await file.text();
      const parsed = parseAndValidateImportedProject(
        text,
        Boolean(this.options.features.validation),
      );
      this.importProject(parsed);
      const pages = this.project.pages ?? [];
      const currentExists = pages.some((page) => page.id === this.state.currentPage);
      if (!currentExists && pages.length > 0) {
        this.renderPage(pages[0]!.id);
      } else {
        this.refreshCurrentPageCanvas();
      }
      this.syncPageList();
      this.routesMount?.update();
      this.navigationsMount?.update();
      this.assetsMount?.update();
      this.layoutsMount?.update();
      this.componentsMount?.update();
      this.apiMount?.update();
      this.options.ui.topBar?.onImport?.(this.project);
      this.toastSuccess(getMessages().toast.imported);
    } catch (error) {
      console.warn("[Editor] Proje içe aktarılamadı:", error);
      this.toastError(
        getMessages().toast.importFailedDetail(
          this.errorMessage(error, getMessages().toast.importFailed),
        ),
      );
      throw error;
    }
  }

  toggleCurrentPagePublished(): void {
    const pageId = this.state.currentPage;
    if (!pageId) return;
    const page = this.getPageOrThrow(pageId);
    this.updatePage(pageId, { published: page.published !== true });
  }

  /**
   * Projeyi yükler
   */
  importProject(project: ProjectSchema): void {
    this.setProject(project);
    this.emit('project:imported', { project: this.project });
  }

  /**
   * Undo işlemi
   */
  undo(): boolean {
    if (!this.options.features.history || this.historyIndex <= 0) {
      return false;
    }

    this.historyIndex--;
    this.project = this.cloneProject(this.history[this.historyIndex]);
    this.markDirty();
    this.emit('history:undo', { project: this.project });
    this.syncAfterHistoryChange();
    return true;
  }

  /**
   * Redo işlemi
   */
  redo(): boolean {
    if (!this.options.features.history || this.historyIndex >= this.history.length - 1) {
      return false;
    }

    this.historyIndex++;
    this.project = this.cloneProject(this.history[this.historyIndex]);
    this.markDirty();
    this.emit('history:redo', { project: this.project });
    this.syncAfterHistoryChange();
    return true;
  }

  /**
   * Geçmişi temizler
   */
  clearHistory(): void {
    this.history = [this.cloneProject(this.project)];
    this.historyIndex = 0;
    this.emit('history:cleared', {});
  }

  /**
   * Projeyi geçmişe kaydeder
   */
  private saveToHistory(): void {
    if (!this.options.features.history) return;

    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }

    this.history.push(this.cloneProject(this.project));
    this.historyIndex = this.history.length - 1;

    if (this.history.length > 100) {
      this.history.shift();
      this.historyIndex--;
    }
  }

  /**
   * Durumu "değiştirilmiş" olarak işaretler
   */
  private markDirty(): void {
    this.updateState({ isDirty: true });
    this.topBarMount?.refresh();
  }

  /**
   * Durumu "kaydedilmiş" olarak işaretler
   */
  markSaved(): void {
    this.updateState({ isDirty: false, lastSaved: this.now() });
    this.emit('project:saved', { project: this.project });
    this.topBarMount?.refresh();
  }

  /**
   * Otomatik kaydetmeyi başlatır
   */
  private startAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
    }

    this.autoSaveTimer = window.setInterval(() => {
      if (this.state.isDirty) {
        void this.saveProject().catch(() => {
          const doc = this.rootContainer.ownerDocument;
          ToastController.error(doc, getMessages().toast.saveFailed);
        });
      }
    }, this.options.features.autoSaveInterval);
  }

  /**
   * Otomatik kaydetmeyi durdurur
   */
  stopAutoSave(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = undefined;
    }
  }

  // ============================================
  // Layout Yönetimi
  // ============================================

  /**
   * Layout ekler
   */
  addLayout(layout: Layout): void {
    const layouts = [...(this.project.layouts || []), layout];
    this.commitProject({ ...this.project, layouts });
    this.emit('layout:created', { layout });
  }

  /**
   * Layout günceller
   */
  updateLayout(layoutId: ID, updates: Partial<Layout>): void {
    const { items, updated } = this.updateCollection(this.project.layouts, layoutId, layout => ({
      ...layout,
      ...updates,
      id: layoutId,
      updatedAt: this.now(),
    }), `Layout bulunamadı: ${layoutId}`);

    this.commitProject({ ...this.project, layouts: items });
    this.emit('layout:updated', { layout: updated });
  }

  /**
   * Layout siler
   */
  removeLayout(layoutId: ID): void {
    const { items } = this.removeFromCollection(this.project.layouts, layoutId, `Layout bulunamadı: ${layoutId}`);
    this.commitProject({ ...this.project, layouts: items });
    this.emit('layout:deleted', { layoutId });
  }

  /**
   * Layout'u sayfaya uygular
   */
  applyLayout(layoutId: ID, pageId: ID): void {
    this.getLayoutOrThrow(layoutId);
    this.updatePage(pageId, { layout: layoutId });
    this.emit('layout:applied', { layoutId, pageId });
  }

  /**
   * Sayfa için çözümlenen layout kimliği (sayfa → route → varsayılan)
   */
  getResolvedLayoutIdForPage(pageId: ID): ID | undefined {
    const page = this.getPageOrThrow(pageId);
    return resolvePageLayoutId(page, this.project);
  }

  private buildCanvasContent(page: Page): HTMLElementTypes[] {
    return buildCanvasContentForPage(page, this.project);
  }

  private refreshCurrentPageCanvas(): void {
    if (this.state.componentEditMode) {
      this.renderComponentCanvas(this.state.componentEditMode);
      return;
    }

    if (this.state.layoutEditMode) {
      this.renderLayoutCanvas(this.state.layoutEditMode);
      return;
    }

    const pageId = this.state.currentPage;
    if (pageId) this.renderPage(pageId);
  }

  renderComponentCanvas(componentId: ID): void {
    const component = this.project.components?.find((entry) => entry.id === componentId);
    if (!component) return;

    JsonConverter.renderAll([component.element], this.canvasContainer);
    this.syncSelectedElementAfterComponentRender(component);
    this.canvasSelectionMount?.refreshHighlight();
    this.canvasResizeMount?.refresh();
    this.applyRuntimeStylesToCanvas(undefined, componentId);
    applyEffectiveStylesToContainer(
      this.canvasContainer,
      [component.element],
      this.getCanvasViewport(),
      this.getStyleBindContext(),
    );
    this.syncCodeEditorFromModel();
    this.canvasEmptyMount?.refresh();
    this.emit("component:canvas-rendered", { componentId, component });
  }

  private commitComponentElement(
    componentId: ID,
    element: HTMLElementTypes,
    createdElement?: HTMLElementTypes,
  ): void {
    this.updateComponent(componentId, { element });

    if (this.state.componentEditMode === componentId) {
      this.renderComponentCanvas(componentId);
      this.highlightCanvasElement(this.resolveElementDomId(createdElement));
    }

    this.syncBlocksFromProject();

    if (createdElement) {
      this.emit("element:created", { element: createdElement, componentId });
    }
  }

  private addElementToComponent(componentId: ID, element: HTMLElementTypes): void {
    const component = getComponentOrThrow(this.project, componentId);
    const root = component.element;
    const tag = String(root.tag).toLowerCase();
    const canAppendChild =
      Boolean(root.children) ||
      tag === "div" ||
      tag === "section" ||
      tag === "article" ||
      tag === "main" ||
      tag === "header" ||
      tag === "footer" ||
      tag === "nav" ||
      tag === "aside" ||
      tag === "form";

    if (canAppendChild) {
      const nextRoot: HTMLElementTypes = {
        ...root,
        children: [...(root.children ?? []), element],
      };
      this.commitComponentElement(componentId, nextRoot, element);
      return;
    }

    this.commitComponentElement(componentId, element, element);
  }

  private syncSelectedElementAfterComponentRender(component: Component): void {
    const selectedId = this.state.selectedElement;
    if (!selectedId) return;

    const found = findElementInComponent(component, selectedId);
    if (!found) {
      this.updateState({ selectedElement: undefined });
      this.emit("element:selected", { elementId: null, element: null });
      this.inspectorMount?.refresh();
      return;
    }

    this.emit("element:selected", {
      elementId: selectedId,
      element: found.element,
      componentId: component.id,
      source: "component",
    });
  }

  private downloadProjectJson(pretty = true): void {
    const json = this.exportProjectJson(pretty);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = (this.project.metadata.name || "proje")
      .trim()
      .replace(/[^\w\-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "proje";
    anchor.href = url;
    anchor.download = `${safeName}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private syncAfterHistoryChange(): void {
    const activeThemeId = ThemeLibraryController.getActiveThemeId(this.project);
    this.applyTheme(activeThemeId);

    this.refreshCurrentPageCanvas();
    this.syncPageList();
    this.inspectorMount?.refresh();
    this.themeMount?.refresh();
    this.syncBlocksFromProject();
    this.routesMount?.update();
    this.navigationsMount?.update();
    this.assetsMount?.update();
    this.layoutsMount?.update();
    this.componentsMount?.update();
    this.apiMount?.update();
    this.topBarMount?.refresh();
    this.topBarMount?.updateHistoryState();
  }

  private isEditorShortcutBlocked(): boolean {
    if (
      this.settingsOverlayClose ||
      this.previewOverlayClose ||
      this.assetPickerClose
    ) {
      return true;
    }
    return Boolean(this.rootContainer.querySelector(".wm-modal-overlay"));
  }

  private mountTopBarKeyboardShortcuts(): void {
    const doc = this.rootContainer.ownerDocument;
    this.topBarKeyDownHandler = (event: KeyboardEvent) => {
      if (this.isEditorShortcutBlocked()) return;
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;

      if (event.key === "s" || event.key === "S") {
        event.preventDefault();
        if (event.shiftKey) {
          this.exportProjectToFile();
          return;
        }
        const config = this.options.ui.topBar;
        void this.saveProject({
          download: config?.saveDownloadsJson ?? false,
        }).catch((error) => {
          this.toastError(
            getMessages().toast.saveFailedDetail(
              this.errorMessage(error, getMessages().toast.saveFailed),
            ),
          );
        });
        return;
      }

      if (event.key === "z" || event.key === "Z") {
        event.preventDefault();
        if (event.shiftKey) {
          this.redo();
        } else {
          this.undo();
        }
        return;
      }

      if (event.key === "y" || event.key === "Y") {
        event.preventDefault();
        this.redo();
      }
    };
    doc.addEventListener("keydown", this.topBarKeyDownHandler);
  }

  private openPreviewInNewTab(): void {
    const pageId = this.state.currentPage;
    if (!pageId) return;

    void (async () => {
      try {
        let project = this.exportProject();
        project = await ContentApiRuntimeController.resolveLivePreviewProject(
          project,
          this.getTheme(),
        );
        const page = project.pages?.find((entry) => entry.id === pageId);
        if (!page) {
          this.toastError(getMessages().toast.previewFailed);
          return;
        }

        const renderResult = RenderControllers.renderPage(page);
        if (renderResult.status !== "completed") {
          console.warn("[Editor] Önizleme HTML üretilemedi", renderResult.errors);
          this.toastError(getMessages().toast.previewFailed);
          return;
        }
        const themeCss = this.exportThemeCss();
        const runtimeCss = StylesheetRuntimeController.collectRuntimeCss(project, {
          pageId,
        });
        const runtimeScripts = ScriptRuntimeController.buildPreviewScriptMarkup(project, {
          pageId,
          pageContent: page.content ?? [],
        });
        const combinedCss = [themeCss, runtimeCss].filter(Boolean).join("\n\n");
        const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${page.title}</title><style>${combinedCss}</style>${runtimeScripts}</head><body>${renderResult.output}</body></html>`;
        const blob = new Blob([html], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener,noreferrer");
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch (error) {
        console.warn("[Editor] Önizleme açılamadı:", error);
        this.toastError(
          getMessages().toast.exportFailedDetail(
            this.errorMessage(error, getMessages().toast.previewFailed),
          ),
        );
      }
    })();
  }

  private applyRuntimeStylesToCanvas(pageId?: ID, componentId?: ID): void {
    const doc = this.canvasContainer?.ownerDocument ?? document;
    const resolvedPageId = pageId ?? this.state.currentPage;
    let pageContent: HTMLElementTypes[] | undefined;

    const activeComponentId = componentId ?? this.state.componentEditMode;

    if (activeComponentId) {
      const component = this.project.components?.find(
        (entry) => entry.id === activeComponentId,
      );
      pageContent = component ? [component.element] : undefined;
    } else if (resolvedPageId) {
      try {
        const page = this.getPageOrThrow(resolvedPageId);
        pageContent = this.buildCanvasContent(page);
      } catch {
        pageContent = undefined;
      }
    }

    StylesheetRuntimeController.applyRuntimeStyles(doc, this.project, {
      pageId: resolvedPageId,
      componentId: activeComponentId,
      pageContent,
      useCanvasViewportQueries: true,
      // Proje geneli CSS (picnic vb.) editör panellerini bozmasın
      scopeToCanvas: true,
    });
    ScriptRuntimeController.applyRuntimeScripts(doc, this.project, {
      pageId: resolvedPageId,
      componentId: activeComponentId,
      pageContent,
    });
    void (activeComponentId
      ? ComponentDataRuntimeController.applyComponentEditCanvasBindings(
          this.canvasContainer,
          this.project,
          activeComponentId,
          { editorPreview: true },
        )
      : ComponentDataRuntimeController.applyComponentDataBindings(doc, this.project, {
          editorPreview: true,
        }));
    void ContentApiRuntimeController.applyDataBindings(doc, this.project, {
      editorPreview: true,
    });
  }

  /**
   * Stil paneli: element class'larını çözmek için runtime + layout CSS
   * (seçim başına cache — büyük Tailwind CSS'i tekrar toplama)
   */
  private stylePanelCssEpoch = 0;
  private stylePanelCssCache: { key: string; css: string } | undefined;

  collectStylesheetCssForStylePanel(_element?: HTMLElementTypes): string {
    const key = [
      this.stylePanelCssEpoch,
      this.state.currentPage ?? "",
      this.state.componentEditMode ?? "",
      this.state.layoutEditMode ?? "",
    ].join("|");

    if (this.stylePanelCssCache?.key === key) {
      return this.stylePanelCssCache.css;
    }

    const resolvedPageId = this.state.currentPage;
    const activeComponentId = this.state.componentEditMode;
    let pageContent: HTMLElementTypes[] | undefined;

    if (activeComponentId) {
      const component = this.project.components?.find(
        (entry) => entry.id === activeComponentId,
      );
      pageContent = component ? [component.element] : undefined;
    } else if (resolvedPageId) {
      try {
        const page = this.getPageOrThrow(resolvedPageId);
        pageContent = this.buildCanvasContent(page);
      } catch {
        pageContent = undefined;
      }
    }

    const chunks: string[] = [
      StylesheetRuntimeController.collectRuntimeCss(this.project, {
        pageId: resolvedPageId,
        componentId: activeComponentId ?? undefined,
        pageContent,
      }),
    ];

    const layoutEditId = this.state.layoutEditMode;
    if (layoutEditId) {
      const layout = this.project.layouts?.find((l) => l.id === layoutEditId);
      const layoutCss = (layout as { styles?: string } | undefined)?.styles?.trim();
      if (layoutCss) chunks.push(layoutCss);
    }

    const css = chunks.filter(Boolean).join("\n\n");
    this.stylePanelCssCache = { key, css };
    return css;
  }

  private invalidateStylePanelCssCache(): void {
    this.stylePanelCssEpoch += 1;
    this.stylePanelCssCache = undefined;
  }

  private async applyLivePreviewDataBindings(
    doc: Document,
    pageId: ID,
    scopeRoot?: HTMLElement,
    editorPreview = true,
    project: ProjectSchema = this.project,
  ): Promise<void> {
    const bindingScope = { scopeRoot, editorPreview };
    const componentEditId = this.state.componentEditMode;
    if (componentEditId && this.canvasContainer) {
      await ComponentDataRuntimeController.applyComponentEditCanvasBindings(
        this.canvasContainer,
        project,
        componentEditId,
      );
    } else {
      await ComponentDataRuntimeController.applyComponentDataBindings(
        doc,
        project,
        bindingScope,
      );
    }
    await ContentApiRuntimeController.applyDataBindings(doc, project, bindingScope);
  }

  // ============================================
  // Panel Yönetimi
  // ============================================

  getPanelLayout(): Readonly<EditorPanelLayout> {
    return {
      ...this.panelLayout,
      panels: [...this.panelLayout.panels],
      zones: { ...this.panelLayout.zones },
    };
  }

  getPanelState(): Readonly<EditorPanelState> {
    return {
      ...this.panelState,
      activePanelByZone: { ...this.panelState.activePanelByZone },
      panels: { ...this.panelState.panels },
    };
  }

  getPanels(): readonly EditorPanel[] {
    return [...this.panelLayout.panels];
  }

  addPanel(input: EditorPanelInput): void {
    this.panelLayout = PanelControllers.addPanel(this.panelLayout, input);
    this.syncPanelStateFromLayout();
    const panel = this.panelLayout.panels.find((p) => p.id === input.id);
    this.emit('panel:created', { panel, input });
  }

  updatePanel(panelId: ID, patch: Partial<EditorPanelInput>): void {
    this.panelLayout = PanelControllers.updatePanel(
      this.panelLayout,
      panelId,
      patch,
    );
    this.syncPanelStateFromLayout();
    const panel = this.panelLayout.panels.find((p) => p.id === panelId);
    this.emit('panel:updated', { panelId, panel, patch });
  }

  removePanel(panelId: ID): void {
    this.panelLayout = PanelControllers.removePanel(this.panelLayout, panelId);
    this.syncPanelStateFromLayout();
    this.emit('panel:deleted', { panelId });
  }

  togglePanel(panelId: ID): void {
    this.panelState = PanelControllers.togglePanel(this.panelState, panelId);
    this.updateState({ panels: this.panelState });
    this.emit('panel:visibility:changed', {
      panelId,
      visible: this.panelState.panels[panelId]?.visible,
    });
  }

  setPanelVisible(panelId: ID, visible: boolean): void {
    this.panelState = PanelControllers.setPanelVisible(
      this.panelState,
      panelId,
      visible,
    );
    this.updateState({ panels: this.panelState });
    this.emit('panel:visibility:changed', { panelId, visible });
  }

  resizePanel(panelId: ID, size: number): void {
    this.panelState = PanelControllers.resizePanel(
      this.panelState,
      panelId,
      size,
    );
    this.updateState({ panels: this.panelState });
    this.emit('panel:size:changed', { panelId, size });
  }

  setActivePanel(zone: PanelZone, panelId: ID): void {
    this.panelState = PanelControllers.setActivePanel(
      this.panelState,
      zone,
      panelId,
    );
    this.updateState({ panels: this.panelState });
    this.emit('panel:active:changed', { zone, panelId });
  }

  /**
   * Sol panelde Bloklar sekmesini açar (component düzenleme sırasında element eklemek için)
   */
  focusBlocksPanel(): void {
    this.activateLeftPanel(this.resolveBlocksPanelId());
  }

  private activateLeftPanel(panelId: ID): void {
    if (!this.panelState.panels[panelId]) return;
    this.setActivePanel("left", panelId);
    this.leftRailMount?.setActive(panelId);
  }

  private prepareEditWorkspaceWithBlocksPanel(): void {
    const blocksPanelId = this.resolveBlocksPanelId();
    const currentLeft = this.state.panels?.activePanelByZone?.left;

    if (currentLeft && currentLeft !== blocksPanelId) {
      this.leftPanelBeforeEditMode = currentLeft;
    }

    this.activateLeftPanel(blocksPanelId);
  }

  private restoreLeftPanelAfterEdit(): void {
    const restoreId = this.leftPanelBeforeEditMode;
    this.leftPanelBeforeEditMode = undefined;

    if (!restoreId || !this.panelState.panels[restoreId]) {
      return;
    }

    this.activateLeftPanel(restoreId);
  }

  // ============================================
  // Theme Yönetimi
  // ============================================

  /**
   * Tema kütüphanesini döndürür
   */
  getThemes(): readonly Theme[] {
    return filterOutDisabledExtensionContent(
      ThemeLibraryController.getThemes(this.project),
      this.project,
    );
  }

  /**
   * Aktif proje temasını döndürür
   */
  getTheme(): Theme | null {
    return JSON.parse(
      JSON.stringify(ThemeLibraryController.getActiveTheme(this.project)),
    ) as Theme;
  }

  /**
   * Aktif temayı değiştirir
   */
  setActiveTheme(themeId: ID): void {
    const next = ThemeLibraryController.setActiveTheme(this.project, themeId);
    this.commitProject(next);
    this.applyTheme(themeId);
    this.themeMount?.refresh();
  }

  getThemeFamilies(): ReturnType<typeof ThemeLibraryController.listFamilies> {
    return ThemeLibraryController.listFamilies(this.getThemes());
  }

  setActiveFamily(familyId: ID, mode: Theme["mode"] = "light"): void {
    const next = ThemeLibraryController.setActiveFamily(
      this.project,
      familyId,
      mode ?? "light",
    );
    this.commitProject(next);
    this.applyTheme(ThemeLibraryController.getActiveThemeId(next));
    this.themeMount?.refresh();
  }

  createThemeFamily(name: string, primary: string): void {
    const next = ThemeLibraryController.createFamily(this.project, { name, primary });
    this.commitProject(next);
    const active = ThemeLibraryController.getActiveTheme(next);
    this.applyTheme(active.id);
    this.emit("theme:created", { theme: active });
    this.themeMount?.refresh();
  }

  removeThemeFamily(familyId?: ID): void {
    const active = ThemeLibraryController.getActiveTheme(this.project);
    const target =
      familyId ??
      active.familyId ??
      ThemeLibraryController.listFamilies(this.project)[0]?.id;
    if (!target) return;
    const next = ThemeLibraryController.removeFamily(this.project, target);
    this.commitProject(next);
    this.applyTheme();
    this.emit("theme:deleted", { themeId: target });
    this.themeMount?.refresh();
  }

  openCreateThemeFamilyModal(): void {
    this.openEditorModal({
      config: THEME_FAMILY_CREATE_MODAL,
      initialValues: { name: "Yeni Tema", primary: "#16a34a" },
      onSubmit: ({ values }) => {
        const name = String(values.name ?? "").trim();
        const primary = String(values.primary ?? "").trim();
        if (!name || !primary) return;
        this.createThemeFamily(name, primary);
      },
    });
  }

  /**
   * Theme ekler (kütüphaneye)
   */
  addTheme(theme: Theme, makeActive = false): void {
    const normalized = ThemeControllers.refreshVariables(theme);
    const next = ThemeLibraryController.addTheme(this.project, normalized, makeActive);
    this.commitProject(next);
    this.applyTheme(ThemeLibraryController.getActiveThemeId(next));
    this.emit("theme:created", { theme: normalized });
    this.themeMount?.refresh();
  }

  /**
   * Preset'ten yeni tema oluşturur
   */
  createTheme(name?: string, preset: "light" | "dark" = "light"): void {
    const next = ThemeLibraryController.createFromPreset(this.project, preset, name);
    this.commitProject(next);
    const active = ThemeLibraryController.getActiveTheme(next);
    this.applyTheme(active.id);
    this.emit("theme:created", { theme: active });
    this.themeMount?.refresh();
  }

  /**
   * Temayı kopyalar
   */
  duplicateTheme(themeId?: ID): void {
    const targetId =
      themeId ?? ThemeLibraryController.getActiveThemeId(this.project);
    const next = ThemeLibraryController.duplicateTheme(this.project, targetId);
    this.commitProject(next);
    this.emit("theme:created", { theme: ThemeLibraryController.getActiveTheme(next) });
    this.themeMount?.refresh();
  }

  /**
   * Temayı siler
   */
  removeTheme(themeId?: ID): void {
    const targetId =
      themeId ?? ThemeLibraryController.getActiveThemeId(this.project);
    const next = ThemeLibraryController.removeTheme(this.project, targetId);
    this.commitProject(next);
    this.applyTheme();
    this.emit("theme:deleted", { themeId: targetId });
    this.themeMount?.refresh();
  }

  /**
   * Aktif temayı günceller
   */
  updateTheme(updates: Partial<Theme>): void {
    const activeId = ThemeLibraryController.getActiveThemeId(this.project);
    const next = ThemeLibraryController.updateThemeInLibrary(this.project, activeId, {
      ...updates,
      updatedAt: this.now(),
    });
    const updatedTheme = ThemeLibraryController.getActiveTheme(next);

    this.commitProject(next);
    this.applyTheme(activeId);
    this.emit("theme:updated", { theme: updatedTheme });
    this.themeMount?.refresh();
  }

  /**
   * Tema CSS çıktısı üretir
   */
  exportThemeCss(themeId?: ID): string {
    const targetId =
      themeId ?? ThemeLibraryController.getActiveThemeId(this.project);
    const theme = ThemeLibraryController.getThemes(this.project).find(
      (item) => item.id === targetId,
    );
    if (!theme) {
      throw new Error(`Theme bulunamadı: ${targetId}`);
    }
    return ThemeControllers.toCss(theme);
  }

  /**
   * Theme'i uygular
   */
  applyTheme(themeId?: ID): void {
    const themes = ThemeLibraryController.getThemes(this.project);
    const targetThemeId =
      themeId ?? ThemeLibraryController.getActiveThemeId(this.project);
    const theme = themes.find((item) => item.id === targetThemeId);

    if (!theme) {
      throw new Error(`Theme bulunamadı: ${targetThemeId}`);
    }

    const doc = this.rootContainer.ownerDocument;
    ThemeRuntimeController.applyThemeToTargets(
      doc,
      [this.rootContainer, this.canvasContainer],
      theme,
      themes,
    );

    this.emit("theme:applied", { themeId: targetThemeId, theme });
    this.emit("theme:changed", { themeId: targetThemeId });
  }

  // ============================================
  // Route Yönetimi
  // ============================================

  /**
   * Route ekler
   */
  addRoute(route: Route): void {
    const routes = [...(this.project.routes || []), route];
    this.commitProject({ ...this.project, routes });
    this.emit('route:created', { route });
  }

  /**
   * Route günceller
   */
  updateRoute(routeId: ID, updates: Partial<Route>): void {
    const { items, updated } = this.updateCollection(this.project.routes, routeId, route => ({
      ...route,
      ...updates,
      id: routeId,
    }), `Route bulunamadı: ${routeId}`);

    this.commitProject({ ...this.project, routes: items });
    this.emit('route:updated', { route: updated });
  }

  /**
   * Route siler
   */
  removeRoute(routeId: ID): void {
    const { items } = this.removeFromCollection(this.project.routes, routeId, `Route bulunamadı: ${routeId}`);
    this.commitProject({ ...this.project, routes: items });
    this.emit('route:deleted', { routeId });
  }

  reorderRoute(
    sourceId: ID,
    targetId: ID,
    position: RouteInsertPosition,
  ): void {
    const routes = this.project.routes ?? [];
    const next = moveRoute(routes, sourceId, targetId, position);
    if (!next) {
      return;
    }

    this.commitProject({ ...this.project, routes: next });
    this.routesMount?.update();
  }

  insertRouteLinkToPage(routeId: ID, pageId?: ID): void {
    const route = findRouteInTree(this.project.routes ?? [], routeId);
    if (!route) {
      return;
    }

    this.addElement(
      {
        tag: "a",
        innerHTML: "",
        attributes: {
          href: route.path,
          "data-route-id": route.id,
          class: "route-link",
        },
        content: route.name,
      } as HTMLElementTypes,
      pageId,
    );
  }

  /**
   * Route'a göre sayfayı render eder
   */
  navigate(path: Path): void {
    const route = this.project.routes?.find((r: { path: any; }) => r.path === path);
    if (!route) {
      throw new Error(`Route bulunamadı: ${path}`);
    }

    if (route.page) {
      this.renderPage(route.page);
      this.emit('route:navigated', { route, path });
      this.emit('route:changed', { route, path });
    } else if (route.redirect) {
      this.navigate(route.redirect);
    }
  }

  // ============================================
  // Navigation Yönetimi
  // ============================================

  /**
   * Navigation ekler
   */
  addNavigation(navigation: Navigation): void {
    const navigations = [...(this.project.navigations || []), navigation];
    this.commitProject({ ...this.project, navigations });
    this.emit('navigation:created', { navigation });
  }

  /**
   * Navigation günceller
   */
  updateNavigation(navigationId: ID, updates: Partial<Navigation>): void {
    const { items, updated } = this.updateCollection(this.project.navigations, navigationId, navigation => ({
      ...navigation,
      ...updates,
      id: navigationId,
    }), `Navigation bulunamadı: ${navigationId}`);

    this.commitProject({ ...this.project, navigations: items });
    this.emit('navigation:updated', { navigation: updated });
  }

  reorderNavigationItem(
    navigationId: ID,
    sourceId: ID,
    targetId: ID,
    position: NavInsertPosition,
  ): void {
    const navigation = this.getNavigationOrThrow(navigationId);
    const items = moveNavigationItem(navigation.items, sourceId, targetId, position);
    if (!items) {
      return;
    }

    this.updateNavigation(navigationId, { items });
  }

  insertNavigationToPage(navigationId: ID, pageId?: ID): void {
    const navigation = this.getNavigationOrThrow(navigationId);
    this.addElement(this.createNavigationElement(navigation), pageId);
  }

  insertNavigationItemToPage(
    navigationId: ID,
    itemId: ID,
    pageId?: ID,
  ): void {
    const navigation = this.getNavigationOrThrow(navigationId);
    const item = findNavigationItem(navigation.items, itemId);
    if (!item) {
      return;
    }

    this.addElement(this.createNavigationItemElement(item), pageId);
  }

  /**
   * Navigation siler
   */
  removeNavigation(navigationId: ID): void {
    const { items } = this.removeFromCollection(this.project.navigations, navigationId, `Navigation bulunamadı: ${navigationId}`);
    this.commitProject({ ...this.project, navigations: items });
    this.emit('navigation:deleted', { navigationId });
  }

  /**
   * Navigation'ı render eder
   */
  renderNavigation(navigationId: ID, target?: HTMLElement | string): HTMLElement | null {
    const navigation = this.getNavigationOrThrow(navigationId);
    const renderTarget = target
      ? this.resolveContainer(target)
      : this.canvasContainer;
    const navElement = this.createNavigationElement(navigation);
    const rendered = JsonConverter.render(navElement, renderTarget);

    this.emit('navigation:rendered', { navigationId, navigation });
    return rendered as HTMLElement | null;
  }

  /**
   * Navigation'ı HTMLElement'e dönüştürür
   */
  private createNavigationElement(navigation: Navigation): HTMLElementTypes {
    const navTag = navigation.type === 'header' ? 'header'
      : navigation.type === 'footer' ? 'footer'
        : navigation.type === 'sidebar' ? 'aside'
          : 'nav';

    const items = navigation.items.map((item: any) => this.createNavigationItemElement(item));

    return {
      tag: navTag,
      innerHTML: '',
      attributes: {
        id: `nav-${navigation.id}`,
        class: `navigation navigation-${navigation.type}`,
        'data-navigation-id': navigation.id,
      },
      children: items,
    } as HTMLElementTypes;
  }

  /**
   * Navigation item'ı HTMLElement'e dönüştürür
   */
  private createNavigationItemElement(item: any): HTMLElementTypes {
    const link = item.route || item.url || '#';
    const children = item.children ? item.children.map((child: any) => this.createNavigationItemElement(child)) : undefined;

    return {
      tag: 'a',
      innerHTML: '',
      attributes: {
        href: link,
        'data-item-id': item.id,
        class: 'nav-item',
      },
      content: item.label,
      children,
    } as HTMLElementTypes;
  }

  // ============================================
  // Asset Yönetimi
  // ============================================

  /**
   * Asset ekler
   */
  addAsset(asset: Asset): void {
    const assets = [...(this.project.assets || []), asset];
    this.commitProject({ ...this.project, assets });
    this.emit('asset:created', { asset });
  }

  /**
   * Asset günceller
   */
  updateAsset(assetId: ID, updates: Partial<Asset>): void {
    const { items, updated } = this.updateCollection(this.project.assets, assetId, asset => ({
      ...asset,
      ...updates,
      id: assetId,
      updatedAt: this.now(),
    }), `Asset bulunamadı: ${assetId}`);

    this.commitProject({ ...this.project, assets: items });
    this.emit('asset:updated', { asset: updated });
  }

  /**
   * Asset siler
   */
  removeAsset(assetId: ID): void {
    const { items } = this.removeFromCollection(this.project.assets, assetId, `Asset bulunamadı: ${assetId}`);
    const globalStyleIds = this.project.config?.globalStyleAssetIds?.filter((id) => id !== assetId);
    const globalScriptIds = this.project.config?.globalScriptAssetIds?.filter((id) => id !== assetId);
    const styleChanged =
      globalStyleIds &&
      globalStyleIds.length !== (this.project.config?.globalStyleAssetIds?.length ?? 0);
    const scriptChanged =
      globalScriptIds &&
      globalScriptIds.length !== (this.project.config?.globalScriptAssetIds?.length ?? 0);
    const config =
      styleChanged || scriptChanged
        ? {
            ...(this.project.config ?? {}),
            ...(styleChanged ? { globalStyleAssetIds: globalStyleIds } : {}),
            ...(scriptChanged ? { globalScriptAssetIds: globalScriptIds } : {}),
          }
        : this.project.config;

    this.commitProject({ ...this.project, assets: items, config });
    this.emit('asset:deleted', { assetId });
    this.applyRuntimeStylesToCanvas();

    const prefs = loadPersistencePreferences();
    if (prefs.backend === "localStorage") {
      void deleteAssetBlob(prefs.localStorageKey, assetId).catch(() => undefined);
    }
  }

  /**
   * Asset'i döndürür
   */
  getAsset(assetId: ID): Asset | undefined {
    return this.project.assets?.find((a: { id: any; }) => a.id === assetId);
  }

  isAssetGlobalStyle(assetId: ID): boolean {
    return (this.project.config?.globalStyleAssetIds ?? []).includes(assetId);
  }

  setAssetGlobalStyle(assetId: ID, enabled: boolean): void {
    const asset = this.getAsset(assetId);
    if (!asset || asset.type !== "style") return;

    const current = new Set(this.project.config?.globalStyleAssetIds ?? []);
    if (enabled) {
      current.add(assetId);
    } else {
      current.delete(assetId);
    }

    const assets = (this.project.assets ?? []).map((entry) =>
      entry.id === assetId
        ? {
            ...entry,
            metadata: {
              ...entry.metadata,
              applyGlobally: enabled,
            },
            updatedAt: this.now(),
          }
        : entry,
    );

    const config = {
      ...(this.project.config ?? {}),
      globalStyleAssetIds: [...current],
    };

    this.commitProject({
      ...this.project,
      assets,
      config,
    });
    this.emit("asset:updated", {
      asset: assets.find((entry) => entry.id === assetId)!,
    });
    this.assetsMount?.update();
    this.applyRuntimeStylesToCanvas();
  }

  isAssetGlobalScript(assetId: ID): boolean {
    return (this.project.config?.globalScriptAssetIds ?? []).includes(assetId);
  }

  setAssetGlobalScript(assetId: ID, enabled: boolean): void {
    const asset = this.getAsset(assetId);
    if (!asset || asset.type !== "script") return;

    const current = new Set(this.project.config?.globalScriptAssetIds ?? []);
    if (enabled) {
      current.add(assetId);
    } else {
      current.delete(assetId);
    }

    const assets = (this.project.assets ?? []).map((entry) =>
      entry.id === assetId
        ? {
            ...entry,
            metadata: {
              ...entry.metadata,
              applyGlobally: enabled,
            },
            updatedAt: this.now(),
          }
        : entry,
    );

    const config = {
      ...(this.project.config ?? {}),
      globalScriptAssetIds: [...current],
    };

    this.commitProject({
      ...this.project,
      assets,
      config,
    });
    this.emit("asset:updated", {
      asset: assets.find((entry) => entry.id === assetId)!,
    });
    this.assetsMount?.update();
    this.applyRuntimeStylesToCanvas();
  }

  insertAssetToPage(assetId: ID, pageId?: ID): void {
    const asset = this.getAsset(assetId);
    if (!asset) {
      return;
    }

    if (asset.type === "script") {
      this.setAssetGlobalScript(assetId, true);
      return;
    }

    if (asset.type === "style") {
      this.setAssetGlobalStyle(assetId, true);
      return;
    }

    this.addElement(createElementFromAsset(asset), pageId);
  }

  /**
   * Asset yükler (upload simülasyonu)
   */
  uploadAsset(file: File, metadata?: Partial<Asset>): Promise<Asset> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const assetType = this.getAssetTypeFromMime(file.type) as Asset["type"];

        if (assetType === "style" && dataUrl) {
          const css = StylesheetRuntimeController.decodeStyleAssetContent(dataUrl);
          if (css && StylesheetRuntimeController.containsTailwindDirectives(css)) {
            console.warn(
              "[Editor] @tailwind direktifleri algılandı. Derlenmiş CSS yükleyin (npx @tailwindcss/cli -o output.css).",
            );
            ToastController.error(
              this.rootContainer.ownerDocument,
              getMessages().toast.htmlImportDirectivesBlocked,
            );
          }
        }

        const asset: Asset = {
          id: `asset-${Date.now()}` as ID,
          name: metadata?.name || file.name,
          type: assetType,
          path: dataUrl as Path,
          url: dataUrl,
          size: file.size,
          mimeType: file.type,
          metadata: metadata?.metadata,
          createdAt: this.now(),
          ...metadata,
        };

        this.addAsset(asset);
        this.emit('asset:uploaded', { asset });
        resolve(asset);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * MIME type'dan asset type'a dönüştürür
   */
  private getAssetTypeFromMime(mimeType: string): string {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType === 'text/css' || mimeType.includes('style')) return 'style';
    if (mimeType.includes('javascript') || mimeType.includes('script')) return 'script';
    if (mimeType.includes('font')) return 'font';
    if (mimeType.includes('icon')) return 'icon';
    return 'other';
  }

  // ============================================
  // Drag & Drop Yönetimi
  // ============================================

  /**
   * Drop zone kaydeder
   */
  registerDropZone(dropZone: DropZone): void {
    this.dropZones.set(dropZone.id, dropZone);
  }

  /**
   * Drop zone kaldırır
   */
  unregisterDropZone(dropZoneId: ID): void {
    this.dropZones.delete(dropZoneId);
  }

  /**
   * Drag işlemini başlatır
   */
  startDrag(element: HTMLElementTypes, elementId?: ID): void {
    if (!this.options.features.dragDrop) return;

    this.dragDropState = {
      isDragging: true,
      draggedElement: element,
      draggedElementId: elementId || null,
      dropTarget: null,
      dropZoneId: null,
      isValidDrop: false,
    };

    this.emit('dragdrop:started', { element, elementId });
  }

  /**
   * Drop işlemini gerçekleştirir
   */
  handleDrop(dropZoneId: ID, targetIndex?: number): boolean {
    if (!this.dragDropState.isDragging || !this.dragDropState.draggedElement) {
      return false;
    }

    const dropZone = this.dropZones.get(dropZoneId);
    if (!dropZone) return false;

    const isValid = this.validateDrop(this.dragDropState.draggedElement, dropZone);
    if (!isValid) {
      this.dragDropState = { ...this.dragDropState, isValidDrop: false };
      this.emit('dragdrop:ended', { success: false, dropZoneId });
      return false;
    }

    this.dragDropState = {
      ...this.dragDropState,
      isValidDrop: true,
      dropZoneId,
    };

    this.emit('element:dropped', {
      element: this.dragDropState.draggedElement,
      elementId: this.dragDropState.draggedElementId,
      dropZoneId,
      targetIndex,
    });

    this.emit('dragdrop:ended', { success: true, dropZoneId });

    this.dragDropState = {
      isDragging: false,
      draggedElement: null,
      draggedElementId: null,
      dropTarget: null,
      dropZoneId: null,
      isValidDrop: false,
    };

    return true;
  }

  /**
   * Drag işlemini iptal eder
   */
  cancelDrag(): void {
    this.draggedBlockId = null;
    this.dragDropState = {
      isDragging: false,
      draggedElement: null,
      draggedElementId: null,
      dropTarget: null,
      dropZoneId: null,
      isValidDrop: false,
    };

    this.emit('dragdrop:cancelled', {});
  }

  /**
   * Drop'un geçerli olup olmadığını kontrol eder
   */
  private validateDrop(element: HTMLElementTypes, dropZone: DropZone): boolean {
    if (!dropZone.validationRules || dropZone.validationRules.length === 0) {
      return true;
    }

    for (const rule of dropZone.validationRules) {
      if (rule.type === 'allowedTags' && rule.value) {
        const allowedTags = Array.isArray(rule.value) ? rule.value : [rule.value];
        if (!allowedTags.includes(element.tag)) {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Drag & Drop durumunu döndürür
   */
  getDragDropState(): Readonly<DragDropState> {
    return { ...this.dragDropState };
  }

  // ============================================
  // Validation Yönetimi
  // ============================================

  /**
   * Projeyi validate eder
   */
  validateProject(): ValidationResult {
    if (!this.options.features.validation) {
      return { valid: true, errors: [], warnings: [] };
    }

    this.emit('validation:started', { type: 'project' });
    const result = ProjectControllers.validate(this.project);

    if (result.valid) {
      this.emit('validation:completed', { type: 'project', result });
      this.emit('project:validated', { result });
    } else {
      this.emit('validation:failed', { type: 'project', result });
    }

    return result;
  }

  /**
   * Sayfayı validate eder
   */
  validatePage(pageId: ID): ValidationResult {
    if (!this.options.features.validation) {
      return { valid: true, errors: [], warnings: [] };
    }

    const page = this.project.pages?.find((p: { id: any; }) => p.id === pageId);
    if (!page) {
      return {
        valid: false,
        errors: [{ field: 'page', message: `Sayfa bulunamadı: ${pageId}`, code: 'NOT_FOUND' }],
        warnings: [],
      };
    }

    const errors: any[] = [];
    if (!page.title) {
      errors.push({ field: 'title', message: 'Sayfa başlığı gerekli', code: 'REQUIRED' });
    }
    if (!page.route) {
      errors.push({ field: 'route', message: 'Sayfa route gerekli', code: 'REQUIRED' });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  /**
   * Component'i validate eder
   */
  validateComponent(componentId: ID): ValidationResult {
    if (!this.options.features.validation) {
      return { valid: true, errors: [], warnings: [] };
    }

    const component = this.project.components?.find((c: { id: any; }) => c.id === componentId);
    if (!component) {
      return {
        valid: false,
        errors: [{ field: 'component', message: `Component bulunamadı: ${componentId}`, code: 'NOT_FOUND' }],
        warnings: [],
      };
    }

    return ComponentControllers.validate(component);
  }

  /**
   * Element'i validate eder
   */
  validateElement(element: HTMLElementTypes, rules?: ValidationRule[]): ValidationResult {
    if (!this.options.features.validation) {
      return { valid: true, errors: [], warnings: [] };
    }

    const errors: any[] = [];

    if (!element.tag) {
      errors.push({ field: 'tag', message: 'Element tag gerekli', code: 'REQUIRED' });
    }

    if (rules) {
      for (const rule of rules) {
        if (rule.type === 'required' && !element.content && (!element.children || element.children.length === 0)) {
          errors.push({
            field: 'content',
            message: rule.message || 'İçerik gerekli',
            code: 'REQUIRED',
            rule,
          });
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  // ============================================
  // Render Engine
  // ============================================

  /**
   * Render config ile render eder
   */
  renderWithConfig(element: HTMLElementTypes, config: RenderConfig): Promise<RenderResult> {
    return new Promise(resolve => {
      const startTime = performance.now();
      config.onRenderStart?.();
      this.emit('render:started', { element, config });

      try {
        if (config.validateBeforeRender) {
          const validation = this.validateElement(element);
          if (!validation.valid) {
            const result = this.renderErrorResult(validation.errors.map((e: { message: any; }) => e.message), startTime);
            config.onRenderError?.(new Error(validation.errors[0].message));
            this.emit('render:failed', { element, result });
            resolve(result);
            return;
          }
        }

        if (config.clearBeforeRender && config.target) {
          const target = typeof config.target === 'string'
            ? document.querySelector(config.target) as HTMLElement
            : config.target;
          target && (target.innerHTML = '');
        }

        const rendered = JsonConverter.render(element, config.target as any);
        const duration = performance.now() - startTime;
        const output = rendered instanceof HTMLElement ? rendered.outerHTML : "";
        const result = RenderControllers.createResult("completed", "html", output, { duration });

        config.onRenderComplete?.(rendered as HTMLElementTypes | null);
        this.emit('render:completed', { element, result });
        resolve(result);
      } catch (error) {
        const result = this.renderErrorResult(
          [error instanceof Error ? error.message : 'Bilinmeyen hata'],
          startTime,
        );
        config.onRenderError?.(error instanceof Error ? error : new Error('Bilinmeyen hata'));
        this.emit('render:failed', { element, result });
        resolve(result);
      }
    });
  }

  // ============================================
  // Factory Pattern
  // ============================================

  /**
   * Factory kaydeder
   */
  registerFactory<T = any>(name: string, factory: (...args: any[]) => T | Promise<T>): void {
    if (!this.options.features.factory) return;

    this.factoryRegistry.register(name, factory);
    this.emit('factory:registered', { name });
  }

  /**
   * Factory'den oluşturur
   */
  createFromFactory<T = any>(name: string, ...args: any[]): T | Promise<T> {
    if (!this.options.features.factory) {
      throw new Error('Factory desteği aktif değil');
    }

    const result = this.factoryRegistry.create(name, ...args);
    this.emit('factory:created', { name, args });
    return result;
  }

  /**
   * Factory'nin kayıtlı olup olmadığını kontrol eder
   */
  hasFactory(name: string): boolean {
    return this.factoryRegistry.has(name);
  }

  /**
   * Tüm factory'leri döndürür
   */
  getFactories(): readonly string[] {
    return this.factoryRegistry.getAll();
  }

  // ============================================
  // Builders
  // ============================================

  /**
   * HTMLElement builder döndürür
   */
  createElementBuilder(tag: keyof HTMLElementTagNameMap): HTMLElementBuilder {
    return new HTMLElementBuilder(tag);
  }

  /**
   * Component builder döndürür
   */
  createComponentBuilder(): ComponentBuilder {
    return new ComponentBuilder();
  }

  /**
   * Page builder döndürür
   */
  createPageBuilder(): PageBuilder {
    return new PageBuilder();
  }

  // ============================================
  // Type Guards
  // ============================================

  /**
   * HTMLElement kontrolü
   */
  isHTMLElement(value: any): value is HTMLElementTypes {
    return isHTMLElement(value);
  }

  /**
   * Component kontrolü
   */
  isComponent(value: any): value is Component {
    return isComponent(value);
  }

  /**
   * Page kontrolü
   */
  isPage(value: any): value is Page {
    return isPage(value);
  }

  /**
   * Asset kontrolü
   */
  isAsset(value: any): value is Asset {
    return isAsset(value);
  }

  /**
   * Editörü temizler ve kaynakları serbest bırakır
   */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    releaseEditorContainer(this.rootContainer, this);
    this.stopAutoSave();
    this.eventEmitter.clear();
    this.history = [];
    this.historyIndex = -1;
    this.dropZones.clear();
    this.dragDropState = {
      isDragging: false,
      draggedElement: null,
      draggedElementId: null,
      dropTarget: null,
      dropZoneId: null,
      isValidDrop: false,
    };
    this.pageListMount?.destroy();
    this.pageListMount = undefined;
    this.inspectorMount?.destroy();
    this.inspectorMount = undefined;
    this.themeMount?.destroy();
    this.themeMount = undefined;
    this.canvasSelectionMount?.cleanup();
    this.canvasSelectionMount = undefined;
    this.canvasReorderMount?.cleanup();
    this.canvasReorderMount = undefined;
    this.canvasResizeMount?.cleanup();
    this.canvasResizeMount = undefined;
    this.themeSystemCleanup?.();
    this.themeSystemCleanup = undefined;
    this.leftRailMount?.destroy();
    this.leftRailMount = undefined;
    this.rightRailMount?.destroy();
    this.rightRailMount = undefined;
    this.topBarMount?.destroy();
    this.topBarMount = undefined;
    if (this.topBarKeyDownHandler) {
      this.rootContainer.ownerDocument.removeEventListener(
        "keydown",
        this.topBarKeyDownHandler,
      );
      this.topBarKeyDownHandler = undefined;
    }
    this.assetsMount?.destroy();
    this.assetsMount = undefined;
    this.layoutsMount?.destroy();
    this.layoutsMount = undefined;
    this.layoutEditorMount?.destroy();
    this.layoutEditorMount = undefined;
    this.routesMount?.destroy();
    this.routesMount = undefined;
    this.navigationsMount?.destroy();
    this.navigationsMount = undefined;
    this.componentsMount?.destroy();
    this.componentsMount = undefined;
    this.apiMount?.destroy();
    this.apiMount = undefined;
    this.extensionsMount?.destroy();
    this.extensionsMount = undefined;
    void deactivateAllExtensionRuntimes();
    this.bootExtensionPackages.clear();
    this.domLayersMount?.destroy();
    this.domLayersMount = undefined;
    this.canvasEmptyMount?.destroy();
    this.canvasEmptyMount = undefined;
    this.apiBindBadgesMount?.destroy();
    this.apiBindBadgesMount = undefined;
    this.keyboardMount?.destroy();
    this.keyboardMount = undefined;
    ToastController.destroy();
    ElementStyleController.setClassStyleCssResolver(undefined);
    this.assetPickerClose?.();
    this.assetPickerClose = undefined;
    this.settingsOverlayClose?.();
    this.settingsOverlayClose = undefined;
    this.onboardingWizardClose?.();
    this.onboardingWizardClose = undefined;
    this.previewOverlayClose?.();
    this.previewOverlayClose = undefined;
    this.codeEditorMount?.destroy();
    this.codeEditorMount = undefined;
    this.canvasViewportMount?.destroy();
    this.canvasViewportMount = undefined;
    this.blocksMount?.destroy();
    this.blocksMount = undefined;
    this.dragDropDomCleanup?.();
    this.dragDropDomCleanup = undefined;
    for (const mount of this.toolbarMounts) {
      mount.destroy();
    }
    this.toolbarMounts = [];
    this.customToolbarHandlers.clear();
    this.activeModalClose?.();
    this.activeModalClose = undefined;
    PanelShell.unmount(this.autoMounted);
    this.autoMounted = [];
    if (this.addedRootClass) {
      this.rootContainer.classList.remove(EDITOR_ROOT_CLASS);
      this.addedRootClass = false;
    }
    this.emit('editor:destroyed', {});
  }

  // ============================================
  // Yardımcılar
  // ============================================

  private mountPanelShell(): void {
    const shell = PanelShell.mount(
      this.rootContainer,
      this.panelLayout,
      (target, scope) => this.resolvePanelMountTarget(target, scope),
    );

    this.autoMounted = [...shell.autoMounted];
    this.addedRootClass = this.rootContainer.classList.contains(EDITOR_ROOT_CLASS);
    this.panelLayout = this.applyPanelContainersToLayout(shell.containers);

    const canvasPanel = this.panelLayout.panels.find(
      (panel) => panel.type === "canvas",
    );
    if (!canvasPanel?.container || typeof canvasPanel.container === "string") {
      throw new Error("Canvas panel container çözümlenemedi");
    }
    this.canvasPanelHost = canvasPanel.container;
    this.canvasViewportMount = CanvasViewportController.wrap(this.canvasPanelHost);
    this.canvasContainer = this.canvasViewportMount.inner;
    this.codeEditorMount = CodeEditorController.mount({
      host: this.canvasPanelHost,
      editor: this,
    });
    this.syncCodeEditorAvailability();
    this.updateState({ viewport: this.canvasViewportMount.getPreset() });
  }

  private mountLeftPanelRail(): void {
    const leftZone = this.rootContainer.querySelector(
      '[data-wm-zone="left"]',
    ) as HTMLElement | null;
    const panelIds = this.panelLayout.zones.left?.panels ?? [];

    if (!leftZone || panelIds.length <= 1) {
      return;
    }

    this.leftRailMount?.destroy();
    this.leftRailMount = PanelZoneRail.mount(
      leftZone,
      panelIds,
      this.panelLayout.panels,
      "left",
      panelIds[0],
      getLeftRailGroups(panelIds),
    );
  }

  private mountRightPanelRail(): void {
    const rightZone = this.rootContainer.querySelector(
      '[data-wm-zone="right"]',
    ) as HTMLElement | null;
    const panelIds = this.panelLayout.zones.right?.panels ?? [];

    if (!rightZone || panelIds.length <= 1) {
      return;
    }

    this.rightRailMount?.destroy();
    this.rightRailMount = PanelZoneRail.mount(
      rightZone,
      panelIds,
      this.panelLayout.panels,
      "right",
      panelIds[0],
    );
  }

  private applyPanelContainersToLayout(
    containers: Readonly<Record<ID, HTMLElement>>,
  ): EditorPanelLayout {
    const panels = this.panelLayout.panels.map((panel) => ({
      ...panel,
      container: containers[panel.id] ?? panel.container,
    }));

    return { ...this.panelLayout, panels };
  }

  private mountPanelToolbars(): void {
    for (const panel of this.panelLayout.panels) {
      const container = this.getPanelContainer(panel.id);
      if (!container) continue;

      const panelElement =
        (container.closest(`[${EDITOR_PANEL_ATTR}]`) as HTMLElement | null) ??
        container;

      const mount = PanelToolbarController.mount({
        panel,
        panelElement,
        scope: this.rootContainer,
        onAction: (action, targetPanel) => {
          this.handlePanelToolbarAction(targetPanel, action);
        },
      });

      if (mount) {
        this.toolbarMounts.push(mount);
      }
    }
  }

  private handlePanelToolbarAction(
    panel: EditorPanel,
    action: PanelToolbarBuiltinAction | ID,
  ): void {
    this.emit("panel:toolbar:clicked", { panelId: panel.id, action });

    const custom = this.customToolbarHandlers.get(panel.id)?.get(action);
    if (custom) {
      custom();
      return;
    }

    this.options.ui.onToolbarAction?.({ panelId: panel.id, action });

    if (panel.type === "layers") {
      if (action === "folder") {
        this.handlePageFolderToolbarAdd(this.selectedPageFolderId);
        return;
      }
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handlePageToolbarAdd(this.selectedPageFolderId);
          break;
        case "delete":
          this.handlePageToolbarDelete();
          break;
        case "edit":
          this.handlePageToolbarEdit();
          break;
        case "refresh":
          this.syncPageList();
          break;
      }
      return;
    }

    if (panel.type === "theme") {
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.createTheme("Yeni Tema", "light");
          break;
        case "refresh":
          this.themeMount?.refresh();
          break;
      }
      return;
    }

    if (panel.type === "properties" || panel.type === "inspector") {
      switch (action as PanelToolbarBuiltinAction) {
        case "edit":
          this.handlePageToolbarEdit();
          break;
        case "refresh":
          this.syncPagePropertiesFromToolbar();
          break;
      }
      return;
    }

    if (panel.type === "palette") {
      if (action === "import-html") {
        this.handleImportHtmlAsComponent();
        return;
      }
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handleComponentToolbarAdd();
          break;
        case "refresh":
          this.syncBlocksFromProject();
          break;
      }
      return;
    }

    if (panel.type === "assets") {
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.triggerAssetUpload();
          break;
        case "delete":
          this.handleAssetToolbarDelete();
          break;
        case "edit":
          this.handleAssetToolbarEdit();
          break;
        case "refresh":
          this.assetsMount?.update();
          break;
      }
      return;
    }

    if (panel.type === "layouts") {
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handleLayoutToolbarAdd();
          break;
        case "delete":
          this.handleLayoutToolbarDelete();
          break;
        case "edit":
          if (this.selectedLayoutId) this.enterLayoutEditMode(this.selectedLayoutId);
          break;
        case "refresh":
          this.layoutsMount?.update();
          break;
      }
      return;
    }

    if (panel.type === "routes") {
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handleRouteToolbarAdd();
          break;
        case "delete":
          this.handleRouteToolbarDelete();
          break;
        case "edit":
          this.handleRouteToolbarEdit();
          break;
        case "refresh":
          this.routesMount?.update();
          break;
      }
      return;
    }

    if (panel.type === "navigations") {
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handleNavigationToolbarAdd();
          break;
        case "delete":
          this.handleNavigationToolbarDelete();
          break;
        case "edit":
          this.handleNavItemToolbarEdit();
          break;
        case "refresh":
          this.navigationsMount?.update();
          break;
      }
      return;
    }

    if (panel.type === "components") {
      if (action === "import-html") {
        this.handleImportHtmlAsComponent();
        return;
      }
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handleComponentToolbarAdd();
          break;
        case "delete":
          this.handleComponentToolbarDelete();
          break;
        case "edit":
          if (this.selectedComponentId) this.openComponentEditor(this.selectedComponentId);
          break;
        case "refresh":
          this.componentsMount?.update();
          break;
      }
      return;
    }

    if (panel.type === "api") {
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handleApiToolbarAdd();
          break;
        case "edit":
          this.handleApiToolbarEdit();
          break;
        case "delete":
          if (this.state.inspectorContext?.type === "apiEndpoint" && this.state.inspectorContext.id) {
            this.removeApiEndpoint(this.state.inspectorContext.id);
            this.apiMount?.update();
          }
          break;
        case "refresh":
          this.apiMount?.update();
          break;
      }
      return;
    }
  }

  private openEditorModal<T extends Record<string, unknown>>(
    options: Parameters<typeof ModalController.open<T>>[0],
  ): void {
    this.activeModalClose?.();
    const handle = ModalController.open({
      ...options,
      mountTarget: options.mountTarget ?? this.rootContainer,
    });
    this.activeModalClose = handle.close;
  }

  private slugify(value: string): string {
    return slugifyPathSegment(value);
  }

  private resolveFolderPathPrefixes(folderId?: ID): {
    slugPrefix: string;
    routePrefix: string;
  } {
    if (!folderId) {
      return { slugPrefix: "", routePrefix: "" };
    }
    const tree = resolvePageTree(this.project);
    const segments = collectFolderAncestorNames(folderId, tree.folders).map(
      (name) => slugifyPathSegment(name),
    );
    return {
      slugPrefix: segments.join("-"),
      routePrefix: segments.join("/"),
    };
  }

  private handlePageToolbarAdd(folderId?: ID): void {
    this.pageCreateTargetFolderId = folderId;
    const { slugPrefix, routePrefix } = this.resolveFolderPathPrefixes(folderId);

    const deriveSlug = (title: string): string => {
      const trimmed = title.trim();
      if (!trimmed) return slugPrefix ? `${slugPrefix}-` : "";
      const leaf = slugifyPathSegment(trimmed);
      return slugPrefix ? `${slugPrefix}-${leaf}` : leaf;
    };

    const deriveRoute = (title: string): string => {
      const trimmed = title.trim();
      if (!trimmed) return routePrefix ? `/${routePrefix}/` : "";
      const leaf = slugifyPathSegment(trimmed);
      return routePrefix ? `/${routePrefix}/${leaf}` : `/${leaf}`;
    };

    this.openEditorModal<{
      title: string;
      name: string;
      route: string;
    }>({
      config: {
        ...PAGE_CREATE_MODAL,
        description: routePrefix
          ? `Üst klasör: ${routePrefix} — slug ve route otomatik dolar, istersen değiştir.`
          : PAGE_CREATE_MODAL.description,
        fields: PAGE_CREATE_MODAL.fields.map((field) => {
          if (field.name === "name") {
            return {
              ...field,
              placeholder: slugPrefix
                ? `${slugPrefix}-sayfa-adi`
                : "ana-sayfa",
              description: slugPrefix
                ? `Klasör öneki: ${slugPrefix}- …`
                : field.description,
            };
          }
          if (field.name === "route") {
            return {
              ...field,
              placeholder: routePrefix
                ? `/${routePrefix}/sayfa-adi`
                : "/sayfa-adi",
              description: routePrefix
                ? `Klasör yolu: /${routePrefix}/…`
                : field.description,
            };
          }
          return field;
        }),
      },
      initialValues: {
        title: "",
        name: deriveSlug(""),
        route: deriveRoute(""),
      },
      fieldSync: {
        source: "title",
        targets: {
          name: (title) => deriveSlug(title),
          route: (title) => deriveRoute(title),
        },
      },
      onSubmit: ({ values }) => {
        const title = String(values.title ?? "").trim();
        const name =
          String(values.name ?? "").trim() ||
          deriveSlug(title).replace(/-$/, "") ||
          this.slugify(title);
        const desiredRoute =
          String(values.route ?? "").trim() ||
          deriveRoute(title) ||
          `/${name || "page"}`;
        const route = uniquifyPageRoutePath(
          desiredRoute,
          this.project.pages ?? [],
          this.project.routes ?? [],
        );
        const id = createPageId();

        const page = PageControllers.create(id, name, title, route, [
          {
            tag: "div",
            content: title,
            attributes: { class: "p-4" },
          },
        ]);

        this.addPage(page, folderId);
        this.renderPage(id);
      },
    });
  }

  private handlePageFolderToolbarAdd(parentFolderId?: ID): void {
    this.pageFolderCreateTargetId = parentFolderId;
    const { routePrefix } = this.resolveFolderPathPrefixes(parentFolderId);

    this.openEditorModal<{ name: string }>({
      config: {
        ...PAGE_FOLDER_CREATE_MODAL,
        description: routePrefix
          ? `Üst klasör: ${routePrefix} — alt klasör adı girin (örn. news → yol ${routePrefix}/news).`
          : PAGE_FOLDER_CREATE_MODAL.description,
        fields: PAGE_FOLDER_CREATE_MODAL.fields.map((field) =>
          field.name === "name"
            ? {
                ...field,
                placeholder: routePrefix ? "alt-klasor" : field.placeholder,
              }
            : field,
        ),
      },
      initialValues: { name: "" },
      onSubmit: ({ values }) => {
        const name = String(values.name ?? "").trim();
        if (!name) return;
        this.addPageFolder(name, parentFolderId);
      },
    });
  }

  private handlePageFolderAddToFolder(folderId: ID): void {
    this.handlePageFolderToolbarAdd(folderId);
  }

  private handlePageEditById(pageId: ID): void {
    const page = this.getPageOrThrow(pageId);
    const parentFolderId = findNodeParentFolderId(
      this.project.pageFolders ?? [],
      pageId,
    );
    const { slugPrefix, routePrefix } =
      this.resolveFolderPathPrefixes(parentFolderId);

    const deriveSlug = (title: string): string => {
      const trimmed = title.trim();
      if (!trimmed) return slugPrefix ? `${slugPrefix}-` : "";
      const leaf = slugifyPathSegment(trimmed);
      return slugPrefix ? `${slugPrefix}-${leaf}` : leaf;
    };

    const deriveRoute = (title: string): string => {
      const trimmed = title.trim();
      if (!trimmed) return routePrefix ? `/${routePrefix}/` : "";
      const leaf = slugifyPathSegment(trimmed);
      return routePrefix ? `/${routePrefix}/${leaf}` : `/${leaf}`;
    };

    this.openEditorModal<{
      title: string;
      name: string;
      route: string;
    }>({
      config: PAGE_EDIT_MODAL,
      initialValues: {
        title: page.title,
        name: page.name,
        route: page.route,
      },
      fieldSync: {
        source: "title",
        applyOnOpen: false,
        targets: {
          name: (title) => deriveSlug(title),
          route: (title) => deriveRoute(title),
        },
      },
      onSubmit: ({ values }) => {
        const title = String(values.title ?? "").trim();
        const name =
          String(values.name ?? "").trim() ||
          deriveSlug(title).replace(/-$/, "") ||
          this.slugify(title);
        const desiredRoute =
          String(values.route ?? "").trim() ||
          deriveRoute(title) ||
          `/${name || "page"}`;
        const route = uniquifyPageRoutePath(
          desiredRoute,
          this.project.pages ?? [],
          this.project.routes ?? [],
          pageId,
        ) as Path;

        this.updatePage(pageId, { title, name, route });
        if (this.state.currentPage === pageId) {
          this.syncPageList();
        }
      },
    });
  }

  private handlePageDeleteById(pageId: ID): void {
    const pages = this.project.pages ?? [];
    if (pages.length <= 1) {
      console.warn("[Editor] Son sayfa silinemez");
      return;
    }

    const page = this.getPageOrThrow(pageId);

    this.openEditorModal({
      config: PAGE_DELETE_MODAL,
      initialValues: {
        title: page.title,
        route: page.route,
      },
      onSubmit: () => {
        this.removePage(pageId);
        if (this.state.currentPage === pageId) {
          const next = this.project.pages?.[0];
          if (next) {
            this.renderPage(next.id);
          }
        }
      },
    });
  }

  private handlePageFolderEditById(folderId: ID): void {
    const folder = this.project.pageFolders?.find((item) => item.id === folderId);
    if (!folder) return;

    this.openEditorModal<{ name: string }>({
      config: PAGE_FOLDER_EDIT_MODAL,
      initialValues: { name: folder.name },
      onSubmit: ({ values }) => {
        const name = String(values.name ?? "").trim();
        if (!name) return;
        this.updatePageFolder(folderId, { name });
      },
    });
  }

  private handlePageFolderDeleteById(folderId: ID): void {
    const folder = this.project.pageFolders?.find((item) => item.id === folderId);
    if (!folder) return;

    this.openEditorModal({
      config: PAGE_FOLDER_DELETE_MODAL,
      initialValues: { name: folder.name },
      onSubmit: () => {
        this.removePageFolder(folderId);
      },
    });
  }

  private handlePageToolbarDelete(): void {
    if (this.selectedPageFolderId) {
      this.handlePageFolderDeleteById(this.selectedPageFolderId);
      return;
    }

    const current = this.state.currentPage;
    if (!current) return;

    const pages = this.project.pages ?? [];
    if (pages.length <= 1) {
      console.warn("[Editor] Son sayfa silinemez");
      return;
    }

    const page = this.getPageOrThrow(current);

    this.openEditorModal({
      config: PAGE_DELETE_MODAL,
      initialValues: {
        title: page.title,
        route: page.route,
      },
      onSubmit: () => {
        this.removePage(current);
        const next = this.project.pages?.[0];
        if (next) {
          this.renderPage(next.id);
        }
      },
    });
  }

  private handlePageToolbarEdit(): void {
    if (this.selectedPageFolderId) {
      this.handlePageFolderEditById(this.selectedPageFolderId);
      return;
    }

    const current = this.state.currentPage;
    if (!current) return;

    const page = this.getPageOrThrow(current);

    this.openEditorModal<{
      title: string;
      name: string;
      route: string;
    }>({
      config: PAGE_EDIT_MODAL,
      initialValues: {
        title: page.title,
        name: page.name,
        route: page.route,
      },
      onSubmit: ({ values }) => {
        const title = String(values.title ?? "").trim();
        const name = String(values.name ?? "").trim();
        const route = String(values.route ?? "").trim() as Path;

        this.updatePage(current, { title, name, route });
      },
    });
  }

  private syncPageList(): void {
    const tree = resolvePageTree(this.project);
    const folderStillExists = this.selectedPageFolderId
      ? tree.folders.some((folder) => folder.id === this.selectedPageFolderId)
      : false;
    if (this.selectedPageFolderId && !folderStillExists) {
      this.selectedPageFolderId = undefined;
    }
    this.pageListMount?.update({
      ...tree,
      currentPageId: this.state.currentPage,
      selectedFolderId: this.selectedPageFolderId,
    });
    // Rotalar / Navigation aynı klasör ağacını gösterir
    this.routesMount?.update();
    this.navigationsMount?.update();
  }

  private syncPagePropertiesFromToolbar(): void {
    const current = this.state.currentPage;
    if (!current) {
      this.inspectorMount?.update(undefined);
      return;
    }

    this.inspectorMount?.update(this.getPageOrThrow(current));
    this.inspectorMount?.refresh();
  }

  private resolvePagePropertiesPanelId(): ID {
    const propertiesPanel = this.panelLayout.panels.find(
      (panel) => panel.type === "properties",
    );
    if (propertiesPanel) {
      return propertiesPanel.id;
    }

    const inspectorPanel = this.panelLayout.panels.find(
      (panel) => panel.type === "inspector",
    );
    return inspectorPanel?.id ?? "properties";
  }

  private mergePagePropertyUpdates(
    page: Page,
    updates: Partial<Page>,
  ): Partial<Page> {
    return {
      ...updates,
      ...(updates.meta
        ? { meta: { ...page.meta, ...updates.meta } }
        : {}),
      ...(updates.seo
        ? { seo: { ...page.seo, ...updates.seo } }
        : {}),
    };
  }

  private handlePagePropertyChange(updates: Partial<Page>): void {
    const current = this.state.currentPage;
    if (!current) return;

    const page = this.getPageOrThrow(current);
    const merged = this.mergePagePropertyUpdates(page, updates);
    this.updatePage(current, merged);

    if (updates.layout !== undefined) {
      this.refreshCurrentPageCanvas();
    }
  }

  private resolveThemePanelId(): ID {
    const themePanel = this.panelLayout.panels.find((panel) => panel.type === "theme");
    return themePanel?.id ?? "theme";
  }

  private resolvePanelContainer(
    config: ResolvedPanelMount,
    fallbackPanelId: ID,
  ): HTMLElement | undefined {
    if (config.container) {
      return typeof config.container === "string"
        ? resolvePanelSelector(this.rootContainer, config.container)
        : config.container;
    }
    return this.getPanelContainer(config.panelId ?? fallbackPanelId);
  }

  private mountThemePanel(): void {
    const config = this.options.ui.theme;
    if (!config) {
      return;
    }

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? this.resolveThemePanelId() },
      "theme",
    );

    if (!container) {
      console.warn(
        `[Editor] Tema paneli mount edilemedi. Panel: ${config.panelId ?? "theme"}`,
      );
      return;
    }

    this.themeMount = ThemePropertiesController.mount({
      container,
      editor: this,
    });

    this.on("theme:updated", () => {
      this.themeMount?.refresh();
    });
    this.on("theme:changed", () => {
      this.themeMount?.refresh();
    });
    this.on("theme:created", () => {
      this.themeMount?.refresh();
    });
    this.on("theme:deleted", () => {
      this.themeMount?.refresh();
    });
  }

  private mountInspector(): void {
    const config = this.options.ui.properties;
    if (!config) {
      return;
    }

    const container = this.resolvePanelContainer(
      {
        ...config,
        panelId: config.panelId ?? this.resolvePagePropertiesPanelId(),
      },
      "properties",
    );

    if (!container) {
      console.warn(
        `[Editor] Inspector mount edilemedi. Panel: ${config.panelId ?? "properties"}`,
      );
      return;
    }

    const currentPage = this.state.currentPage
      ? this.getPageOrThrow(this.state.currentPage)
      : undefined;

    this.inspectorMount = InspectorController.mount({
      container,
      editor: this,
      page: currentPage,
      onPageChange: (updates) => this.handlePagePropertyChange(updates),
    });

    const syncInspectorPage = () => {
      const pageId = this.state.currentPage;
      if (!pageId) {
        this.inspectorMount?.update(undefined);
        return;
      }
      this.inspectorMount?.update(this.getPageOrThrow(pageId));
    };

    this.on("page:rendered", syncInspectorPage);
    this.on("page:updated", syncInspectorPage);
    this.on("page:created", syncInspectorPage);
    this.on("element:selected", () => {
      if (!this.state.componentEditMode && !this.state.layoutEditMode) {
        this.updateState({ inspectorContext: undefined });
      }
      this.inspectorMount?.refresh();
    });
    this.on("page:deleted", () => {
      const pageId = this.state.currentPage;
      if (!pageId) {
        this.inspectorMount?.update(undefined);
        return;
      }
      this.inspectorMount?.update(this.getPageOrThrow(pageId));
    });
  }

  private mountCanvasSelection(): void {
    this.canvasSelectionMount?.cleanup();
    this.canvasSelectionMount = CanvasSelectionController.mount({
      canvas: this.canvasContainer,
      editor: this,
      isInteractionBlocked: () => this.isCanvasInteractionBlocked(),
      onEscape: () => {
        if (this.canvasResizeMount?.isResizeModeActive()) {
          this.canvasResizeMount.exitResizeMode();
          return true;
        }
        return false;
      },
    });
  }

  private mountCanvasReorder(): void {
    if (!this.options.features.dragDrop) return;

    this.canvasReorderMount?.cleanup();
    this.canvasReorderMount = CanvasReorderController.mount({
      canvas: this.getCanvasDropRoot(),
      editor: this,
      isBlocked: () =>
        this.dragDropState.isDragging ||
        Boolean(this.canvasResizeMount?.isResizing()) ||
        Boolean(this.canvasResizeMount?.isResizeModeActive()),
    });
  }

  private mountCanvasResize(): void {
    if (!this.canvasViewportMount) return;

    this.canvasResizeMount?.cleanup();
    this.canvasResizeMount = CanvasResizeController.mount({
      canvas: this.canvasViewportMount.frame,
      editor: this,
      isBlocked: () => Boolean(this.canvasReorderMount?.isReordering()),
    });
  }

  private isCanvasInteractionBlocked(): boolean {
    return computeCanvasInteractionBlocked({
      dragDropDragging: this.dragDropState.isDragging,
      resizing: Boolean(this.canvasResizeMount?.isResizing()),
      reordering: Boolean(this.canvasReorderMount?.isReordering()),
    });
  }

  private syncSelectedElementAfterRender(page: Page): void {
    const result = resolveSelectionAfterRender(
      this.project,
      page,
      this.state.selectedElement,
      findEditableElement,
    );
    if (result.clear) {
      this.updateState({ selectedElement: undefined });
      this.emit("element:selected", { elementId: null, element: null });
      this.inspectorMount?.refresh();
      return;
    }
    if (!result.elementId || !result.located) return;

    this.emit("element:selected", {
      elementId: result.elementId,
      element: result.located.element,
      pageId: page.id,
      source: result.located.source,
      layoutId: result.located.layoutId,
    });
  }

  private resolveBlocksPanelId(): ID {
    const palettePanel = this.panelLayout.panels.find(
      (panel) => panel.type === "palette",
    );
    return palettePanel?.id ?? "palette";
  }

  private resolveComponentsPanelId(): ID {
    const componentsPanel = this.panelLayout.panels.find(
      (panel) => panel.type === "components",
    );
    return componentsPanel?.id ?? "components";
  }

  private resolveLayoutsPanelId(): ID {
    const layoutsPanel = this.panelLayout.panels.find(
      (panel) => panel.type === "layouts",
    );
    return layoutsPanel?.id ?? "layouts";
  }

  private getPaletteComponents(): Component[] {
    const config = this.options.ui.blocks;
    const byId = new Map<ID, Component>();

    for (const component of config?.components ?? []) {
      byId.set(component.id, component);
    }

    if (config?.includeProjectComponents !== false) {
      for (const component of filterOutDisabledExtensionContent(
        this.project.components,
        this.project,
      )) {
        byId.set(component.id, component);
      }
    }

    return [...byId.values()];
  }

  private buildBlockLibrary(): BlockLibrary {
    const config = this.options.ui.blocks;
    const externalBlocks = (config?.blocks ?? []).map(BlockControllers.fromBlockInput);
    const extensionBlocks = listAllExtensionBlocks().map(
      BlockControllers.fromBlockInput,
    );

    return BlockControllers.buildLibrary(
      this.getPaletteComponents(),
      BlockControllers.getBuiltinDefinitions(),
      config?.includeBuiltins !== false,
      [...externalBlocks, ...extensionBlocks],
    );
  }

  private createBlockInstance(blockId: ID, options?: BlockInsertOptions) {
    const definition = BlockControllers.findDefinition(this.blockLibrary, blockId);
    if (!definition) {
      console.warn(`[Editor] Block bulunamadı: ${blockId}`);
      return null;
    }

    const component =
      definition.sourceType === "component"
        ? this.getPaletteComponents().find(
            (item) => item.id === definition.componentId,
          )
        : undefined;

    try {
      return BlockControllers.instantiate(definition, component, options);
    } catch (error) {
      console.warn("[Editor] Block instantiate hatası:", error);
      return null;
    }
  }

  private syncBlocksFromProject(): void {
    this.blockLibrary = this.buildBlockLibrary();
    this.blocksMount?.update(this.blockLibrary);
  }

  private completeBlockDrop(targetElementId?: ID): void {
    if (!this.options.features.dragDrop) return;

    const element = this.dragDropState.draggedElement;
    const blockId = this.draggedBlockId;
    if (!element) return;

    try {
      if (targetElementId) {
        this.insertElementAt(targetElementId, element);
      } else {
        this.addElement(element);
      }

      this.afterMediaBlockInserted(element, blockId ?? undefined);
    } finally {
      this.draggedBlockId = null;
      this.cancelDrag();
    }
  }

  private afterMediaBlockInserted(element: HTMLElementTypes, blockId?: ID): void {
    const definition = blockId
      ? BlockControllers.findDefinition(this.blockLibrary, blockId)
      : undefined;

    if (!shouldPromptMediaAsset(element, blockId, definition?.category)) {
      return;
    }

    const elementId = this.resolveElementDomId(element);
    if (!elementId) return;

    this.selectElement(elementId);
    queueMicrotask(() => {
      this.openMediaPickerForElement(elementId, element);
    });
  }

  private openMediaPickerForElement(
    elementId: ID,
    element: HTMLElementTypes,
  ): void {
    const tag = String(element.tag).toLowerCase();
    const attribute = getMediaAttributeForTag(tag);

    this.openAssetPicker({
      types: getAssetTypesForMediaTag(tag),
      onSelect: (assetId) => {
        const asset = this.getAsset(assetId);
        const url = asset ? resolveAssetUrl(asset) : undefined;
        if (!url) return;

        this.updateElement(elementId, {
          attributes: { [attribute]: url } as HTMLElementTypes["attributes"],
        });
        this.selectElement(elementId);
      },
    });
  }

  private mountDragDropBridge(): void {
    if (!this.options.features.dragDrop) return;

    this.registerDropZone({
      id: CANVAS_DROP_ZONE_ID,
      selector: '[data-wm-panel="canvas"]' as Selector,
      allowMultiple: true,
      allowNested: true,
    });

    this.dragDropDomCleanup?.();
    this.dragDropDomCleanup = DragDropDomBridge.mount({
      canvas: this.getCanvasDropRoot(),
      dropZoneId: CANVAS_DROP_ZONE_ID,
      allowNested: true,
      handlers: {
        onDrop: ({ targetElementId, position, draggedElementId }) => {
          if (draggedElementId && targetElementId) {
            this.moveElement(
              draggedElementId,
              targetElementId,
              position ?? "inside",
            );
            return;
          }

          this.completeBlockDrop(targetElementId);
        },
      },
    }).cleanup;
  }

  private mountBlocks(): void {
    const config = this.options.ui.blocks;
    if (!config) {
      return;
    }

    this.blockLibrary = this.buildBlockLibrary();

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? this.resolveBlocksPanelId() },
      "palette",
    );

    if (!container) {
      console.warn(
        `[Editor] Blocks paneli mount edilemedi. Panel: ${config.panelId ?? "palette"}`,
      );
      return;
    }

    this.blocksMount = BlocksController.mount({
      container,
      library: this.blockLibrary,
      listExtensions: () => this.listExtensions(),
      onInsert: (blockId) => this.insertBlock(blockId),
      onDragStart: (blockId) => {
        const instance = this.createBlockInstance(blockId);
        if (instance) {
          this.draggedBlockId = blockId;
          this.startDrag(instance.element, instance.instanceId);
        }
      },
    });

    this.mountDragDropBridge();

    const syncBlocks = () => this.syncBlocksFromProject();
    this.on("component:created", syncBlocks);
    this.on("component:updated", syncBlocks);
    this.on("component:deleted", syncBlocks);
  }

  private mountPagesPanelShell(container: HTMLElement): {
    pagesBody: HTMLElement;
    layersBody: HTMLElement;
  } {
    const doc = container.ownerDocument;
    const panelBody =
      container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`) instanceof HTMLElement
        ? (container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`) as HTMLElement)
        : container.classList.contains(EDITOR_PANEL_BODY_CLASS)
          ? container
          : container;

    const root = doc.createElement("div");
    root.className = "wm-pages-panel-root";

    const pagesSection = doc.createElement("section");
    pagesSection.className = "wm-pages-panel-section is-pages";
    const pagesBody = doc.createElement("div");
    pagesBody.className = "wm-pages-panel-section-body";
    pagesSection.appendChild(pagesBody);

    const layersSection = doc.createElement("section");
    layersSection.className = "wm-pages-panel-section is-layers";
    const layersHeader = doc.createElement("div");
    layersHeader.className = "wm-pages-panel-section-header";
    const layersTitle = doc.createElement("h3");
    layersTitle.className = "wm-pages-panel-section-title";
    layersTitle.textContent = "Katmanlar";
    layersHeader.appendChild(layersTitle);
    const layersBody = doc.createElement("div");
    layersBody.className = "wm-pages-panel-section-body";
    layersSection.append(layersHeader, layersBody);

    root.append(pagesSection, layersSection);
    panelBody.appendChild(root);
    return { pagesBody, layersBody };
  }

  private mountPageList(): void {
    const config = this.options.ui.pages;
    if (!config) {
      return;
    }

    const container = this.resolvePanelContainer(config, "layers");

    if (!container) {
      console.warn(
        `[Editor] Sayfa listesi mount edilemedi. Panel: ${config.panelId ?? "layers"}`,
      );
      return;
    }

    const { pagesBody, layersBody } = this.mountPagesPanelShell(container);
    const tree = resolvePageTree(this.project);
    const pages = tree.pages;

    this.pageListMount = PageListController.mount({
      container: pagesBody,
      ...tree,
      currentPageId: this.state.currentPage,
      selectedFolderId: this.selectedPageFolderId,
      onSelect: (pageId) => {
        this.selectedPageFolderId = undefined;
        this.renderPage(pageId);
      },
      onSelectFolder: (folderId) => {
        this.selectedPageFolderId = folderId;
        this.syncPageList();
      },
      onEditPage: (pageId) => this.handlePageEditById(pageId),
      onDeletePage: (pageId) => this.handlePageDeleteById(pageId),
      onAddPageToFolder: (folderId) => this.handlePageToolbarAdd(folderId),
      onAddFolderToFolder: (folderId) => this.handlePageFolderAddToFolder(folderId),
      onEditFolder: (folderId) => this.handlePageFolderEditById(folderId),
      onDeleteFolder: (folderId) => this.handlePageFolderDeleteById(folderId),
      onToggleFolder: (folderId) => this.togglePageFolder(folderId),
      onReorder: (sourceId, targetId, position) =>
        this.reorderPageTree(sourceId, targetId, position),
    });

    this.domLayersMount = DomLayersListController.mount(layersBody, this);

    this.on("page:rendered", ({ data }) => {
      this.pageListMount?.update({
        ...resolvePageTree(this.project),
        currentPageId: data.pageId,
        selectedFolderId: this.selectedPageFolderId,
      });
    });
    this.on("page:created", () => this.syncPageList());
    this.on("page:deleted", () => this.syncPageList());
    this.on("page:updated", () => this.syncPageList());

    if (
      config.autoRenderFirstPage &&
      pages.length > 0 &&
      !this.state.currentPage &&
      !this.databaseBootstrapPending
    ) {
      this.renderPage(pages[0].id);
    }
  }

  private initializePanelLayout(): EditorPanelLayout {
    const layout = this.options.ui.layout;
    if (layout) {
      return PanelControllers.fromConfig(layout);
    }

    if (!this.options.ui.enabled) {
      return buildDefaultPanelLayout({
        ...this.options.ui,
        enabled: true,
        pages: null,
        properties: null,
        theme: null,
        blocks: null,
        assets: null,
        layouts: null,
        routes: null,
        navigations: null,
        components: null,
        api: null,
        extensions: null,
        topBar: null,
      });
    }

    return buildDefaultPanelLayout(this.options.ui);
  }

  private mountTopBar(): void {
    const config = this.options.ui.topBar;
    if (!config) return;

    const centerZone = this.rootContainer.querySelector(
      '[data-wm-zone="center"]',
    ) as HTMLElement | null;
    if (!centerZone) return;

    const barHost = document.createElement("div");
    barHost.setAttribute("data-wm-topbar", "true");
    barHost.style.flexShrink = "0";
    centerZone.prepend(barHost);

    this.topBarMount = TopBarController.mount({
      container: barHost,
      editor: this,
      config,
      initialViewport: this.getCanvasViewport(),
      onViewportChange: (preset) => this.setCanvasViewport(preset),
      onSettings: () => this.openProjectSettings(),
      onPreview: () => this.openPreviewOverlay(),
      onSave: () => {
        void this.saveProject({ download: config.saveDownloadsJson }).catch(
          (error) => {
            this.toastError(
              getMessages().toast.saveFailedDetail(
                this.errorMessage(error, getMessages().toast.saveFailed),
              ),
            );
          },
        );
      },
      onExport: () => this.exportProjectToFile(),
      onExportStaticSite: () => this.exportStaticSiteToFile(false, false),
      onExportStaticSiteWithApi: () => this.exportStaticSiteToFile(false, true),
      onExportStaticSitePublished: () =>
        this.exportStaticSiteToFile(true, false),
      onExportUiKit: () => {
        const meta = this.project.metadata;
        this.downloadUiKit({
          id: "my.ui-kit",
          name: meta?.name ? `${meta.name} UI Kit` : "UI Kit",
          version: meta?.version ?? "1.0.0",
          description: meta?.description,
        });
        this.toastSuccess(getMessages().extensions.exportDownloaded("my.ui-kit"));
      },
      onImport: (file) => {
        void this.importProjectFromFile(file).catch(() => undefined);
      },
      onPageSelect: (pageId) => {
        if (this.state.componentEditMode) {
          this.exitComponentEditMode();
        }
        if (this.state.layoutEditMode) {
          this.exitLayoutEditMode();
        }
        this.renderPage(pageId);
      },
      onPublishToggle: () => this.toggleCurrentPagePublished(),
      onExitLayoutEdit: () => this.exitLayoutEditMode(),
      onExitComponentEdit: () => this.exitComponentEditMode(),
      onCodeEditorToggle: () => this.toggleCodeEditor(),
    });

    this.mountTopBarKeyboardShortcuts();

    this.on("project:imported", () => this.topBarMount?.refresh());
    this.on("project:updated", () => this.topBarMount?.refresh());
    this.on("project:saved", () => this.topBarMount?.refresh());
    this.on("project:autosaved", () => this.topBarMount?.refresh());
    this.on("page:updated", () => this.topBarMount?.refresh());
    this.on("page:rendered", () => this.topBarMount?.refresh());
    this.on("history:undo", () => this.topBarMount?.refresh());
    this.on("history:redo", () => this.topBarMount?.refresh());
  }

  private openProjectSettings(): void {
    this.settingsOverlayClose?.();
    const doc = this.rootContainer.ownerDocument;

    const overlay = doc.createElement("div");
    overlay.className = "wm-settings-overlay wm-theme-scope";

    const dialog = doc.createElement("div");
    dialog.className = "wm-settings-dialog";

    const header = doc.createElement("div");
    header.className = "wm-settings-header";
    const title = doc.createElement("strong");
    title.textContent = "Proje Ayarları";
    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "wm-top-bar-btn";
    closeBtn.textContent = "Kapat";

    const body = doc.createElement("div");
    body.className = "wm-settings-body";

    let settings: ReturnType<typeof ProjectSettingsController.mount> | undefined;
    let editorUiSettings:
      | ReturnType<typeof EditorUiSettingsController.mount>
      | undefined;
    let persistenceSettings:
      | ReturnType<typeof PersistenceSettingsController.mount>
      | undefined;
    let validationResults:
      | ReturnType<typeof ValidationResultsController.mount>
      | undefined;

    const close = () => {
      settings?.destroy();
      editorUiSettings?.destroy();
      persistenceSettings?.destroy();
      validationResults?.destroy();
      overlay.remove();
      doc.removeEventListener("keydown", onKeyDown);
      this.settingsOverlayClose = undefined;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });
    dialog.addEventListener("click", (event) => event.stopPropagation());

    header.append(title, closeBtn);
    dialog.append(header, body);
    overlay.appendChild(dialog);
    this.rootContainer.appendChild(overlay);
    doc.addEventListener("keydown", onKeyDown);
    this.settingsOverlayClose = close;

    const localeSection = doc.createElement("section");
    localeSection.className = "wm-locale-settings";
    const localeLabel = doc.createElement("label");
    localeLabel.className = "wm-locale-settings-label";
    localeLabel.htmlFor = "wm-locale-select";
    localeLabel.textContent = getMessages().locale.label;
    const localeSelect = doc.createElement("select");
    localeSelect.id = "wm-locale-select";
    localeSelect.className = "wm-locale-settings-select";
    for (const value of ["tr", "en"] as const) {
      const option = doc.createElement("option");
      option.value = value;
      option.textContent = getMessages().locale[value];
      if (value === loadStoredLocale()) option.selected = true;
      localeSelect.appendChild(option);
    }
    localeSelect.addEventListener("change", () => {
      const next = localeSelect.value as Locale;
      this.setLocale(next);
      close();
      this.openProjectSettings();
    });
    localeSection.append(localeLabel, localeSelect);
    body.appendChild(localeSection);

    settings = ProjectSettingsController.mount({
      container: body,
      editor: this,
      onChange: () => {
        this.topBarMount?.refresh();
        this.refreshCurrentPageCanvas();
      },
    });

    editorUiSettings = EditorUiSettingsController.mount({
      container: body,
      editor: this,
      onChange: () => {
        this.topBarMount?.refresh();
      },
    });

    persistenceSettings = PersistenceSettingsController.mount({
      container: body,
      onChange: () => {
        this.topBarMount?.refresh();
      },
    });

    validationResults = ValidationResultsController.mount({
      container: body,
      editor: this,
    });
  }

  private openPreviewOverlay(): void {
    this.previewOverlayClose?.();
    const pageId = this.state.currentPage;
    if (!pageId) return;

    const { host, clearPreviewProject } = createSimulatorHost({
      exportProject: () => this.exportProject(),
      getCanvasViewport: () => this.getCanvasViewport(),
      setCanvasViewport: (preset) => this.setCanvasViewport(preset),
      getPageCanvasContent: (id) => this.getPageCanvasContent(id),
      applyLivePreviewDataBindings: (doc, id, container, editorPreview, project) =>
        this.applyLivePreviewDataBindings(doc, id, container, editorPreview, project),
      getTheme: () => this.getTheme() ?? undefined,
      getThemes: () => this.getThemes(),
      exportThemeCss: () => this.exportThemeCss(),
      getCurrentPageId: () => this.state.currentPage ?? null,
      getPagesMeta: () =>
        (this.project.pages ?? []).map((page) => ({
          id: page.id,
          name: page.name ?? page.title ?? "Sayfa",
          route: page.route,
        })),
    });

    const handle = SimulatorController.open(
      this.rootContainer,
      host,
      pageId,
    );
    this.previewOverlayClose = () => {
      clearPreviewProject();
      handle.close();
    };
  }

  private mountAssets(): void {
    const config = this.options.ui.assets;
    if (!config) return;

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? "assets" },
      "assets",
    );
    if (!container) return;

    this.assetsMount = AssetLibraryController.mount({
      container,
      editor: this,
      gridColumns: config.gridColumns,
      accept: config.accept,
      onSelect: (id) => {
        this.selectedAssetId = id;
        this.setInspectorContext({ type: "asset", id });
      },
    });
  }

  private mountLayouts(): void {
    const config = this.options.ui.layouts;
    if (!config) return;

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? "layouts" },
      "layouts",
    );
    if (!container) return;

    this.layoutsMount = LayoutListController.mount({
      container,
      editor: this,
      onSelect: (id) => {
        this.selectedLayoutId = id;
      },
      onDesign: (id) => this.enterLayoutEditMode(id),
    });
  }

  private mountRoutes(): void {
    const config = this.options.ui.routes;
    if (!config) return;

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? "routes" },
      "routes",
    );
    if (!container) return;

    this.routesMount = RouteListController.mount({
      container,
      editor: this,
      onSelect: (id) => {
        this.selectedRouteId = id;
      },
      onReorder: (sourceId, targetId, position) => {
        this.reorderRoute(sourceId, targetId, position);
      },
    });
  }

  private mountNavigations(): void {
    const config = this.options.ui.navigations;
    if (!config) return;

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? "navigations" },
      "navigations",
    );
    if (!container) return;

    this.navigationsMount = NavigationListController.mount({
      container,
      editor: this,
      onNavigationSelect: (id) => {
        this.selectedNavigationId = id;
      },
      onReorder: (sourceId, targetId, position) => {
        if (!this.selectedNavigationId) {
          return;
        }
        this.reorderNavigationItem(
          this.selectedNavigationId,
          sourceId,
          targetId,
          position,
        );
      },
    });
  }

  private mountComponents(): void {
    const config = this.options.ui.components;
    if (!config) return;

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? "components" },
      "components",
    );
    if (!container) return;

    this.purgeOrphanExtensions();
    this.componentsMount = ComponentListController.mount({
      container,
      editor: this,
      onSelect: (id) => {
        this.selectedComponentId = id;
      },
      onFocusSection: (sectionTitle, focusOptions) => {
        this.focusedComponentSection = sectionTitle;
        if (focusOptions?.clearSelection) {
          this.selectedComponentId = undefined;
        }
      },
      onDesign: (id) => this.enterComponentEditMode(id),
    });
  }

  private openComponentEditor(componentId: ID): void {
    this.enterComponentEditMode(componentId);
  }

  private mountApiPanel(): void {
    const config = this.options.ui.api;
    if (!config) return;

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? "api" },
      "api",
    );
    if (!container) return;

    this.apiMount = ApiEndpointsController.mount({ container, editor: this });
  }

  private mountExtensionsPanel(): void {
    const config = this.options.ui.extensions;
    if (!config) return;

    const container = this.resolvePanelContainer(
      { ...config, panelId: config.panelId ?? "extensions" },
      "extensions",
    );
    if (!container) {
      console.warn("[Editor] Eklentiler paneli mount edilemedi.");
      return;
    }

    this.purgeOrphanExtensions();
    this.extensionsMount = ExtensionsPanelController.mount({
      container,
      editor: {
        listExtensions: () => this.listExtensions(),
        installExtension: (pkg, opts) => this.installExtension(pkg, opts),
        uninstallExtension: (id, opts) => this.uninstallExtension(id, opts),
        setExtensionEnabled: (id, enabled) =>
          this.setExtensionEnabled(id, enabled),
        exportUiKit: (opts) => this.exportUiKit(opts),
        getProject: () => this.getProject(),
        publishExtension: this.options.registryUrl
          ? (pkg) => this.publishExtension(pkg)
          : undefined,
      },
    });
  }

  private bootstrapExtensionRegistry(): void {
    if (this.options.onExtensionTelemetry) {
      setExtensionTelemetrySink(this.options.onExtensionTelemetry);
    }
    if (this.options.registryUrl?.trim()) {
      setExtensionRegistryClient(
        createHttpExtensionRegistry({
          baseUrl: this.options.registryUrl.trim(),
          apiKey: this.options.registryApiKey,
          fallbackToMemory: true,
        }),
      );
    }
  }

  async publishExtension(pkg: ExtensionPackage): Promise<void> {
    const baseUrl = this.options.registryUrl?.trim();
    if (!baseUrl) {
      throw new Error(
        "Registry URL yok. EditorOptions.registryUrl ayarlayın.",
      );
    }
    await publishExtensionToHttpRegistry(
      {
        baseUrl,
        apiKey: this.options.registryApiKey,
      },
      pkg,
    );
  }

  private bootstrapHostExtensions(): void {
    this.bootstrapExtensionRegistry();
    seedDemoUiKitRegistry();
    const packages = this.options.extensions ?? [];
    for (const pkg of packages) {
      this.bootExtensionPackages.set(pkg.manifest.id, pkg);
      const existing = this.listExtensions().find((e) => e.id === pkg.manifest.id);
      if (
        existing &&
        existing.version === pkg.manifest.version &&
        existing.source === "npm"
      ) {
        if (existing.enabled) void this.activateInstalledExtension(pkg);
        continue;
      }
      this.installExtension(pkg, {
        source: "npm" as ExtensionSource,
        conflict: existing ? "replace" : "skip",
        allowUpdate: true,
      });
    }

    // Zaten kurulu eklentilerin plugin runtime'ını yeniden etkinleştir
    for (const installed of this.listExtensions()) {
      if (!installed.enabled) continue;
      const pkg = this.bootExtensionPackages.get(installed.id);
      if (pkg) void this.activateInstalledExtension(pkg);
    }
  }

  private async activateInstalledExtension(
    pkg: ExtensionPackage,
  ): Promise<void> {
    try {
      const integrity = verifyExtensionIntegrity(pkg);
      if (!integrity.ok) {
        const msg = `Eklenti bütünlüğü uyuşmadı: ${pkg.manifest.id}`;
        console.warn(`[Editor] ${msg}`, integrity);
        this.toastError(msg);
        return;
      }

      clearExtensionContributions(
        pkg.manifest.id,
        this.extensionContributionHost(),
      );

      const host = {
        getTheme: () => this.getTheme(),
        on: (event: string, handler: (payload: unknown) => void) =>
          this.on(event as never, handler as never),
        notify: (message: string, level?: "info" | "warn" | "error") => {
          if (level === "error") this.toastError(message);
          else if (level === "warn") console.warn(`[extension] ${message}`);
          else console.info(`[extension] ${message}`);
        },
      };

      let runtime = null;
      if (pkg.activate || pkg.deactivate) {
        runtime = await activateExtensionPackage(pkg, host);
      } else if (pkg.pluginSource?.trim()) {
        runtime = await activateSandboxedPlugin(pkg, host);
      }

      if (runtime) {
        applyExtensionContributions(
          this.rootContainer,
          runtime,
          this.extensionContributionHost(),
        );
      }
    } catch (error) {
      console.warn(
        `[Editor] Extension activate failed: ${pkg.manifest.id}`,
        error,
      );
      this.emit("extension:failed", {
        extensionId: pkg.manifest.id,
        errors: [error instanceof Error ? error.message : String(error)],
      });
    }
  }

  private mountCanvasEmptyState(): void {
    if (!this.canvasContainer) return;
    this.canvasEmptyMount = CanvasEmptyStateController.mount(this.canvasContainer, this);
    this.apiBindBadgesMount = CanvasApiBindBadgesController.mount(this.canvasPanelHost, this);
  }

  private mountEditorKeyboard(): void {
    this.keyboardMount = EditorKeyboardController.mount(this.rootContainer, this);
  }

  private bindPanelSyncEvents(): void {
    this.on("asset:created", () => this.assetsMount?.update());
    this.on("asset:updated", () => this.assetsMount?.update());
    this.on("asset:deleted", () => this.assetsMount?.update());
    this.on("asset:uploaded", () => this.assetsMount?.update());

    this.on("layout:created", () => this.layoutsMount?.update());
    this.on("layout:updated", () => {
      this.layoutsMount?.update();
      this.refreshCurrentPageCanvas();
    });
    this.on("layout:deleted", () => {
      this.layoutsMount?.update();
      this.refreshCurrentPageCanvas();
    });
    this.on("layout:applied", (event) => {
      const pageId = event.data?.pageId as ID | undefined;
      if (pageId && pageId === this.state.currentPage) {
        this.renderPage(pageId);
      }
    });

    this.on("route:created", () => this.routesMount?.update());
    this.on("route:updated", () => this.routesMount?.update());
    this.on("route:deleted", () => this.routesMount?.update());

    this.on("navigation:created", () => this.navigationsMount?.update());
    this.on("navigation:updated", () => this.navigationsMount?.update());
    this.on("navigation:deleted", () => this.navigationsMount?.update());

    this.on("component:created", () => this.componentsMount?.update());
    this.on("component:updated", (event) => {
      this.componentsMount?.update();
      const componentId = event.data?.component?.id as ID | undefined;
      if (componentId && this.state.componentEditMode === componentId) {
        const name = event.data?.component?.name as string | undefined;
        this.renderComponentCanvas(componentId);
        if (name) {
          this.topBarMount?.updateLayoutModeBanner(undefined, name);
        }
      }
    });
    this.on("component:deleted", () => this.componentsMount?.update());

    this.on("project:imported", () => {
      this.apiMount?.update();
      this.topBarMount?.refresh();
      this.refreshCurrentPageCanvas();
    });

    this.on("inspector:context", () => this.inspectorMount?.refresh());

    this.on("page:rendered", () => {
      this.canvasEmptyMount?.refresh();
      this.domLayersMount?.refresh();
    });
    this.on("component:canvas-rendered", () => {
      this.canvasEmptyMount?.refresh();
    });
    this.on("layout:canvas-rendered", () => {
      this.canvasEmptyMount?.refresh();
    });
    this.on("element:selected", () => {
      this.domLayersMount?.refresh();
    });
  }

  private triggerAssetUpload(): void {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    if (this.options.ui.assets?.accept) input.accept = this.options.ui.assets.accept;
    input.addEventListener("change", async () => {
      if (!input.files) return;
      for (const file of Array.from(input.files)) {
        await this.uploadAsset(file);
      }
      this.assetsMount?.update();
    });
    input.click();
  }

  private handleAssetToolbarDelete(): void {
    if (!this.selectedAssetId) return;
    const asset = this.getAsset(this.selectedAssetId);
    if (!asset) return;
    this.openEditorModal({
      config: ASSET_DELETE_MODAL,
      initialValues: { name: asset.name, type: asset.type },
      onSubmit: () => {
        this.removeAsset(asset.id);
        this.selectedAssetId = undefined;
        this.assetsMount?.update();
      },
    });
  }

  private handleAssetToolbarEdit(): void {
    if (!this.selectedAssetId) return;
    const asset = this.getAsset(this.selectedAssetId);
    if (!asset) return;
    this.openEditorModal({
      config: ASSET_EDIT_MODAL,
      initialValues: {
        name: asset.name,
        type: asset.type,
        alt: asset.metadata?.alt ?? "",
        description: asset.metadata?.description ?? "",
      },
      onSubmit: ({ values }) => {
        this.updateAsset(asset.id, {
          name: String(values.name ?? asset.name),
          type: values.type as Asset["type"],
          metadata: {
            ...asset.metadata,
            alt: String(values.alt ?? ""),
            description: String(values.description ?? ""),
          },
        });
        this.assetsMount?.update();
      },
    });
  }

  private handleLayoutToolbarAdd(): void {
    const existingGroups = collectLayoutGroups(this.getProject().layouts);

    this.openEditorModal({
      config: withLayoutGroupField(LAYOUT_CREATE_MODAL, existingGroups),
      initialValues: { name: "", description: "", category: "layout", group: "", template: "blank" },
      onSubmit: ({ values }) => {
        const id = `layout-${Date.now()}` as ID;
        const layout = createLayoutFromTemplate(
          String(values.template ?? "blank"),
          id,
          String(values.name ?? "Yeni Layout"),
        );
        const enriched: Layout = {
          ...layout,
          description: values.description ? String(values.description) : layout.description,
          category: (values.category as ElementCategory) ?? "layout",
          group: resolveLayoutGroupChoice(values.group, existingGroups),
        };
        this.addLayout(enriched);
        this.layoutsMount?.update();
      },
    });
  }

  private handleLayoutToolbarDelete(): void {
    if (!this.selectedLayoutId) return;
    const layout = this.getLayoutOrThrow(this.selectedLayoutId);
    this.openEditorModal({
      config: LAYOUT_DELETE_MODAL,
      initialValues: { name: layout.name },
      onSubmit: () => {
        this.removeLayout(layout.id);
        this.selectedLayoutId = undefined;
        this.layoutsMount?.update();
      },
    });
  }

  private handleRouteToolbarAdd(): void {
    this.openEditorModal({
      config: ROUTE_CREATE_MODAL,
      initialValues: { name: "", path: "/", pageId: "", layoutId: "", redirect: "", metaTitle: "" },
      onSubmit: ({ values }) => {
        const id = `route-${Date.now()}` as ID;
        const route = RouteControllers.create(
          id,
          String(values.path ?? "/") as Path,
          String(values.name ?? "Route"),
          {
            page: values.pageId ? (String(values.pageId) as ID) : undefined,
            layout: values.layoutId ? (String(values.layoutId) as ID) : undefined,
            redirect: values.redirect ? (String(values.redirect) as Path) : undefined,
            meta: values.metaTitle ? { title: String(values.metaTitle) } : undefined,
          },
        );
        this.addRoute(route);
        this.routesMount?.update();
      },
    });
  }

  private handleRouteToolbarEdit(): void {
    if (!this.selectedRouteId) return;
    const route = this.project.routes?.find((r) => r.id === this.selectedRouteId);
    if (!route) return;
    this.openEditorModal({
      config: ROUTE_EDIT_MODAL,
      initialValues: {
        name: route.name,
        path: route.path,
        pageId: route.page ?? "",
        layoutId: route.layout ?? "",
        redirect: route.redirect ?? "",
        metaTitle: route.meta?.title ?? "",
      },
      onSubmit: ({ values }) => {
        this.updateRoute(route.id, {
          name: String(values.name ?? route.name),
          path: String(values.path ?? route.path) as Path,
          page: values.pageId ? (String(values.pageId) as ID) : undefined,
          layout: values.layoutId ? (String(values.layoutId) as ID) : undefined,
          redirect: values.redirect ? (String(values.redirect) as Path) : undefined,
          meta: { ...route.meta, title: String(values.metaTitle ?? "") },
        });
        this.routesMount?.update();
      },
    });
  }

  private handleRouteToolbarDelete(): void {
    if (!this.selectedRouteId) return;
    const route = this.project.routes?.find((r) => r.id === this.selectedRouteId);
    if (!route) return;
    this.openEditorModal({
      config: ROUTE_DELETE_MODAL,
      initialValues: { name: route.name, path: route.path },
      onSubmit: () => {
        this.removeRoute(route.id);
        this.selectedRouteId = undefined;
        this.routesMount?.update();
      },
    });
  }

  private handleNavigationToolbarAdd(): void {
    this.openEditorModal({
      config: NAVIGATION_CREATE_MODAL,
      initialValues: { name: "Ana Menü", type: "header" },
      onSubmit: ({ values }) => {
        const id = `nav-${Date.now()}` as ID;
        const nav = NavigationControllers.create(
          id,
          String(values.name ?? "Menü"),
          values.type as Navigation["type"],
          [],
        );
        this.addNavigation(nav);
        this.navigationsMount?.update();
      },
    });
  }

  private handleNavigationToolbarDelete(): void {
    if (!this.selectedNavigationId) return;
    this.removeNavigation(this.selectedNavigationId);
    this.selectedNavigationId = undefined;
    this.navigationsMount?.update();
  }

  private handleNavItemToolbarEdit(): void {
    this.openEditorModal({
      config: NAV_ITEM_MODAL,
      initialValues: { label: "Yeni öğe", route: "/", url: "", icon: "", visible: true },
      onSubmit: ({ values }) => {
        const navs = this.project.navigations ?? [];
        const target = navs[0];
        if (!target) return;
        const item = NavigationControllers.createItem(`nav-item-${Date.now()}` as ID, String(values.label ?? "Öğe"), {
          route: values.route ? (String(values.route) as Path) : undefined,
          url: values.url ? String(values.url) : undefined,
          icon: values.icon ? String(values.icon) : undefined,
          visible: Boolean(values.visible),
        });
        this.updateNavigation(target.id, { items: [...target.items, item] });
        this.navigationsMount?.update();
      },
    });
  }

  private resolveActiveComponentFormDefaults(
    fallbackCategory: ElementCategory = "custom",
  ): { category: ElementCategory; group: string } {
    return resolveComponentFormDefaults({
      components: this.getProject().components,
      selectedComponentId: this.selectedComponentId,
      focusedSection: this.focusedComponentSection,
      fallbackCategory,
    });
  }

  private handleComponentToolbarAdd(): void {
    const existingGroups = collectComponentGroups(this.getProject().components);
    const defaults = this.resolveActiveComponentFormDefaults("custom");

    this.openEditorModal({
      config: withComponentGroupField(COMPONENT_CREATE_MODAL, existingGroups),
      initialValues: {
        name: "Yeni Component",
        category: defaults.category,
        group: defaults.group,
      },
      onSubmit: ({ values }) => {
        const id = `comp-${Date.now()}` as ID;
        const component = ComponentControllers.create(id, String(values.name ?? "Component"), {
          tag: "div",
          content: String(values.name ?? "Component"),
          attributes: { class: "p-4 border rounded" },
        }, {
          category: values.category as Component["category"],
          group: resolveComponentGroupChoice(values.group, existingGroups),
        });
        this.addComponent(component);
        this.componentsMount?.update();
        this.syncBlocksFromProject();
      },
    });
  }

  private handleImportHtmlAsComponent(): void {
    const existingGroups = collectComponentGroups(this.getProject().components);
    const doc = this.rootContainer.ownerDocument;
    const defaults = this.resolveActiveComponentFormDefaults("content");

    this.openEditorModal({
      config: withComponentGroupField(COMPONENT_HTML_IMPORT_MODAL, existingGroups),
      initialValues: {
        name: "İçe Aktarılan Component",
        category: defaults.category,
        group: defaults.group,
        html: "",
        css: "",
        alsoRegisterGlobalStyle: false,
        openInEditor: true,
      },
      onSubmit: ({ values }) => {
        const html = String(values.html ?? "").trim();
        if (!html) return;

        const pastedCss = String(values.css ?? "").trim();
        let parsed;
        try {
          parsed = parseHtmlToComponentTree(html, doc);
        } catch (error) {
          const message =
            error instanceof HtmlImportError
              ? error.message
              : "HTML içe aktarılamadı.";
          console.warn("[Editor] HTML import hatası:", message);
          this.toastError(message);
          return;
        }

        if (parsed.warnings.length > 0) {
          console.info("[Editor] HTML import uyarıları:", parsed.warnings);
        }

        const htmlHasClasses =
          htmlSourceHasClassAttributes(html) ||
          elementTreeHasClassAttributes(parsed.element);

        const evaluation = evaluateCssImport({
          extractedStyles: parsed.extractedStyles,
          pastedCss,
          htmlHasClasses,
        });

        if (evaluation.blocked) {
          this.toastError(getMessages().toast.htmlImportDirectivesBlocked);
          return;
        }

        if (evaluation.preflightWarning) {
          ToastController.info(
            doc,
            getMessages().toast.htmlImportPreflightWarning,
          );
        }

        if (evaluation.missingCssWarning) {
          ToastController.info(doc, getMessages().toast.htmlImportMissingCss);
        }

        const componentId = `comp-${Date.now()}` as ID;
        const prepared = BlockControllers.prepareElementForEditor(
          parsed.element,
          `el-${Date.now()}` as ID,
          componentId,
        );

        const mergedStyles = evaluation.mergedCss.trim();
        const component = ComponentControllers.create(
          componentId,
          String(values.name ?? "Component"),
          prepared,
          {
            category: values.category as Component["category"],
            group: resolveComponentGroupChoice(values.group, existingGroups),
            ...(mergedStyles ? { styles: mergedStyles } : {}),
            metadata: {
              id: componentId,
              type: "component",
              category: values.category as Component["category"],
              label: String(values.name ?? "Component"),
              description: "HTML içe aktarımı",
            },
          },
        );

        this.addComponent(component);
        this.componentsMount?.update();
        this.syncBlocksFromProject();
        this.selectedComponentId = componentId;

        if (values.alsoRegisterGlobalStyle && mergedStyles) {
          const assetId = `asset-style-${Date.now()}` as ID;
          const dataUrl = encodeCssAsDataUrl(mergedStyles) as Path;
          const asset: Asset = {
            id: assetId,
            name: `${String(values.name ?? "Component")} styles.css`,
            type: "style",
            path: dataUrl,
            url: dataUrl,
            size: mergedStyles.length,
            mimeType: "text/css",
            metadata: { applyGlobally: true, format: "css" },
            createdAt: this.now(),
          };
          this.addAsset(asset);
          this.setAssetGlobalStyle(assetId, true);
          ToastController.info(
            doc,
            getMessages().toast.htmlImportGlobalStyleRegistered,
          );
        }

        this.toastSuccess(getMessages().toast.htmlImportSuccess);

        if (values.openInEditor !== false) {
          this.prepareEditWorkspaceWithBlocksPanel();
          this.enterComponentEditMode(componentId);
        } else {
          this.applyRuntimeStylesToCanvas(this.state.currentPage, componentId);
        }
      },
    });
  }

  private handleComponentToolbarDelete(): void {
    if (!this.selectedComponentId) return;
    this.removeComponent(this.selectedComponentId);
    this.selectedComponentId = undefined;
    this.componentsMount?.update();
    this.syncBlocksFromProject();
  }

  private handleApiToolbarAdd(): void {
    this.openEditorModal({
      config: API_ENDPOINT_CREATE_MODAL,
      mountTarget: this.rootContainer,
      onSubmit: ({ values }) => {
        const name = String(values.name ?? "").trim() || "Yeni Endpoint";
        const path = String(values.path ?? "").trim() || "/";
        const method = String(values.method ?? "GET").toUpperCase() as
          | "GET"
          | "POST"
          | "PUT"
          | "PATCH"
          | "DELETE";
        const id = `api-${Date.now()}` as ID;
        addApiEndpoint(this, {
          id,
          name,
          method,
          path: path.startsWith("/") ? path : `/${path}`,
        });
        this.apiMount?.update();
      },
    });
  }

  private handleApiToolbarEdit(): void {
    const endpointId =
      this.state.inspectorContext?.type === "apiEndpoint"
        ? this.state.inspectorContext.id
        : undefined;
    if (!endpointId) {
      this.toastError("Düzenlemek için bir endpoint seçin.");
      return;
    }

    const endpoint = ensureProjectApi(this).endpoints?.find(
      (entry) => entry.id === endpointId,
    );
    if (!endpoint) {
      this.toastError(`Endpoint bulunamadı: ${endpointId}`);
      return;
    }

    this.openEditorModal({
      config: API_ENDPOINT_EDIT_MODAL,
      mountTarget: this.rootContainer,
      initialValues: {
        id: String(endpoint.id),
        name: endpoint.name,
        method: endpoint.method,
        path: endpoint.path,
      },
      onSubmit: ({ values }) => {
        const name = String(values.name ?? "").trim() || endpoint.name;
        const path = String(values.path ?? "").trim() || endpoint.path;
        const method = String(values.method ?? endpoint.method).toUpperCase() as
          | "GET"
          | "POST"
          | "PUT"
          | "PATCH"
          | "DELETE";
        this.updateApiEndpoint(endpointId, {
          name,
          method,
          path: path.startsWith("/") ? path : `/${path}`,
        });
        this.apiMount?.update();
      },
    });
  }

  private resolvePanelMountTarget(
    target: HTMLElement | string,
    scope: HTMLElement,
  ): HTMLElement {
    return resolvePanelSelector(scope, target);
  }

  private syncPanelStateFromLayout(): void {
    const fresh = PanelControllers.createState(this.panelLayout);
    const mergedPanels = { ...fresh.panels };

    for (const panel of this.panelLayout.panels) {
      const existing = this.panelState.panels[panel.id];
      if (existing) {
        mergedPanels[panel.id] = existing;
      }
    }

    this.panelState = {
      layoutId: this.panelLayout.id,
      activePanelByZone: {
        ...fresh.activePanelByZone,
        ...this.panelState.activePanelByZone,
      },
      panels: mergedPanels,
    };
    this.updateState({ panels: this.panelState });
  }

  private resolveContainer(target: HTMLElement | string): HTMLElement {
    const resolved = typeof target === 'string'
      ? document.querySelector(target) as HTMLElement | null
      : target;

    if (!resolved) {
      throw new Error(`Container bulunamadı: ${target}`);
    }

    return resolved;
  }

  private cloneProject(project: ProjectSchema): ProjectSchema {
    return JSON.parse(JSON.stringify(project)) as ProjectSchema;
  }

  private applyContentSlotMove(
    page: Page,
    layout: Layout,
    layoutId: ID,
    targetPageId: ID,
    draggedId: ID,
    position: ElementMovePosition,
  ): void {
    const content = [...(page.content ?? [])];
    const inPage = findElementInTree(content, draggedId);
    const inLayout = findElementInTree([layout.structure], draggedId);

    if (inPage) {
      const extracted = extractElementFromTree(content, draggedId);
      if (!extracted) return;

      let next: HTMLElementTypes[];
      if (position === "before") {
        next = [extracted.element, ...extracted.tree];
      } else {
        next = insertIntoPageContentSlot(extracted.tree, extracted.element);
      }

      this.commitPageContent(targetPageId, next);
      return;
    }

    if (inLayout) {
      const extracted = extractElementFromTree([layout.structure], draggedId);
      if (!extracted) return;

      this.updateLayout(layoutId, { structure: extracted.tree[0]! });
      const nextContent = insertIntoPageContentSlot(page.content ?? [], extracted.element);
      this.commitPageContent(targetPageId, nextContent);
    }
  }

  private applyCrossTreeMove(
    page: Page,
    layout: Layout | undefined,
    layoutId: ID | undefined,
    targetPageId: ID,
    draggedId: ID,
    targetId: ID,
    position: ElementMovePosition,
  ): void {
    const dragged = findEditableElement(this.project, page, draggedId);
    const target = findEditableElement(this.project, page, targetId);
    if (!dragged || !target || !layout || !layoutId) return;

    if (dragged.source === "page" && target.source === "layout") {
      const extracted = extractElementFromTree([...(page.content ?? [])], draggedId);
      if (!extracted) return;

      const structure = insertElementRelative(
        [layout.structure],
        targetId,
        extracted.element,
        position,
      );
      if (!structure) return;

      this.updatePage(targetPageId, { content: extracted.tree });
      this.updateLayout(layoutId, { structure: structure[0]! });
      this.refreshCurrentPageCanvas();
      return;
    }

    if (dragged.source === "layout" && target.source === "page") {
      const extracted = extractElementFromTree([layout.structure], draggedId);
      if (!extracted) return;

      const nextContent = insertElementRelative(
        [...(page.content ?? [])],
        targetId,
        extracted.element,
        position,
      );
      if (!nextContent) return;

      this.updateLayout(layoutId, { structure: extracted.tree[0]! });
      this.commitPageContent(targetPageId, nextContent);
    }
  }

  private afterPageDependentsChanged(pageId: ID, routePath?: string): void {
    syncPageDependents(this, pageId, routePath);
    this.routesMount?.update();
    this.navigationsMount?.update();
  }

  private prepareProject(project: ProjectSchema): ProjectSchema {
    const cloned = this.cloneProject(project);
    const { layouts, changed: layoutsChanged } = normalizeProjectLayoutEditorIds(
      cloned.layouts,
    );
    const { pages, changed: pagesChanged } = normalizeProjectPageEditorIds(
      cloned.pages,
    );
    const withIds = migrateProjectExtensions({
      ...cloned,
      ...(layoutsChanged ? { layouts } : {}),
      ...(pagesChanged ? { pages } : {}),
    });
    return ThemeLibraryController.ensureLibrary(withIds);
  }

  private layoutRootElementId(layoutId: ID): ID {
    return `lyt-${layoutId}-root` as ID;
  }

  private updateState(partial: Partial<EditorState>): void {
    this.state = { ...this.state, ...partial };
  }

  private commitProject(next: ProjectSchema): void {
    this.project = this.prepareProject(next);
    this.invalidateStylePanelCssCache();
    this.markDirty();
    this.saveToHistory();
  }

  private now(): Timestamp {
    return new Date().toISOString() as Timestamp;
  }

  private ensureCurrentPage(pageId?: ID): ID {
    const target = pageId || this.state.currentPage;
    if (!target) {
      throw new Error('Aktif sayfa bulunamadı');
    }
    return target;
  }

  private getPageOrThrow(pageId: ID): Page {
    const page = this.project.pages?.find((p: { id: any; }) => p.id === pageId);
    if (!page) {
      throw new Error(`Sayfa bulunamadı: ${pageId}`);
    }
    return page;
  }

  private getLayoutOrThrow(layoutId: ID): Layout {
    const layout = this.project.layouts?.find((l: { id: any; }) => l.id === layoutId);
    if (!layout) {
      throw new Error(`Layout bulunamadı: ${layoutId}`);
    }
    return layout;
  }

  private getNavigationOrThrow(navigationId: ID): Navigation {
    const navigation = this.project.navigations?.find((n: { id: any; }) => n.id === navigationId);
    if (!navigation) {
      throw new Error(`Navigation bulunamadı: ${navigationId}`);
    }
    return navigation;
  }

  private requireTheme(): Theme {
    return ThemeLibraryController.getActiveTheme(this.project);
  }

  private mountThemeSystemWatcher(): void {
    const doc = this.rootContainer.ownerDocument;
    this.themeSystemCleanup?.();
    this.themeSystemCleanup = ThemeRuntimeController.watchSystemTheme(doc, () => {
      const active = ThemeLibraryController.getActiveTheme(this.project);
      if (active.mode === "system") {
        this.applyTheme(active.id);
      }
    });
  }

  private insertElementIntoTree(
    content: HTMLElementTypes[],
    targetElementId: ID,
    element: HTMLElementTypes,
  ): HTMLElementTypes[] | null {
    let found = false;

    const walk = (nodes: readonly HTMLElementTypes[]): HTMLElementTypes[] =>
      nodes.map((node) => {
        const nodeId = getElementId(node);

        if (nodeId === targetElementId) {
          found = true;
          return {
            ...node,
            children: [...(node.children ?? []), element],
          };
        }

        if (node.children?.length) {
          return {
            ...node,
            children: walk(node.children),
          };
        }

        return node;
      });

    const updated = walk(content);
    return found ? updated : null;
  }

  private findElementIndex(page: Page, elementId: string): { index: number; content: HTMLElementTypes[] } {
    const content = [...(page.content || [])];
    const index = content.findIndex((el, idx) => {
      const elId = (el as any).attributes?.id || (el as any).attributes?.['data-id'] || idx.toString();
      return elId === elementId;
    });

    if (index === -1) {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }

    return { index, content };
  }

  private updateCollection<T extends { id: ID }>(
    collection: readonly T[] | undefined,
    id: ID,
    updater: (item: T) => T,
    notFoundMessage: string,
  ): { items: T[]; updated: T } {
    const list = collection || [];
    const index = list.findIndex(item => item.id === id);

    if (index === -1) {
      throw new Error(notFoundMessage);
    }

    const updated = updater(list[index]);
    const items = [...list.slice(0, index), updated, ...list.slice(index + 1)];
    return { items, updated };
  }

  private removeFromCollection<T extends { id: ID }>(
    collection: readonly T[] | undefined,
    id: ID,
    notFoundMessage: string,
  ): { items: T[] } {
    const list = collection || [];
    const exists = list.some(item => item.id === id);

    if (!exists) {
      throw new Error(notFoundMessage);
    }

    return { items: list.filter(item => item.id !== id) };
  }

  private renderErrorResult(errors: string[], startTime: number): RenderResult {
    return RenderControllers.createResult("failed", "html", "", {
      errors: errors.map((message) => ({
        field: "render",
        message,
        code: "RENDER_ERROR",
      })),
      duration: performance.now() - startTime,
    });
  }
}

export default Editor;

