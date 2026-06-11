/**
 * @fileoverview Inspector bağlam formları (asset, route, layout, nav, api)
 * @module panel/inspector-context
 */
import type { ID } from "../../modules/common/index";
import type { InspectorContext } from "../../modules/editor/editor.types";
import type Editor from "../editor/editor.controllers";
import {
  PropertyFormController,
  type PropertyField,
  type PropertyFormMountResult,
} from "../ui/property-form/property-form.controllers";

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
      fields = [
        { path: "name", label: "Ad", type: "string", section: "Layout" },
        { path: "description", label: "Açıklama", type: "textarea", section: "Layout" },
      ];
      values = { name: layout.name, description: layout.description ?? "" };
      onChange = (path, value) => {
        editor.updateLayout(context.id!, { [path]: value } as Partial<typeof layout>);
      };
    } else {
      return null;
    }

    form = PropertyFormController.mount({
      container,
      fields,
      values,
      onChange: onChange!,
    });

    return {
      root: form.root,
      refresh() {
        form?.destroy();
        const remount = InspectorContextController.mount(container, editor, context);
        if (remount) {
          form = { root: remount.root, update: () => undefined, destroy: remount.destroy };
        }
      },
      destroy() {
        form?.destroy();
      },
    };
  }
}
