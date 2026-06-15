/**
 * @fileoverview Inspector bağlam formları (asset, route, layout, nav, api)
 * @module panel/inspector-context
 */
import type { ID } from "../../modules/common/index";
import type { InspectorContext } from "../../modules/editor/editor.types";
import type Editor from "../editor/editor.controllers";
import {
  COMPONENT_CATEGORY_MODAL_OPTIONS,
  buildComponentGroupPropertyField,
  collectComponentGroups,
  resolveComponentGroupChoice,
} from "../../modules/component/index";
import {
  buildLayoutGroupPropertyField,
  collectLayoutGroups,
  resolveLayoutGroupChoice,
} from "../../modules/layout/index";
import {
  PropertyFormController,
  type PropertyField,
  type PropertyFormMountResult,
} from "../ui/property-form/property-form.controllers";
import { ComponentInsertPaletteController } from "./component-insert-palette.controllers";
import type { ComponentInsertPaletteMountResult } from "./component-insert-palette.controllers";

const ASSET_FIELDS: readonly PropertyField[] = [
  { path: "name", label: "Ad", type: "string", section: "Medya" },
  { path: "type", label: "Tür", type: "string", section: "Medya", readOnly: true },
  { path: "mimeType", label: "MIME", type: "string", section: "Medya", readOnly: true },
  { path: "url", label: "URL", type: "textarea", section: "Medya" },
];

const ROUTE_FIELDS: readonly PropertyField[] = [
  { path: "name", label: "Ad", type: "string", section: "Route" },
  { path: "path", label: "Path", type: "path", section: "Route" },
  { path: "page", label: "Sayfa ID", type: "string", section: "Route" },
  { path: "layout", label: "Layout ID", type: "string", section: "Route" },
  { path: "redirect", label: "Redirect", type: "path", section: "Route" },
];

const LAYOUT_SLOT_FIELDS: readonly PropertyField[] = [
  { path: "slotKey", label: "Slot", type: "string", section: "Layout", readOnly: true },
  { path: "description", label: "Açıklama", type: "string", section: "Layout" },
  { path: "required", label: "Zorunlu", type: "boolean", section: "Layout" },
];

const NAV_ITEM_FIELDS: readonly PropertyField[] = [
  { path: "label", label: "Etiket", type: "string", section: "Menü" },
  { path: "route", label: "Route", type: "path", section: "Menü" },
  { path: "url", label: "URL", type: "string", section: "Menü" },
  { path: "visible", label: "Görünür", type: "boolean", section: "Menü" },
];

const API_ENDPOINT_FIELDS: readonly PropertyField[] = [
  { path: "name", label: "Ad", type: "string", section: "API" },
  { path: "method", label: "Method", type: "string", section: "API" },
  { path: "path", label: "Path", type: "string", section: "API" },
];

const COMPONENT_BASE_FIELDS: readonly PropertyField[] = [
  { path: "name", label: "Ad", type: "string", section: "Component" },
  {
    path: "category",
    label: "Kategori",
    type: "select",
    section: "Component",
    options: COMPONENT_CATEGORY_MODAL_OPTIONS,
  },
];

function buildComponentInspectorFields(editor: Editor): readonly PropertyField[] {
  const existingGroups = collectComponentGroups(editor.getProject().components);
  return [...COMPONENT_BASE_FIELDS, buildComponentGroupPropertyField(existingGroups)];
}

const LAYOUT_BASE_FIELDS: readonly PropertyField[] = [
  { path: "name", label: "Ad", type: "string", section: "Layout" },
  { path: "description", label: "Açıklama", type: "textarea", section: "Layout" },
  {
    path: "category",
    label: "Kategori",
    type: "select",
    section: "Layout",
    options: COMPONENT_CATEGORY_MODAL_OPTIONS,
  },
];

function buildLayoutInspectorFields(editor: Editor): readonly PropertyField[] {
  const existingGroups = collectLayoutGroups(editor.getProject().layouts);
  return [...LAYOUT_BASE_FIELDS, buildLayoutGroupPropertyField(existingGroups)];
}

export interface InspectorContextMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  destroy(): void;
}

function findNavItem(
  editor: Editor,
  navId: ID,
  itemId: ID,
): Record<string, unknown> | undefined {
  const nav = editor.getProject().navigations?.find((n) => n.id === navId);
  if (!nav) return undefined;

  const walk = (items: readonly { id: ID; children?: readonly { id: ID }[] }[]): unknown => {
    for (const item of items) {
      if (item.id === itemId) return item;
      if ("children" in item && item.children) {
        const found = walk(item.children as typeof items);
        if (found) return found;
      }
    }
    return undefined;
  };

  return walk(nav.items) as Record<string, unknown> | undefined;
}

export namespace InspectorContextController {
  export function mount(
    container: HTMLElement,
    editor: Editor,
    context: InspectorContext,
  ): InspectorContextMountResult | null {
    let form: PropertyFormMountResult | undefined;
    let fields: readonly PropertyField[] = [];
    let values: Record<string, unknown> = {};
    let onChange: ((path: string, value: unknown) => void) | undefined;

    if (context.type === "asset" && context.id) {
      const asset = editor.getAsset(context.id);
      if (!asset) return null;
      fields = ASSET_FIELDS;
      values = { ...asset };
      onChange = (path, value) => {
        editor.updateAsset(context.id!, { [path]: value } as Partial<typeof asset>);
      };
    } else if (context.type === "route" && context.id) {
      const route = editor.getProject().routes?.find((r) => r.id === context.id);
      if (!route) return null;
      fields = ROUTE_FIELDS;
      values = { ...route };
      onChange = (path, value) => {
        editor.updateRoute(context.id!, { [path]: value } as Partial<typeof route>);
      };
    } else if (context.type === "layoutSlot" && context.id && context.slotKey) {
      const layout = editor.getProject().layouts?.find((l) => l.id === context.id);
      const slot = layout?.slots[context.slotKey];
      if (!slot) return null;
      fields = LAYOUT_SLOT_FIELDS;
      values = { slotKey: context.slotKey, ...slot };
      onChange = (path, value) => {
        if (path === "slotKey") return;
        editor.updateLayout(context.id!, {
          slots: {
            ...layout!.slots,
            [context.slotKey!]: { ...slot, [path]: value },
          },
        });
      };
    } else if (context.type === "navItem" && context.id && context.parentId) {
      const item = findNavItem(editor, context.parentId, context.id);
      if (!item) return null;
      fields = NAV_ITEM_FIELDS;
      values = { ...item };
      onChange = (path, value) => {
        const nav = editor.getProject().navigations?.find((n) => n.id === context.parentId);
        if (!nav) return;
        const updateItems = (items: typeof nav.items): typeof nav.items =>
          items.map((it) => {
            if (it.id === context.id) return { ...it, [path]: value };
            if (it.children) return { ...it, children: updateItems(it.children) };
            return it;
          });
        editor.updateNavigation(context.parentId!, { items: updateItems(nav.items) });
      };
    } else if (context.type === "apiEndpoint" && context.id) {
      const endpoint = editor.getProject().api?.endpoints?.find((e) => e.id === context.id);
      if (!endpoint) return null;
      fields = API_ENDPOINT_FIELDS;
      values = { ...endpoint };
      onChange = (_path, _value) => {
        /* API endpoint güncelleme importProject ile yapılır — basit tutuldu */
      };
    } else if (context.type === "layout" && context.id) {
      const layout = editor.getProject().layouts?.find((l) => l.id === context.id);
      if (!layout) return null;
      const existingGroups = collectLayoutGroups(editor.getProject().layouts);
      fields = buildLayoutInspectorFields(editor);
      values = {
        name: layout.name,
        description: layout.description ?? "",
        category: layout.category ?? "layout",
        group: layout.group ?? "",
      };
      onChange = (path, value) => {
        if (path === "group") {
          editor.updateLayout(context.id!, {
            group: resolveLayoutGroupChoice(value, existingGroups),
          });
          return;
        }
        if (path === "category") {
          editor.updateLayout(context.id!, { category: value as typeof layout.category });
          return;
        }
        editor.updateLayout(context.id!, { [path]: value } as Partial<typeof layout>);
      };
    } else if (context.type === "component" && context.id) {
      const component = editor.getProject().components?.find((c) => c.id === context.id);
      if (!component) return null;
      const existingGroups = collectComponentGroups(editor.getProject().components);
      fields = buildComponentInspectorFields(editor);
      values = {
        name: component.name,
        category: component.category,
        group: component.group ?? "",
      };
      onChange = (path, value) => {
        if (path === "group") {
          editor.updateComponent(context.id!, {
            group: resolveComponentGroupChoice(value, existingGroups),
          });
          return;
        }
        if (path === "category") {
          editor.updateComponent(context.id!, { category: value as typeof component.category });
          return;
        }
        editor.updateComponent(context.id!, { [path]: value } as Partial<typeof component>);
      };
    } else {
      return null;
    }

    const isEditInsertPalette =
      (context.type === "component" &&
        context.id &&
        editor.getState().componentEditMode === context.id) ||
      (context.type === "layout" &&
        context.id &&
        editor.getState().layoutEditMode === context.id);

    let paletteMount: ComponentInsertPaletteMountResult | undefined;
    let mountRoot: HTMLElement;

    if (isEditInsertPalette) {
      const doc = container.ownerDocument;
      mountRoot = doc.createElement("div");
      mountRoot.className = "wm-inspector-context-root";
      container.appendChild(mountRoot);

      const formSlot = doc.createElement("div");
      mountRoot.appendChild(formSlot);

      form = PropertyFormController.mount({
        container: formSlot,
        fields,
        values,
        onChange: onChange!,
      });

      const paletteSlot = doc.createElement("div");
      mountRoot.appendChild(paletteSlot);

      paletteMount = ComponentInsertPaletteController.mount({
        container: paletteSlot,
        library: editor.getBlocks(),
        onInsert: (blockId) => editor.insertBlock(blockId),
        onOpenBlocksPanel: () => editor.focusBlocksPanel(),
      });
    } else {
      form = PropertyFormController.mount({
        container,
        fields,
        values,
        onChange: onChange!,
      });
      mountRoot = form.root;
    }

    return {
      root: mountRoot,
      refresh() {
        paletteMount?.destroy();
        form?.destroy();
        if (mountRoot.isConnected) {
          mountRoot.remove();
        }
        const remount = InspectorContextController.mount(container, editor, context);
        if (remount) {
          form = { root: remount.root, update: () => undefined, destroy: remount.destroy };
        }
      },
      destroy() {
        paletteMount?.destroy();
        form?.destroy();
        if (mountRoot.isConnected) {
          mountRoot.remove();
        }
      },
    };
  }
}
