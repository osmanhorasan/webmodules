/**
 * @fileoverview Component yöneticisi listesi
 * @module panel/component-list
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type Editor from "../editor/editor.controllers";
import { PanelListBase } from "./panel-list.base";

export interface ComponentListMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onSelect?: (componentId: ID) => void;
  readonly onDesign?: (componentId: ID) => void;
}

export interface ComponentListMountResult {
  readonly root: HTMLElement;
  update(components?: readonly Component[], activeId?: ID): void;
  destroy(): void;
}

export namespace ComponentListController {
  export function mount(options: ComponentListMountOptions): ComponentListMountResult {
    let activeId: ID | undefined;

    const toItems = (components: readonly Component[]) =>
      components.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: c.category,
      }));

    const list = PanelListBase.mount({
      container: options.container,
      emptyLabel: "Component yok",
      searchPlaceholder: "Component ara…",
      items: toItems(options.editor.getProject().components ?? []),
      onSelect: (id) => {
        activeId = id;
        options.onSelect?.(id);
        options.onDesign?.(id);
      },
    });

    return {
      root: list.root,
      update(components?, nextActiveId?) {
        const source = components ?? options.editor.getProject().components ?? [];
        if (nextActiveId !== undefined) activeId = nextActiveId;
        list.update(toItems(source), activeId);
      },
      destroy() {
        list.destroy();
      },
    };
  }
}
