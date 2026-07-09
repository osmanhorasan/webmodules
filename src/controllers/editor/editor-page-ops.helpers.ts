/**
 * @fileoverview Sayfa / layout / component edit modu bayrak yardımcıları
 * @module editor/page-ops
 */
import type { ID } from "../../modules/common/index";

export interface EditModeState {
  readonly componentEditMode?: ID;
  readonly layoutEditMode?: ID;
}

/** Component edit'e girerken layout edit kapanmalı */
export function resolveEnterComponentEdit(
  state: EditModeState,
  componentId: ID,
): EditModeState {
  return {
    componentEditMode: componentId,
    layoutEditMode: undefined,
  };
}

/** Layout edit'e girerken component edit kapanmalı */
export function resolveEnterLayoutEdit(
  state: EditModeState,
  layoutId: ID,
): EditModeState {
  return {
    layoutEditMode: layoutId,
    componentEditMode: undefined,
  };
}

export function resolveExitComponentEdit(state: EditModeState): EditModeState {
  return { ...state, componentEditMode: undefined };
}

export function resolveExitLayoutEdit(state: EditModeState): EditModeState {
  return { ...state, layoutEditMode: undefined };
}

export function isInExclusiveEditMode(state: EditModeState): boolean {
  return Boolean(state.componentEditMode || state.layoutEditMode);
}
