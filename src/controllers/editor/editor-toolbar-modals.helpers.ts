/**
 * @fileoverview Panel toolbar modal açma / submit orkestrasyonu
 * @module editor/toolbar-modals
 */
import type { ID, Path } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { Component } from "../../modules/component/index";
import type { ElementCategory } from "../../modules/element/index";
import type { Layout } from "../../modules/layout/index";
import type { Navigation, NavigationItem } from "../../modules/navigation/index";
import type { Page, PageFolder } from "../../modules/page/index";
import type { Route } from "../../modules/route/index";
import type { ModalConfig, ModalOpenOptions } from "../../modules/ui/modal/index";
import {
  collectComponentGroups,
  resolveComponentFormDefaults,
  withComponentGroupField,
} from "../../modules/component/component-group.helpers";
import { collectLayoutGroups, withLayoutGroupField } from "../../modules/layout/layout-group.helpers";
import {
  API_ENDPOINT_CREATE_MODAL,
  API_ENDPOINT_EDIT_MODAL,
  ASSET_DELETE_MODAL,
  ASSET_EDIT_MODAL,
  COMPONENT_CREATE_MODAL,
  COMPONENT_HTML_IMPORT_MODAL,
  LAYOUT_CREATE_MODAL,
  LAYOUT_DELETE_MODAL,
  NAV_ITEM_MODAL,
  NAVIGATION_CREATE_MODAL,
  PAGE_CREATE_MODAL,
  PAGE_DELETE_MODAL,
  PAGE_EDIT_MODAL,
  PAGE_FOLDER_CREATE_MODAL,
  PAGE_FOLDER_DELETE_MODAL,
  PAGE_FOLDER_EDIT_MODAL,
  ROUTE_CREATE_MODAL,
  ROUTE_DELETE_MODAL,
  ROUTE_EDIT_MODAL,
} from "../ui/modal/index";
import {
  buildLayoutFromCreateForm,
  parseApiEndpointCreateForm,
  parseAssetEditForm,
  parseComponentCreateForm,
  parseNavItemCreateForm,
  parseNavigationCreateForm,
  parseRouteCreateForm,
  parseRouteEditForm,
} from "./editor-chrome-forms.helpers";
import {
  derivePageRoute,
  derivePageSlug,
  parsePageIdentityForm,
  parsePageToolbarEditForm,
  type FolderPathPrefixes,
} from "./editor-folder-path.helpers";

export type OpenEditorModal = <T extends Record<string, unknown>>(
  options: ModalOpenOptions<T>,
) => void;

export function buildPageCreateModalConfig(
  prefixes: FolderPathPrefixes,
): ModalConfig {
  const { slugPrefix, routePrefix } = prefixes;
  return {
    ...PAGE_CREATE_MODAL,
    description: routePrefix
      ? `Üst klasör: ${routePrefix} — slug ve route otomatik dolar, istersen değiştir.`
      : PAGE_CREATE_MODAL.description,
    fields: PAGE_CREATE_MODAL.fields.map((field) => {
      if (field.name === "name") {
        return {
          ...field,
          placeholder: slugPrefix ? `${slugPrefix}-sayfa-adi` : "ana-sayfa",
          description: slugPrefix
            ? `Klasör öneki: ${slugPrefix}- …`
            : field.description,
        };
      }
      if (field.name === "route") {
        return {
          ...field,
          placeholder: routePrefix ? `/${routePrefix}/sayfa-adi` : "/sayfa-adi",
          description: routePrefix
            ? `Klasör yolu: /${routePrefix}/…`
            : field.description,
        };
      }
      return field;
    }),
  };
}

export function buildPageCreateInitialValues(
  prefixes: FolderPathPrefixes,
): { title: string; name: string; route: string } {
  return {
    title: "",
    name: derivePageSlug("", prefixes.slugPrefix),
    route: derivePageRoute("", prefixes.routePrefix),
  };
}

export function openPageCreateToolbarModal(
  openModal: OpenEditorModal,
  params: {
    prefixes: FolderPathPrefixes;
    pages: readonly Page[];
    routes: readonly Route[];
    onCreated: (identity: { title: string; name: string; route: Path }) => void;
  },
): void {
  const { prefixes } = params;
  openModal<{ title: string; name: string; route: string }>({
    config: buildPageCreateModalConfig(prefixes),
    initialValues: buildPageCreateInitialValues(prefixes),
    fieldSync: {
      source: "title",
      targets: {
        name: (title) => derivePageSlug(title, prefixes.slugPrefix),
        route: (title) => derivePageRoute(title, prefixes.routePrefix),
      },
    },
    onSubmit: ({ values }) => {
      params.onCreated(
        parsePageIdentityForm(values, prefixes, params.pages, params.routes),
      );
    },
  });
}

export function buildPageFolderCreateModalConfig(routePrefix: string): ModalConfig {
  return {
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
  };
}

export function openPageFolderCreateModal(
  openModal: OpenEditorModal,
  params: {
    routePrefix: string;
    onCreated: (name: string) => void;
  },
): void {
  openModal<{ name: string }>({
    config: buildPageFolderCreateModalConfig(params.routePrefix),
    initialValues: { name: "" },
    onSubmit: ({ values }) => {
      const name = String(values.name ?? "").trim();
      if (!name) return;
      params.onCreated(name);
    },
  });
}

export function openPageEditByIdModal(
  openModal: OpenEditorModal,
  params: {
    page: Pick<Page, "id" | "title" | "name" | "route">;
    prefixes: FolderPathPrefixes;
    pages: readonly Page[];
    routes: readonly Route[];
    onSaved: (identity: { title: string; name: string; route: Path }) => void;
  },
): void {
  openModal<{ title: string; name: string; route: string }>({
    config: PAGE_EDIT_MODAL,
    initialValues: {
      title: params.page.title,
      name: params.page.name,
      route: params.page.route,
    },
    fieldSync: {
      source: "title",
      applyOnOpen: false,
      targets: {
        name: (title) => derivePageSlug(title, params.prefixes.slugPrefix),
        route: (title) => derivePageRoute(title, params.prefixes.routePrefix),
      },
    },
    onSubmit: ({ values }) => {
      params.onSaved(
        parsePageIdentityForm(
          values,
          params.prefixes,
          params.pages,
          params.routes,
          params.page.id,
        ),
      );
    },
  });
}

export function openPageToolbarEditModal(
  openModal: OpenEditorModal,
  params: {
    page: Pick<Page, "title" | "name" | "route">;
    onSaved: (identity: { title: string; name: string; route: Path }) => void;
  },
): void {
  openModal<{ title: string; name: string; route: string }>({
    config: PAGE_EDIT_MODAL,
    initialValues: {
      title: params.page.title,
      name: params.page.name,
      route: params.page.route,
    },
    onSubmit: ({ values }) => {
      params.onSaved(parsePageToolbarEditForm(values));
    },
  });
}

export function openPageDeleteToolbarModal(
  openModal: OpenEditorModal,
  params: {
    page: Pick<Page, "title" | "route">;
    onConfirm: () => void;
  },
): void {
  openModal({
    config: PAGE_DELETE_MODAL,
    initialValues: {
      title: params.page.title,
      route: params.page.route,
    },
    onSubmit: () => params.onConfirm(),
  });
}

export function openPageFolderEditModal(
  openModal: OpenEditorModal,
  params: {
    folder: Pick<PageFolder, "name">;
    onSaved: (name: string) => void;
  },
): void {
  openModal<{ name: string }>({
    config: PAGE_FOLDER_EDIT_MODAL,
    initialValues: { name: params.folder.name },
    onSubmit: ({ values }) => {
      const name = String(values.name ?? "").trim();
      if (!name) return;
      params.onSaved(name);
    },
  });
}

export function openPageFolderDeleteModal(
  openModal: OpenEditorModal,
  params: {
    folder: Pick<PageFolder, "name">;
    onConfirm: () => void;
  },
): void {
  openModal({
    config: PAGE_FOLDER_DELETE_MODAL,
    initialValues: { name: params.folder.name },
    onSubmit: () => params.onConfirm(),
  });
}

export function openAssetDeleteToolbarModal(
  openModal: OpenEditorModal,
  params: {
    asset: Pick<Asset, "name" | "type">;
    onConfirm: () => void;
  },
): void {
  openModal({
    config: ASSET_DELETE_MODAL,
    initialValues: { name: params.asset.name, type: params.asset.type },
    onSubmit: () => params.onConfirm(),
  });
}

export function openAssetEditToolbarModal(
  openModal: OpenEditorModal,
  params: {
    asset: Asset;
    onSaved: (updates: ReturnType<typeof parseAssetEditForm>) => void;
  },
): void {
  openModal({
    config: ASSET_EDIT_MODAL,
    initialValues: {
      name: params.asset.name,
      type: params.asset.type,
      alt: params.asset.metadata?.alt ?? "",
      description: params.asset.metadata?.description ?? "",
    },
    onSubmit: ({ values }) => {
      params.onSaved(parseAssetEditForm(values, params.asset));
    },
  });
}

export function openLayoutCreateToolbarModal(
  openModal: OpenEditorModal,
  params: {
    layouts: readonly Layout[] | undefined;
    createId: () => ID;
    onCreated: (layout: Layout) => void;
  },
): void {
  const existingGroups = collectLayoutGroups(params.layouts);
  openModal({
    config: withLayoutGroupField(LAYOUT_CREATE_MODAL, existingGroups),
    initialValues: {
      name: "",
      description: "",
      category: "layout",
      group: "",
      template: "blank",
    },
    onSubmit: ({ values }) => {
      params.onCreated(
        buildLayoutFromCreateForm(values, params.createId(), existingGroups),
      );
    },
  });
}

export function openLayoutDeleteToolbarModal(
  openModal: OpenEditorModal,
  params: {
    layout: Pick<Layout, "id" | "name">;
    onConfirm: (layoutId: ID) => void;
  },
): void {
  openModal({
    config: LAYOUT_DELETE_MODAL,
    initialValues: { name: params.layout.name },
    onSubmit: () => params.onConfirm(params.layout.id),
  });
}

export function openRouteCreateToolbarModal(
  openModal: OpenEditorModal,
  params: {
    createId: () => ID;
    onCreated: (route: Route) => void;
  },
): void {
  openModal({
    config: ROUTE_CREATE_MODAL,
    initialValues: {
      name: "",
      path: "/",
      pageId: "",
      layoutId: "",
      redirect: "",
      metaTitle: "",
    },
    onSubmit: ({ values }) => {
      params.onCreated(parseRouteCreateForm(values, params.createId()));
    },
  });
}

export function openRouteEditToolbarModal(
  openModal: OpenEditorModal,
  params: {
    route: Route;
    onSaved: (updates: Partial<Route>) => void;
  },
): void {
  openModal({
    config: ROUTE_EDIT_MODAL,
    initialValues: {
      name: params.route.name,
      path: params.route.path,
      pageId: params.route.page ?? "",
      layoutId: params.route.layout ?? "",
      redirect: params.route.redirect ?? "",
      metaTitle: params.route.meta?.title ?? "",
    },
    onSubmit: ({ values }) => {
      params.onSaved(parseRouteEditForm(values, params.route));
    },
  });
}

export function openRouteDeleteToolbarModal(
  openModal: OpenEditorModal,
  params: {
    route: Pick<Route, "id" | "name" | "path">;
    onConfirm: (routeId: ID) => void;
  },
): void {
  openModal({
    config: ROUTE_DELETE_MODAL,
    initialValues: { name: params.route.name, path: params.route.path },
    onSubmit: () => params.onConfirm(params.route.id),
  });
}

export function openNavigationCreateToolbarModal(
  openModal: OpenEditorModal,
  params: {
    createId: () => ID;
    onCreated: (navigation: Navigation) => void;
  },
): void {
  openModal({
    config: NAVIGATION_CREATE_MODAL,
    initialValues: { name: "Ana Menü", type: "header" },
    onSubmit: ({ values }) => {
      params.onCreated(parseNavigationCreateForm(values, params.createId()));
    },
  });
}

export function openNavItemCreateToolbarModal(
  openModal: OpenEditorModal,
  params: {
    createId: () => ID;
    resolveTarget: () => Navigation | undefined;
    onCreated: (navigation: Navigation, item: NavigationItem) => void;
  },
): void {
  openModal({
    config: NAV_ITEM_MODAL,
    initialValues: {
      label: "Yeni öğe",
      route: "/",
      url: "",
      icon: "",
      visible: true,
    },
    onSubmit: ({ values }) => {
      const target = params.resolveTarget();
      if (!target) return;
      params.onCreated(target, parseNavItemCreateForm(values, params.createId()));
    },
  });
}

export function resolveActiveComponentFormDefaults(params: {
  components: readonly Component[] | undefined;
  selectedComponentId?: ID;
  focusedSection?: string;
  fallbackCategory?: ElementCategory;
}): { category: ElementCategory; group: string } {
  return resolveComponentFormDefaults({
    components: params.components,
    selectedComponentId: params.selectedComponentId,
    focusedSection: params.focusedSection,
    fallbackCategory: params.fallbackCategory ?? "custom",
  });
}

export function openComponentCreateToolbarModal(
  openModal: OpenEditorModal,
  params: {
    components: readonly Component[] | undefined;
    defaults: { category: ElementCategory; group: string };
    createId: () => ID;
    onCreated: (component: Component) => void;
  },
): void {
  const existingGroups = collectComponentGroups(params.components);
  openModal({
    config: withComponentGroupField(COMPONENT_CREATE_MODAL, existingGroups),
    initialValues: {
      name: "Yeni Component",
      category: params.defaults.category,
      group: params.defaults.group,
    },
    onSubmit: ({ values }) => {
      params.onCreated(
        parseComponentCreateForm(values, params.createId(), existingGroups),
      );
    },
  });
}

export function openComponentHtmlImportModal(
  openModal: OpenEditorModal,
  params: {
    components: readonly Component[] | undefined;
    defaults: { category: ElementCategory; group: string };
    onSubmitValues: (values: Record<string, unknown>) => void;
  },
): void {
  const existingGroups = collectComponentGroups(params.components);
  openModal({
    config: withComponentGroupField(COMPONENT_HTML_IMPORT_MODAL, existingGroups),
    initialValues: {
      name: "İçe Aktarılan Component",
      category: params.defaults.category,
      group: params.defaults.group,
      html: "",
      css: "",
      alsoRegisterGlobalStyle: false,
      openInEditor: true,
    },
    onSubmit: ({ values }) => params.onSubmitValues(values),
  });
}

export function openApiEndpointCreateModal(
  openModal: OpenEditorModal,
  params: {
    mountTarget?: HTMLElement;
    createId: () => ID;
    onCreated: (
      parsed: ReturnType<typeof parseApiEndpointCreateForm>,
      id: ID,
    ) => void;
  },
): void {
  openModal({
    config: API_ENDPOINT_CREATE_MODAL,
    mountTarget: params.mountTarget,
    onSubmit: ({ values }) => {
      params.onCreated(parseApiEndpointCreateForm(values), params.createId());
    },
  });
}

export function openApiEndpointEditModal(
  openModal: OpenEditorModal,
  params: {
    mountTarget?: HTMLElement;
    endpoint: { id: ID; name: string; method: string; path: string };
    onSaved: (parsed: ReturnType<typeof parseApiEndpointCreateForm>) => void;
  },
): void {
  openModal({
    config: API_ENDPOINT_EDIT_MODAL,
    mountTarget: params.mountTarget,
    initialValues: {
      id: String(params.endpoint.id),
      name: params.endpoint.name,
      method: params.endpoint.method,
      path: params.endpoint.path,
    },
    onSubmit: ({ values }) => {
      params.onSaved(parseApiEndpointCreateForm(values, params.endpoint));
    },
  });
}
