/**
 * @fileoverview Seçili element özellikleri paneli
 * @module panel/element-properties
 */
import type Editor from "../editor/editor.controllers";
import { ElementSchemaController } from "../html/element-schema.controllers";
import { getElementId } from "../editor/element-tree";
import {
  getAssetTypesForAttributePath,
  resolveAssetUrl,
} from "../asset/media-asset.helpers";
import {
  CONTENT_API_ENDPOINT_ATTR,
  CONTENT_API_FIELD_ATTR,
} from "../api/content-api-runtime.controllers";
import { isContentApiContainerAttrs, parseSchemaFieldPaths, CONTENT_API_SCHEMA_ATTR } from "../api/page-api-container.helpers";
import { sanitizeFieldPathsForItemBinding } from "../api/api-schema.helpers";
import { resolveProjectApiBaseUrl } from "../api/resolve-project-api.helpers";
import type { ElementPropertyField } from "../../modules/html/element-schema.types";
import {
  BIND_FIELD_ATTR,
  BIND_MODE_ATTR,
  BIND_TARGET_ATTR,
  COMPONENT_API_ENDPOINT_ATTR,
  type ComponentBindingContext,
} from "../component/component-bind.helpers";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import {
  PropertyFormController,
  type PropertyFormMountResult,
} from "../ui/property-form/property-form.controllers";
import { ElementStylePanelController } from "./element-style-panel.controllers";
import { ToastController } from "../ui/toast.controllers";

export const ELEMENT_PROPERTIES_ROOT_CLASS = "wm-element-properties-root" as const;
export const ELEMENT_PROPERTIES_HEADER_CLASS = "wm-element-properties-header" as const;
export const ELEMENT_PROPERTIES_ACTIONS_CLASS = "wm-element-properties-actions" as const;
export const ELEMENT_PROPERTIES_STYLES_ID = "wm-element-properties-styles" as const;

const COMPONENT_ENDPOINT_PATH = "__component.dataSource.endpointId" as const;

interface SchemaFetchCoordinator {
  schedule(
    key: string,
    loader: () => Promise<readonly string[]>,
    onDone: (paths: readonly string[], error?: string) => void,
  ): void;
}

function createSchemaFetchCoordinator(): SchemaFetchCoordinator {
  let inflightKey: string | null = null;

  return {
    schedule(key, loader, onDone) {
      if (inflightKey === key) return;
      inflightKey = key;
      void loader()
        .then((paths) => {
          inflightKey = null;
          onDone(paths);
        })
        .catch((error) => {
          inflightKey = null;
          onDone(
            [],
            error instanceof Error ? error.message : "Şema yüklenemedi",
          );
        });
    },
  };
}

export interface ElementPropertiesMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
}

export interface ElementPropertiesMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  destroy(): void;
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function formatTitle(tag: string): { title: string } {
  return {
    title: tag.toUpperCase(),
  };
}

const ICON_TRASH = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.25 4.5h9.5M6.25 4.5V3.25a1 1 0 0 1 1-1h1.5a1 1 0 0 1 1 1V4.5M5.5 4.5l.35 8.05a1 1 0 0 0 1 .95h2.3a1 1 0 0 0 1-.95L10.5 4.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.75 7.25v3.5M9.25 7.25v3.5" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_COPY = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.25" y="5.25" width="7.5" height="7.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M5.25 10.75H4.25a1 1 0 0 1-1-1V3.25a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v1" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg>`;
const ICON_COMPONENT = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.25 13.25 5.25v5.5L8 13.75 2.75 10.75v-5.5L8 2.25z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><path d="M8 8 13.25 5.25M8 8 2.75 5.25M8 8v5.75" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_LAYOUT = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.25" y="3.25" width="11.5" height="9.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M2.25 7.25h11.5M6.25 7.25v5.5M9.75 7.25v5.5" fill="none" stroke="currentColor" stroke-width="1.15"/></svg>`;
const ICON_REFRESH = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.25 8a5.25 5.25 0 0 1-9.2 3.45M2.75 8A5.25 5.25 0 0 1 11.95 4.55" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/><path d="M11.95 2.75V4.55h-1.8M4.05 13.25v-1.8h1.8" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function createActionIconButton(
  doc: Document,
  title: string,
  icon: string,
  onClick: () => void,
  variant?: "danger",
): HTMLButtonElement {
  const button = doc.createElement("button");
  button.type = "button";
  button.className =
    variant === "danger" ? "wm-ep-icon-btn wm-ep-icon-btn-danger" : "wm-ep-icon-btn";
  button.title = title;
  button.setAttribute("aria-label", title);
  button.innerHTML = icon;
  button.addEventListener("click", onClick);
  return button;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  }
}

function buildContentApiFields(
  editor: Editor,
  options?: { containerOnly?: boolean },
): ElementPropertyField[] {
  const project = editor.getProject();
  if (!resolveProjectApiBaseUrl(project)) return [];

  const endpoints = project.api?.endpoints ?? [];
  const fields: ElementPropertyField[] = [
    {
      path: `attributes.${CONTENT_API_ENDPOINT_ATTR}`,
      label: options?.containerOnly ? "Veri kaynağı API" : "İçerik API",
      type: "select",
      section: "Veri",
      options: [
        { label: "(Yok)", value: "" },
        ...endpoints.map((endpoint) => ({
          label: endpoint.name,
          value: String(endpoint.id),
        })),
      ],
    },
  ];

  if (!options?.containerOnly) {
    fields.push({
      path: `attributes.${CONTENT_API_FIELD_ATTR}`,
      label: "Alan yolu",
      type: "string",
      section: "Veri",
      placeholder: "ör. title — tek alan için",
    });
  }

  return fields;
}

function buildComponentRootFields(
  editor: Editor,
  context: ComponentBindingContext,
): ElementPropertyField[] {
  if (!resolveProjectApiBaseUrl(editor.getProject())) return [];

  const endpoints = editor.getProject().api?.endpoints ?? [];
  return [
    {
      path: COMPONENT_ENDPOINT_PATH,
      label: "Component API",
      type: "select",
      section: "Veri",
      options: [
        { label: "(Yok)", value: "" },
        ...endpoints.map((endpoint) => ({
          label: endpoint.name,
          value: String(endpoint.id),
        })),
      ],
    },
  ];
}

function formatApiFieldLabel(path: string): string {
  const lower = path.toLowerCase();
  const prefix =
    /image|photo|thumbnail|avatar|picture|icon|logo|banner|cover|src|url/.test(lower)
      ? "🖼 "
      : /price|count|amount|quantity|rating|score|total|number|\bid\b|\bnum\b/.test(lower)
        ? "# "
        : "Aa ";
  return `${prefix}${path}`;
}

function buildApiFieldBindFields(
  fieldPaths: readonly string[],
  tag: string,
  currentMode: string,
): ElementPropertyField[] {
  const fields: ElementPropertyField[] = [
    {
      path: `attributes.${BIND_MODE_ATTR}`,
      label: "Veri kaynağı",
      type: "select",
      section: "Veri",
      options: [
        { label: "Statik içerik", value: "static" },
        { label: "API alanı", value: "api" },
      ],
    },
  ];

  if (currentMode === "api") {
    const itemPaths = sanitizeFieldPathsForItemBinding(fieldPaths);
    const fieldOptions =
      itemPaths.length > 0
        ? itemPaths.map((path) => ({ label: formatApiFieldLabel(path), value: path }))
        : [{ label: "(Önce veri yapısını yükleyin)", value: "" }];

    fields.push({
      path: `attributes.${BIND_FIELD_ATTR}`,
      label: "API alanı",
      type: "select",
      section: "Veri",
      options: fieldOptions,
    });

    fields.push({
      path: `attributes.${BIND_TARGET_ATTR}`,
      label: "Hedef",
      type: "select",
      section: "Veri",
      options: [
        { label: "Metin (content)", value: "content" },
        { label: "src", value: "src" },
        { label: "href", value: "href" },
      ],
    });
  }

  return fields;
}

function buildComponentChildBindFields(
  context: ComponentBindingContext,
  tag: string,
  currentMode: string,
): ElementPropertyField[] {
  return buildApiFieldBindFields(context.fieldPaths, tag, currentMode);
}

export namespace ElementPropertiesController {
  export function mount(
    options: ElementPropertiesMountOptions,
  ): ElementPropertiesMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const target = resolveMountTarget(options.container);
    const root = doc.createElement("div");
    root.className = ELEMENT_PROPERTIES_ROOT_CLASS;
    target.appendChild(root);

    const header = doc.createElement("div");
    header.className = ELEMENT_PROPERTIES_HEADER_CLASS;

    const headerTop = doc.createElement("div");
    headerTop.className = "wm-element-properties-header-top";

    const tagRow = doc.createElement("div");
    tagRow.className = "wm-element-properties-tag-row";

    const tagBadge = doc.createElement("span");
    tagBadge.className = "wm-element-properties-tag-badge";
    const contextBadge = doc.createElement("span");
    contextBadge.className = "wm-element-properties-context-badge";
    contextBadge.hidden = true;
    const schemaBadge = doc.createElement("span");
    schemaBadge.className = "wm-element-properties-schema-badge";
    schemaBadge.hidden = true;
    tagRow.append(tagBadge, contextBadge, schemaBadge);

    const actions = doc.createElement("div");
    actions.className = ELEMENT_PROPERTIES_ACTIONS_CLASS;

    const saveAsComponentBtn = createActionIconButton(
      doc,
      "Component yap",
      ICON_COMPONENT,
      () => {
        options.editor.promptSaveSelectionAsComponent();
      },
    );

    const saveAsLayoutBtn = createActionIconButton(doc, "Layout yap", ICON_LAYOUT, () => {
      options.editor.promptSaveSelectionAsLayout();
    });

    const loadSchemaBtn = createActionIconButton(
      doc,
      "Veri yapısını yeniden yükle",
      ICON_REFRESH,
      () => {
        triggerSchemaReload();
      },
    );
    loadSchemaBtn.hidden = true;

    const deleteBtn = createActionIconButton(
      doc,
      "Sil",
      ICON_TRASH,
      () => {
        options.editor.deleteElement();
      },
      "danger",
    );

    actions.append(saveAsComponentBtn, saveAsLayoutBtn, loadSchemaBtn, deleteBtn);
    headerTop.append(tagRow, actions);

    const idRow = doc.createElement("div");
    idRow.className = "wm-element-properties-id-row";

    const idEl = doc.createElement("code");
    idEl.className = "wm-element-properties-id";

    const copyIdBtn = createActionIconButton(doc, "ID kopyala", ICON_COPY, () => {
      const id = copyIdBtn.dataset.elementId;
      if (!id) return;
      void copyTextToClipboard(id).then((copied) => {
        if (!copied) return;
        copyIdBtn.classList.add("is-success");
        copyIdBtn.title = "Kopyalandı";
        window.setTimeout(() => {
          copyIdBtn.classList.remove("is-success");
          copyIdBtn.title = "ID kopyala";
        }, 1600);
      });
    });
    copyIdBtn.classList.add("wm-ep-icon-btn-compact");

    idRow.append(idEl, copyIdBtn);
    header.append(headerTop, idRow);

    const tabBar = doc.createElement("div");
    tabBar.className = "wm-element-properties-tabs";
    tabBar.setAttribute("role", "tablist");

    const propsTabBtn = doc.createElement("button");
    propsTabBtn.type = "button";
    propsTabBtn.className = "wm-element-properties-tab is-active";
    propsTabBtn.textContent = "Özellikler";
    propsTabBtn.setAttribute("role", "tab");
    propsTabBtn.setAttribute("aria-selected", "true");

    const styleTabBtn = doc.createElement("button");
    styleTabBtn.type = "button";
    styleTabBtn.className = "wm-element-properties-tab";
    styleTabBtn.textContent = "Stiller";
    styleTabBtn.setAttribute("role", "tab");
    styleTabBtn.setAttribute("aria-selected", "false");

    tabBar.append(propsTabBtn, styleTabBtn);
    header.appendChild(tabBar);

    let activeTab: "properties" | "style" = "properties";

    const setActiveTab = (tab: "properties" | "style") => {
      activeTab = tab;
      propsTabBtn.classList.toggle("is-active", tab === "properties");
      styleTabBtn.classList.toggle("is-active", tab === "style");
      propsTabBtn.setAttribute("aria-selected", String(tab === "properties"));
      styleTabBtn.setAttribute("aria-selected", String(tab === "style"));
      propsSlot.hidden = tab !== "properties";
      styleSlot.hidden = tab !== "style";
      if (tab === "style") stylePanelMount?.refresh();
    };

    propsTabBtn.addEventListener("click", () => setActiveTab("properties"));
    styleTabBtn.addEventListener("click", () => setActiveTab("style"));

    const schemaBar = doc.createElement("div");
    schemaBar.className = "wm-element-properties-schema-bar";
    schemaBar.hidden = true;

    const schemaStatus = doc.createElement("p");
    schemaStatus.className = "wm-element-schema-status";
    const schemaPreview = doc.createElement("div");
    schemaPreview.className = "wm-element-schema-preview";
    schemaBar.append(schemaStatus, schemaPreview);

    const body = doc.createElement("div");
    body.className = "wm-element-properties-body";

    const propsSlot = doc.createElement("div");
    propsSlot.className = "wm-element-properties-props-slot";

    const styleSlot = doc.createElement("div");
    styleSlot.className = "wm-element-properties-style-slot";
    styleSlot.hidden = true;

    body.append(propsSlot, styleSlot);

    const applyActiveTab = () => setActiveTab(activeTab);

    const apiHint = doc.createElement("p");
    apiHint.className = "wm-element-properties-api-hint";
    apiHint.hidden = true;

    root.append(header, schemaBar, apiHint, body);

    let formMount: PropertyFormMountResult | undefined;
    let stylePanelMount: ReturnType<typeof ElementStylePanelController.mount> | undefined;
    let activeElementId: string | undefined;
    let activeComponentId: string | undefined;
    stylePanelMount = ElementStylePanelController.mount({
      container: styleSlot,
      editor: options.editor,
    });

    const unsubscribeViewport = options.editor.on("viewport:changed", () => {
      if (activeTab === "style") stylePanelMount?.refresh();
    });
    let activePageContainerId: string | undefined;
    const schemaFetch = createSchemaFetchCoordinator();

    const triggerSchemaReload = () => {
      if (activeComponentId) {
        loadSchemaBtn.classList.add("is-spinning");
        schemaBadge.hidden = false;
        schemaBadge.textContent = "Yükleniyor…";
        void options.editor
          .fetchComponentDataSchema(activeComponentId)
          .then((paths) => {
            loadSchemaBtn.classList.remove("is-spinning");
            schemaBadge.textContent = paths.length
              ? `${paths.length} alan hazır`
              : "Alan bulunamadı";
            render();
          })
          .catch((error) => {
            loadSchemaBtn.classList.remove("is-spinning");
            const message = error instanceof Error ? error.message : "Şema yüklenemedi";
            schemaBadge.textContent = message;
            schemaBadge.classList.add("is-error");
            ToastController.error(options.container.ownerDocument, message);
          });
        return;
      }

      if (!activePageContainerId) return;
      loadSchemaBtn.classList.add("is-spinning");
      schemaBadge.hidden = false;
      schemaBadge.textContent = "Yükleniyor…";
      void options.editor
        .fetchPageApiContainerSchema(activePageContainerId)
        .then((paths) => {
          loadSchemaBtn.classList.remove("is-spinning");
          schemaBadge.textContent = paths.length
            ? `${paths.length} alan hazır`
            : "Alan bulunamadı";
          render();
        })
        .catch((error) => {
          loadSchemaBtn.classList.remove("is-spinning");
          const message = error instanceof Error ? error.message : "Şema yüklenemedi";
          schemaBadge.textContent = message;
          schemaBadge.classList.add("is-error");
          ToastController.error(options.container.ownerDocument, message);
        });
    };

    let activePreviewKey = "";

    const updateSchemaPreview = (endpointId: string | undefined, selectionKey: string) => {
      schemaPreview.replaceChildren();
      if (!endpointId?.trim()) {
        return;
      }

      activePreviewKey = selectionKey;
      schemaBar.hidden = false;
      const loading = doc.createElement("p");
      loading.className = "wm-element-schema-preview-loading";
      loading.textContent = "API önizleme yükleniyor…";
      schemaPreview.appendChild(loading);

      void options.editor
        .getEndpointPreviewSample(endpointId.trim() as import("../../modules/common/index").ID)
        .then((sample) => {
          if (activePreviewKey !== selectionKey) return;
          schemaPreview.replaceChildren();
          if (!sample?.title && !sample?.image) return;

          const wrap = doc.createElement("div");
          wrap.className = "wm-element-schema-preview-card";
          if (sample.image) {
            const img = doc.createElement("img");
            img.src = sample.image;
            img.alt = sample.title ?? "Önizleme";
            img.className = "wm-element-schema-preview-thumb";
            wrap.appendChild(img);
          }
          if (sample.title) {
            const titleEl = doc.createElement("span");
            titleEl.className = "wm-element-schema-preview-title";
            titleEl.textContent = sample.title;
            wrap.appendChild(titleEl);
          }
          schemaPreview.appendChild(wrap);
        })
        .catch(() => {
          if (activePreviewKey === selectionKey) schemaPreview.replaceChildren();
        });
    };

    const render = () => {
      const element = options.editor.getSelectedElement();
      if (!element) {
        activeElementId = undefined;
        activeComponentId = undefined;
        activePageContainerId = undefined;
        schemaBar.hidden = true;
        schemaPreview.replaceChildren();
        loadSchemaBtn.hidden = true;
        schemaBadge.hidden = true;
        contextBadge.hidden = true;
        tagBadge.textContent = "";
        idRow.hidden = true;
        idEl.textContent = "";
        copyIdBtn.dataset.elementId = "";
        copyIdBtn.hidden = true;
        formMount?.destroy();
        formMount = undefined;
        body.replaceChildren(propsSlot, styleSlot);
        stylePanelMount?.refresh();
        applyActiveTab();
        return;
      }

      const elementId = getElementId(element);
      const attrs = (element.attributes ?? {}) as Record<string, unknown>;
      const bindingContext = elementId
        ? options.editor.getComponentBindingContext(element, elementId)
        : null;
      const pageContainerContext =
        !bindingContext && elementId
          ? options.editor.getPageApiContainerContext(element, elementId)
          : null;
      activeComponentId = bindingContext?.componentId;
      activePageContainerId =
        pageContainerContext?.containerElementId ??
        (elementId && isContentApiContainerAttrs(attrs) ? elementId : undefined);

      const bindMode = String(attrs[BIND_MODE_ATTR] ?? "static");
      const isPageContainerRoot =
        !bindingContext &&
        (pageContainerContext?.isRoot || isContentApiContainerAttrs(attrs));

      let dataFields: ElementPropertyField[] = [];
      const values: Record<string, unknown> = {};

      let schemaStatusText: string | undefined;
      let showSchemaActions = false;

      if (bindingContext) {
        if (bindingContext.isRoot) {
          dataFields = buildComponentRootFields(options.editor, bindingContext);
          showSchemaActions = Boolean(bindingContext.endpointId);
          schemaStatusText = bindingContext.fieldPaths.length
            ? `${bindingContext.fieldPaths.length} alan hazır`
            : bindingContext.endpointId
              ? "Veri yapısı yükleniyor…"
              : undefined;
        } else {
          dataFields = buildComponentChildBindFields(bindingContext, String(element.tag), bindMode);
        }
      } else if (pageContainerContext && !pageContainerContext.isRoot) {
        dataFields = buildApiFieldBindFields(
          pageContainerContext.fieldPaths,
          String(element.tag),
          bindMode,
        );
      } else if (isPageContainerRoot) {
        dataFields = buildContentApiFields(options.editor, { containerOnly: true });
        const endpointId = attrs[CONTENT_API_ENDPOINT_ATTR];
        showSchemaActions = typeof endpointId === "string" && Boolean(endpointId.trim());
        const fieldPaths = pageContainerContext?.fieldPaths ?? [];
        schemaStatusText = fieldPaths.length
          ? `${fieldPaths.length} alan hazır`
          : typeof endpointId === "string" && endpointId.trim()
            ? "Veri yapısı yükleniyor…"
            : undefined;
      } else {
        dataFields = buildContentApiFields(options.editor);
      }

      loadSchemaBtn.hidden = !showSchemaActions;
      schemaBadge.hidden = !schemaStatusText;
      schemaBadge.textContent = schemaStatusText ?? "";
      if (schemaStatusText?.includes("yüklenemedi") || schemaStatusText?.includes("bulunamadı")) {
        schemaBadge.classList.add("is-error");
      } else {
        schemaBadge.classList.remove("is-error");
      }
      schemaBar.hidden = true;

      const scheduleAutoSchemaFetch = () => {
        const componentId = activeComponentId;
        if (
          bindingContext?.isRoot &&
          componentId &&
          bindingContext.endpointId &&
          !bindingContext.fieldPaths.length
        ) {
          schemaFetch.schedule(
            `component:${componentId}:${bindingContext.endpointId}`,
            () => options.editor.fetchComponentDataSchema(componentId),
            (paths, error) => {
              schemaBadge.hidden = false;
              schemaBadge.textContent = error
                ? error
                : paths.length
                  ? `${paths.length} alan hazır`
                  : "Alan bulunamadı";
              if (error) {
                schemaBadge.classList.add("is-error");
                ToastController.error(options.container.ownerDocument, error);
              }
              render();
            },
          );
          return;
        }

        const containerId = activePageContainerId;
        if (!isPageContainerRoot || !containerId) return;

        const endpointId = attrs[CONTENT_API_ENDPOINT_ATTR];
        const fieldPaths = pageContainerContext?.fieldPaths ?? parseSchemaFieldPaths(attrs);
        if (
          typeof endpointId !== "string" ||
          !endpointId.trim() ||
          fieldPaths.length > 0
        ) {
          return;
        }

        schemaFetch.schedule(
          `page:${containerId}:${endpointId.trim()}`,
          () => options.editor.fetchPageApiContainerSchema(containerId),
          (paths, error) => {
            schemaBadge.hidden = false;
            schemaBadge.textContent = error
              ? error
              : paths.length
                ? `${paths.length} alan hazır`
                : "Alan bulunamadı";
            if (error) {
              schemaBadge.classList.add("is-error");
              ToastController.error(options.container.ownerDocument, error);
            }
            render();
          },
        );
      };

      scheduleAutoSchemaFetch();

      if (
        bindingContext?.isRoot &&
        bindingContext.endpointId &&
        bindingContext.fieldPaths.length
      ) {
        updateSchemaPreview(
          String(bindingContext.endpointId),
          `component:${bindingContext.componentId}`,
        );
      } else if (isPageContainerRoot) {
        const previewEndpoint = attrs[CONTENT_API_ENDPOINT_ATTR];
        const previewPaths =
          pageContainerContext?.fieldPaths ?? parseSchemaFieldPaths(attrs);
        if (
          typeof previewEndpoint === "string" &&
          previewEndpoint.trim() &&
          previewPaths.length
        ) {
          updateSchemaPreview(previewEndpoint.trim(), `page:${elementId ?? ""}`);
        }
      }

      const schemaFields = ElementSchemaController.buildFieldsForElement(element);
      const fields = [...dataFields, ...schemaFields];
      Object.assign(values, ElementSchemaController.getValuesForElement(element, fields));
      if (bindingContext?.isRoot) {
        values[COMPONENT_ENDPOINT_PATH] = bindingContext.endpointId
          ? String(bindingContext.endpointId)
          : "";
      }

      const hasContentApi = Boolean(resolveProjectApiBaseUrl(options.editor.getProject()));
      apiHint.hidden = hasContentApi || Boolean(bindingContext) || Boolean(pageContainerContext);
      apiHint.textContent = bindingContext
        ? "Component kökünde API seçin, ardından alt alanlara API prop atayın."
        : pageContainerContext
          ? "Kökte API seçildi — alt öğelere API alanı atayın."
          : "İçerik API bağlamak için proje ayarlarında baseUrl ve endpoint tanımlayın (API paneli).";

      const { title } = formatTitle(String(element.tag));

      tagBadge.textContent = title;
      idRow.hidden = false;
      idEl.textContent = elementId ?? "—";
      idEl.title = elementId ?? "";
      copyIdBtn.dataset.elementId = elementId ?? "";
      copyIdBtn.hidden = !elementId;

      const isLayoutPart = elementId?.startsWith("lyt-");
      const contextLabel = isLayoutPart
        ? "layout"
        : bindingContext
          ? "component"
          : pageContainerContext
            ? "API konteyner"
            : undefined;
      contextBadge.hidden = !contextLabel;
      contextBadge.textContent = contextLabel ?? "";

      const onChange = (path: string, value: unknown) => {
        if (path === COMPONENT_ENDPOINT_PATH && bindingContext) {
          const nextEndpointId = value ? (String(value) as import("../../modules/common/index").ID) : undefined;
          options.editor.updateComponentDataSource(bindingContext.componentId, nextEndpointId);
          return;
        }

        if (
          path === `attributes.${CONTENT_API_ENDPOINT_ATTR}` &&
          isPageContainerRoot &&
          elementId
        ) {
          options.editor.updatePageApiContainerEndpoint(
            elementId,
            value ? (String(value) as import("../../modules/common/index").ID) : undefined,
          );
          return;
        }

        const patch = ElementSchemaController.buildPatchFromPath(path, value);
        options.editor.updateSelectedElement(patch);

        if (path === `attributes.${BIND_MODE_ATTR}` && value !== "api") {
          options.editor.updateSelectedElement(
            ElementSchemaController.buildPatchFromPath(`attributes.${BIND_FIELD_ATTR}`, ""),
          );
        }
      };

      const onAssetPick = (path: string) => {
        const current = options.editor.getSelectedElement();
        if (!current) return;

        const tag = String(current.tag).toLowerCase();
        options.editor.openAssetPicker({
          types: getAssetTypesForAttributePath(tag, path),
          onSelect: (assetId) => {
            const asset = options.editor.getAsset(assetId);
            const url = asset ? resolveAssetUrl(asset) : undefined;
            if (!url) return;
            onChange(path, url);
          },
        });
      };

      if (!formMount || elementId !== activeElementId) {
        formMount?.destroy();
        propsSlot.replaceChildren();
        formMount = PropertyFormController.mount({
          container: propsSlot,
          fields,
          values,
          onChange,
          onAssetPick,
        });
        activeElementId = elementId;
      } else {
        formMount.update(fields, values);
      }

      stylePanelMount?.refresh();
      applyActiveTab();
    };

    render();

    return {
      root,
      refresh: render,
      destroy() {
        unsubscribeViewport();
        formMount?.destroy();
        stylePanelMount?.destroy();
        root.remove();
      },
    };
  }
}
