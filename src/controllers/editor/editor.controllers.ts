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
import { ID, Timestamp, Path } from "../../modules/common/core.types";
import { Component } from "../../modules/component/component.types";
import { DragDropState, DropZone } from "../../modules/dragdrop/dragdrop.types";
import { EventType, EventHandler } from "../../modules/event/event.types";
import { isHTMLElement, isComponent, isPage, isAsset } from "../../modules/guards/type-guards";
import { Layout } from "../../modules/layout/layout.types";
import { Navigation } from "../../modules/navigation/navigation.types";
import { Page } from "../../modules/page/page.types";
import { ProjectSchema, ProjectMetadata } from "../../modules/project/project.types";
import { RenderConfig, RenderResult } from "../../modules/render/render.types";
import { Route } from "../../modules/route/route.types";
import { Theme } from "../../modules/theme/theme.types";
import { ValidationResult, ValidationRule } from "../../modules/validation/validation.types";
import { EventEmitter } from "../event/event.controllers";
import { FactoryRegistry } from "../factory/factory.controllers";
import JsonConverter from "../common/bundle";
import { HTMLElementTypes } from "../../modules/html/html_element.types";
import { ProjectControllers } from "../project/project.controllers";
import { ComponentBuilder, ComponentControllers } from "../component/component.controllers";
import { RenderControllers } from "../render/render.controllers";
import { HTMLElementBuilder } from "../html/html_element.controllers";
import { PageBuilder, PageControllers } from "../page/page.controllers";
import type {
  EditorConfig,
  EditorPageListConfig,
  EditorPagePropertiesConfig,
  EditorState,
} from "../../modules/editor/editor.types";
import {
  DEFAULT_EDITOR_PANEL_LAYOUT,
  EDITOR_PANEL_ATTR,
  type EditorPanel,
  type EditorPanelInput,
  type EditorPanelLayout,
  type EditorPanelState,
  type PanelToolbarBuiltinAction,
  type PanelZone,
} from "../../modules/panel/index";
import { PanelControllers } from "../panel/panel.controllers";
import {
  PageListController,
  type PageListMountResult,
} from "../panel/page-list.controllers";
import {
  PagePropertiesController,
  type PagePropertiesMountResult,
} from "../panel/page-properties.controllers";
import {
  PanelToolbarController,
  type PanelToolbarMountResult,
} from "../panel/panel-toolbar.controllers";
import {
  ModalController,
  PAGE_CREATE_MODAL,
  PAGE_DELETE_MODAL,
  PAGE_EDIT_MODAL,
} from "../ui/modal/index";
import {
  EDITOR_ROOT_CLASS,
  PanelShell,
  resolvePanelSelector,
} from "../panel/panel.shell";

export type {
  EditorConfig,
  EditorPageListConfig,
  EditorPagePropertiesConfig,
  EditorState,
} from "../../modules/editor/editor.types";

export class Editor {
  private readonly eventEmitter = new EventEmitter();
  private readonly config: Required<
    Omit<EditorConfig, "panels" | "pageList" | "pageProperties" | "onPanelToolbarAction">
  > & Pick<EditorConfig, "panels" | "pageList" | "pageProperties" | "onPanelToolbarAction">;
  private readonly factoryRegistry = new FactoryRegistry();
  private project: ProjectSchema;
  private state: EditorState = { isDirty: false };
  private rootContainer: HTMLElement;
  private canvasContainer!: HTMLElement;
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
  private pagePropertiesMount?: PagePropertiesMountResult;
  private toolbarMounts: PanelToolbarMountResult[] = [];
  private customToolbarHandlers = new Map<ID, Map<ID, () => void>>();
  private activeModalClose?: () => void;

  constructor(config: EditorConfig = {}) {
    this.config = this.withDefaults(config);
    this.project = this.cloneProject(this.config.project);
    this.rootContainer = this.resolveContainer(this.config.container);
    this.panelLayout = this.initializePanelLayout(config);
    this.mountPanelShell();
    this.panelState = PanelControllers.createState(this.panelLayout);
    this.state = { isDirty: false, panels: this.panelState };
    this.mountPanelToolbars();
    this.mountPageList();
    this.mountPageProperties();

    if (this.config.autoSave) {
      this.startAutoSave();
    }

    if (this.config.enableHistory) {
      this.saveToHistory();
    }

    this.emit('editor:initialized', { editor: this });
  }

  /**
   * Proje şemasını döndürür
   */
  getProject(): Readonly<ProjectSchema> {
    return this.cloneProject(this.project);
  }

  /**
   * Mevcut editör durumunu döndürür
   */
  getState(): Readonly<EditorState> {
    return { ...this.state };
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
  addPage(page: Page): void {
    const pages = [...(this.project.pages || []), page];
    this.commitProject({ ...this.project, pages });
    this.emit('page:created', { page });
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
  }

  /**
   * Sayfa siler
   */
  removePage(pageId: ID): void {
    const { items } = this.removeFromCollection(this.project.pages, pageId, `Sayfa bulunamadı: ${pageId}`);
    this.commitProject({ ...this.project, pages: items });
    this.emit('page:deleted', { pageId });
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
    const page = this.getPageOrThrow(pageId);
    const renderTarget = target
      ? this.resolveContainer(target)
      : this.canvasContainer;

    renderTarget.innerHTML = '';

    let lastElement: HTMLElement | null = null;
    (page.content || []).forEach((element: any) => {
      const rendered = JsonConverter.render(element, renderTarget);
      if (rendered) {
        lastElement = rendered as HTMLElement;
      }
    });

    this.updateState({ currentPage: pageId });
    this.emit('page:rendered', { pageId, page });
    return lastElement;
  }

  /**
   * Element ekler (mevcut sayfaya)
   */
  addElement(element: HTMLElementTypes, pageId?: ID): void {
    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);
    const updatedContent = [...(page.content || []), element];

    this.updatePage(targetPageId, { content: updatedContent });

    if (this.state.currentPage === targetPageId) {
      JsonConverter.render(element, this.canvasContainer);
    }

    this.emit('element:created', { element, pageId: targetPageId });
  }

  /**
   * Element günceller
   */
  updateElement(elementId: string, updates: Partial<HTMLElementTypes>, pageId?: ID): void {
    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);
    const { index, content } = this.findElementIndex(page, elementId);

    const updatedElement: HTMLElementTypes = { ...content[index], ...updates };
    const updatedContent = [...content.slice(0, index), updatedElement, ...content.slice(index + 1)];

    this.updatePage(targetPageId, { content: updatedContent });
    this.emit('element:updated', { elementId, element: updatedElement, pageId: targetPageId });
  }

  /**
   * Element siler (recursive - nested elementleri de destekler)
   */
  removeElement(elementId: string, pageId?: ID): void {
    const targetPageId = this.ensureCurrentPage(pageId);
    const page = this.getPageOrThrow(targetPageId);
    
    // Path string kontrolü (örn: "element[2].children[0]")
    if (elementId.includes('.children[') || elementId.startsWith('element[')) {
      // Path string ise, path'e göre sil
      const result = this.removeElementByPath([...(page.content || [])], elementId);
      if (result) {
        this.updatePage(targetPageId, { content: result });
        this.emit('element:deleted', { elementId, pageId: targetPageId });
        return;
      }
    }
    
    // Önce root level'da ara
    const rootIndex = (page.content || []).findIndex((el: any) => {
      const elId = (el as any).attributes?.id || (el as any).attributes?.['data-id'];
      return elId === elementId;
    });

    if (rootIndex !== -1) {
      // Root level element bulundu
      const updatedContent = [...(page.content || [])];
      updatedContent.splice(rootIndex, 1);
      this.updatePage(targetPageId, { content: updatedContent });
      this.emit('element:deleted', { elementId, pageId: targetPageId });
      return;
    }

    // Nested element ara ve sil
    const updatedContent = this.removeNestedElement([...(page.content || [])], elementId);
    if (updatedContent) {
      this.updatePage(targetPageId, { content: updatedContent });
      this.emit('element:deleted', { elementId, pageId: targetPageId });
    } else {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }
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
    if (!this.config.enableHistory || this.historyIndex <= 0) {
      return false;
    }

    this.historyIndex--;
    this.project = this.cloneProject(this.history[this.historyIndex]);
    this.markDirty();
    this.emit('history:undo', { project: this.project });
    return true;
  }

  /**
   * Redo işlemi
   */
  redo(): boolean {
    if (!this.config.enableHistory || this.historyIndex >= this.history.length - 1) {
      return false;
    }

    this.historyIndex++;
    this.project = this.cloneProject(this.history[this.historyIndex]);
    this.markDirty();
    this.emit('history:redo', { project: this.project });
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
    if (!this.config.enableHistory) return;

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
  }

  /**
   * Durumu "kaydedilmiş" olarak işaretler
   */
  markSaved(): void {
    this.updateState({ isDirty: false, lastSaved: this.now() });
    this.emit('project:saved', { project: this.project });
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
        this.markSaved();
        this.emit('project:autosaved', { project: this.project });
      }
    }, this.config.autoSaveInterval);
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

  // ============================================
  // Theme Yönetimi
  // ============================================

  /**
   * Theme ekler
   */
  addTheme(theme: Theme): void {
    this.commitProject({ ...this.project, theme });
    this.emit('theme:created', { theme });
  }

  /**
   * Theme günceller
   */
  updateTheme(updates: Partial<Theme>): void {
    const theme = this.requireTheme();
    const updatedTheme: Theme = {
      ...theme,
      ...updates,
      id: theme.id,
      updatedAt: this.now(),
    };

    this.commitProject({ ...this.project, theme: updatedTheme });
    this.emit('theme:updated', { theme: updatedTheme });
  }

  /**
   * Theme'i uygular
   */
  applyTheme(themeId?: ID): void {
    const theme = this.requireTheme();
    const targetThemeId = themeId || theme.id;

    if (theme.id !== targetThemeId) {
      throw new Error(`Theme bulunamadı: ${targetThemeId}`);
    }

    const root = this.rootContainer.ownerDocument.documentElement;
    if (theme.colors) {
      Object.entries(theme.colors).forEach(([key, value]) => {
        if (value) {
          root.style.setProperty(`--color-${key}`, value);
        }
      });
    }

    this.emit('theme:applied', { themeId: targetThemeId, theme });
    this.emit('theme:changed', { themeId: targetThemeId });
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
    this.commitProject({ ...this.project, assets: items });
    this.emit('asset:deleted', { assetId });
  }

  /**
   * Asset'i döndürür
   */
  getAsset(assetId: ID): Asset | undefined {
    return this.project.assets?.find((a: { id: any; }) => a.id === assetId);
  }

  /**
   * Asset yükler (upload simülasyonu)
   */
  uploadAsset(file: File, metadata?: Partial<Asset>): Promise<Asset> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const asset: Asset = {
          id: `asset-${Date.now()}` as ID,
          name: metadata?.name || file.name,
          type: this.getAssetTypeFromMime(file.type) as any,
          path: reader.result as string as Path,
          url: reader.result as string,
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
    if (!this.config.enableDragDrop) return;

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
    if (!this.config.enableValidation) {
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
    if (!this.config.enableValidation) {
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
    if (!this.config.enableValidation) {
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
    if (!this.config.enableValidation) {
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
    if (!this.config.enableFactory) return;

    this.factoryRegistry.register(name, factory);
    this.emit('factory:registered', { name });
  }

  /**
   * Factory'den oluşturur
   */
  createFromFactory<T = any>(name: string, ...args: any[]): T | Promise<T> {
    if (!this.config.enableFactory) {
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
    this.pagePropertiesMount?.destroy();
    this.pagePropertiesMount = undefined;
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
      (target, scope) => this.resolvePanelContainer(target, scope),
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
    this.canvasContainer = canvasPanel.container;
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

    this.config.onPanelToolbarAction?.({ panelId: panel.id, action });

    if (panel.type === "layers") {
      switch (action as PanelToolbarBuiltinAction) {
        case "add":
          this.handlePageToolbarAdd();
          break;
        case "delete":
          this.handlePageToolbarDelete();
          break;
        case "edit":
          this.handlePageToolbarEdit();
          break;
        case "refresh":
          this.syncPageListFromToolbar();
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
    return value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-/]/g, "");
  }

  private handlePageToolbarAdd(): void {
    this.openEditorModal<{
      title: string;
      name: string;
      route: string;
    }>({
      config: PAGE_CREATE_MODAL,
      initialValues: {
        title: "",
        name: "",
        route: "/",
      },
      onSubmit: ({ values }) => {
        const title = String(values.title ?? "").trim();
        const name = String(values.name ?? "").trim() || this.slugify(title);
        const route = String(values.route ?? "/").trim() as Path;
        const id = `page-${Date.now()}`;

        const page = PageControllers.create(id, name, title, route, [
          {
            tag: "div",
            content: title,
            attributes: { class: "p-4" },
          },
        ]);

        this.addPage(page);
        this.renderPage(id);
      },
    });
  }

  private handlePageToolbarDelete(): void {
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

  private syncPageListFromToolbar(): void {
    this.pageListMount?.update(
      this.project.pages ?? [],
      this.state.currentPage,
    );
  }

  private syncPagePropertiesFromToolbar(): void {
    const current = this.state.currentPage;
    if (!current) {
      this.pagePropertiesMount?.update(undefined);
      return;
    }

    this.pagePropertiesMount?.update(this.getPageOrThrow(current));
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
  }

  private resolvePagePropertiesConfig(): EditorPagePropertiesConfig | null {
    const pageProperties = this.config.pageProperties;

    if (pageProperties === false) {
      return null;
    }

    if (pageProperties === true || pageProperties === undefined) {
      return {
        enabled: true,
        panelId: this.resolvePagePropertiesPanelId(),
      };
    }

    if (pageProperties.enabled === false) {
      return null;
    }

    return {
      enabled: true,
      panelId: pageProperties.panelId ?? this.resolvePagePropertiesPanelId(),
      container: pageProperties.container,
    };
  }

  private mountPageProperties(): void {
    const config = this.resolvePagePropertiesConfig();
    if (!config) {
      return;
    }

    let container: HTMLElement | undefined;

    if (config.container) {
      container =
        typeof config.container === "string"
          ? resolvePanelSelector(this.rootContainer, config.container)
          : config.container;
    } else {
      container = this.getPanelContainer(config.panelId ?? "properties");
    }

    if (!container) {
      console.warn(
        `[Editor] Sayfa özellikleri mount edilemedi. Panel: ${config.panelId ?? "properties"}`,
      );
      return;
    }

    const currentPage = this.state.currentPage
      ? this.getPageOrThrow(this.state.currentPage)
      : undefined;

    this.pagePropertiesMount = PagePropertiesController.mount({
      container,
      page: currentPage,
      onChange: (updates) => this.handlePagePropertyChange(updates),
    });

    const syncPageProperties = () => {
      const pageId = this.state.currentPage;
      if (!pageId) {
        this.pagePropertiesMount?.update(undefined);
        return;
      }
      this.pagePropertiesMount?.update(this.getPageOrThrow(pageId));
    };

    this.on("page:rendered", syncPageProperties);
    this.on("page:updated", syncPageProperties);
    this.on("page:created", syncPageProperties);
    this.on("page:deleted", () => {
      const pageId = this.state.currentPage;
      if (!pageId) {
        this.pagePropertiesMount?.update(undefined);
        return;
      }
      this.pagePropertiesMount?.update(this.getPageOrThrow(pageId));
    });
  }

  private resolvePageListConfig(): EditorPageListConfig | null {
    const pageList = this.config.pageList;

    if (pageList === false) {
      return null;
    }

    if (pageList === true || pageList === undefined) {
      return {
        enabled: true,
        panelId: "layers",
        autoRenderFirstPage: true,
      };
    }

    if (pageList.enabled === false) {
      return null;
    }

    return {
      enabled: true,
      panelId: pageList.panelId ?? "layers",
      container: pageList.container,
      autoRenderFirstPage: pageList.autoRenderFirstPage ?? true,
    };
  }

  private mountPageList(): void {
    const config = this.resolvePageListConfig();
    if (!config) {
      return;
    }

    let container: HTMLElement | undefined;

    if (config.container) {
      container =
        typeof config.container === "string"
          ? resolvePanelSelector(this.rootContainer, config.container)
          : config.container;
    } else {
      container = this.getPanelContainer(config.panelId ?? "layers");
    }

    if (!container) {
      console.warn(
        `[Editor] Sayfa listesi mount edilemedi. Panel: ${config.panelId ?? "layers"}`,
      );
      return;
    }

    const pages = this.project.pages ?? [];
    const layersPanel = this.panelLayout.panels.find(
      (panel) => panel.id === (config.panelId ?? "layers"),
    );

    this.pageListMount = PageListController.mount({
      container,
      pages,
      currentPageId: this.state.currentPage,
      title: layersPanel?.title ?? "Pages",
      onSelect: (pageId) => {
        this.renderPage(pageId);
      },
    });

    const syncPageList = () => {
      this.pageListMount?.update(
        this.project.pages ?? [],
        this.state.currentPage,
      );
    };

    this.on("page:rendered", ({ data }) => {
      this.pageListMount?.update(this.project.pages ?? [], data.pageId);
    });
    this.on("page:created", syncPageList);
    this.on("page:deleted", syncPageList);
    this.on("page:updated", syncPageList);

    if (config.autoRenderFirstPage && pages.length > 0 && !this.state.currentPage) {
      this.renderPage(pages[0].id);
    }
  }

  private initializePanelLayout(config: EditorConfig): EditorPanelLayout {
    if (config.panels) {
      return PanelControllers.fromConfig(config.panels);
    }

    return {
      ...DEFAULT_EDITOR_PANEL_LAYOUT,
      panels: [...DEFAULT_EDITOR_PANEL_LAYOUT.panels],
      zones: { ...DEFAULT_EDITOR_PANEL_LAYOUT.zones },
    };
  }

  private resolvePanelContainer(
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

  private withDefaults(
    config: EditorConfig,
  ): Required<
    Omit<EditorConfig, "panels" | "pageList" | "pageProperties" | "onPanelToolbarAction">
  > & Pick<EditorConfig, "panels" | "pageList" | "pageProperties" | "onPanelToolbarAction"> {
    return {
      container: config.container || 'body',
      project: config.project || ProjectControllers.create(
        ProjectControllers.createMetadata('Yeni Proje', '1.0.0'),
      ),
      enableHistory: config.enableHistory ?? true,
      enableDragDrop: config.enableDragDrop ?? true,
      autoSave: config.autoSave ?? false,
      autoSaveInterval: config.autoSaveInterval || 30000,
      apiBaseUrl: config.apiBaseUrl || '',
      enableValidation: config.enableValidation ?? true,
      enableFactory: config.enableFactory ?? true,
      panels: config.panels,
      pageList: config.pageList,
      pageProperties: config.pageProperties,
      onPanelToolbarAction: config.onPanelToolbarAction,
    };
  }

  private resolveContainer(target: HTMLElement | string | undefined): HTMLElement {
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

  private updateState(partial: Partial<EditorState>): void {
    this.state = { ...this.state, ...partial };
  }

  private commitProject(next: ProjectSchema): void {
    this.project = this.cloneProject(next);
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
    if (!this.project.theme) {
      throw new Error('Theme bulunamadı');
    }
    return this.project.theme;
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

