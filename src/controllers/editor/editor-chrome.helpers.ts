/**
 * @fileoverview Panel / canvas mount'larını simetrik kapatma
 */

export interface DestroyableMount {
  destroy?: () => void;
  cleanup?: () => void;
}

export function destroyMount(mount?: DestroyableMount | null): void {
  mount?.destroy?.();
  mount?.cleanup?.();
}

export interface EditorChromeMounts {
  pageListMount?: DestroyableMount | null;
  inspectorMount?: DestroyableMount | null;
  themeMount?: DestroyableMount | null;
  canvasSelectionMount?: DestroyableMount | null;
  canvasReorderMount?: DestroyableMount | null;
  canvasResizeMount?: DestroyableMount | null;
  leftRailMount?: DestroyableMount | null;
  rightRailMount?: DestroyableMount | null;
  topBarMount?: DestroyableMount | null;
  assetsMount?: DestroyableMount | null;
  layoutsMount?: DestroyableMount | null;
  layoutEditorMount?: DestroyableMount | null;
  routesMount?: DestroyableMount | null;
  navigationsMount?: DestroyableMount | null;
  componentsMount?: DestroyableMount | null;
  apiMount?: DestroyableMount | null;
  extensionsMount?: DestroyableMount | null;
  domLayersMount?: DestroyableMount | null;
  canvasEmptyMount?: DestroyableMount | null;
  apiBindBadgesMount?: DestroyableMount | null;
  keyboardMount?: DestroyableMount | null;
  codeEditorMount?: DestroyableMount | null;
  canvasViewportMount?: DestroyableMount | null;
  blocksMount?: DestroyableMount | null;
  toolbarMounts?: readonly DestroyableMount[];
}

/** Unmount sonrası Editor alanlarını tek noktadan sıfırlar */
export function clearedChromeMountFields(): {
  pageListMount: undefined;
  inspectorMount: undefined;
  themeMount: undefined;
  canvasSelectionMount: undefined;
  canvasReorderMount: undefined;
  canvasResizeMount: undefined;
  leftRailMount: undefined;
  rightRailMount: undefined;
  topBarMount: undefined;
  assetsMount: undefined;
  layoutsMount: undefined;
  layoutEditorMount: undefined;
  routesMount: undefined;
  navigationsMount: undefined;
  componentsMount: undefined;
  apiMount: undefined;
  extensionsMount: undefined;
  domLayersMount: undefined;
  canvasEmptyMount: undefined;
  apiBindBadgesMount: undefined;
  keyboardMount: undefined;
  codeEditorMount: undefined;
  canvasViewportMount: undefined;
  blocksMount: undefined;
  toolbarMounts: [];
} {
  return {
    pageListMount: undefined,
    inspectorMount: undefined,
    themeMount: undefined,
    canvasSelectionMount: undefined,
    canvasReorderMount: undefined,
    canvasResizeMount: undefined,
    leftRailMount: undefined,
    rightRailMount: undefined,
    topBarMount: undefined,
    assetsMount: undefined,
    layoutsMount: undefined,
    layoutEditorMount: undefined,
    routesMount: undefined,
    navigationsMount: undefined,
    componentsMount: undefined,
    apiMount: undefined,
    extensionsMount: undefined,
    domLayersMount: undefined,
    canvasEmptyMount: undefined,
    apiBindBadgesMount: undefined,
    keyboardMount: undefined,
    codeEditorMount: undefined,
    canvasViewportMount: undefined,
    blocksMount: undefined,
    toolbarMounts: [],
  };
}

export function unmountEditorChrome(mounts: EditorChromeMounts): void {
  destroyMount(mounts.pageListMount);
  destroyMount(mounts.inspectorMount);
  destroyMount(mounts.themeMount);
  destroyMount(mounts.canvasSelectionMount);
  destroyMount(mounts.canvasReorderMount);
  destroyMount(mounts.canvasResizeMount);
  destroyMount(mounts.leftRailMount);
  destroyMount(mounts.rightRailMount);
  destroyMount(mounts.topBarMount);
  destroyMount(mounts.assetsMount);
  destroyMount(mounts.layoutsMount);
  destroyMount(mounts.layoutEditorMount);
  destroyMount(mounts.routesMount);
  destroyMount(mounts.navigationsMount);
  destroyMount(mounts.componentsMount);
  destroyMount(mounts.apiMount);
  destroyMount(mounts.extensionsMount);
  destroyMount(mounts.domLayersMount);
  destroyMount(mounts.canvasEmptyMount);
  destroyMount(mounts.apiBindBadgesMount);
  destroyMount(mounts.keyboardMount);
  destroyMount(mounts.codeEditorMount);
  destroyMount(mounts.canvasViewportMount);
  destroyMount(mounts.blocksMount);
  for (const mount of mounts.toolbarMounts ?? []) {
    destroyMount(mount);
  }
}
