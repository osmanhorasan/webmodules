/**
 * @fileoverview Layout listesi paneli
 * @module panel/layout-list
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type Editor from "../editor/editor.controllers";
import { PanelListBase } from "./panel-list.base";

export interface LayoutListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (layoutId: ID) => void;
  readonly onEdit?: (layoutId: ID) => void;
}

export interface LayoutListMountResult {
  readonly root: HTMLElement;
  update(layouts?: readonly Layout[], activeId?: ID): void;
  destroy(): void;
}

export namespace LayoutListController {
  export function mount(options: LayoutListMountOptions): LayoutListMountResult {
    let activeId: ID | undefined;

    const toItems = (layouts: readonly Layout[]) =>
      layouts.map((l) => ({
        id: l.id,
        title: l.name,
        subtitle: l.description ?? `${Object.keys(l.slots).length} slot`,
      }));

    const list = PanelListBase.mount({
      container: options.container,
      emptyLabel: "Layout yok — toolbar'dan ekleyin",
      searchPlaceholder: "Layout ara…",
      items: toItems(options.editor.getProject().layouts ?? []),
      onSelect: (id) => {
        activeId = id;
        options.onSelect?.(id);
        options.editor.setInspectorContext({ type: "layout", id });
      },
    });

    return {
      root: list.root,
      update(layouts?, nextActiveId?) {
        const source = layouts ?? options.editor.getProject().layouts ?? [];
        if (nextActiveId !== undefined) activeId = nextActiveId;
        list.update(toItems(source), activeId);
      },
      destroy() {
        list.destroy();
      },
    };
  }
}
