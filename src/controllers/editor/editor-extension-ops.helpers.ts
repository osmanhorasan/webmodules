/**
 * @fileoverview Extension kurulum host sarmalayıcıları
 */
import type { ProjectSchema } from "../../modules/project/index";
import type { ExtensionInstallerHost } from "../extension/extension-installer.controllers";

export interface ExtensionPanelRefreshHooks {
  syncBlocks: () => void;
  refreshComponents: () => void;
  refreshLayouts: () => void;
  refreshAssets: () => void;
  refreshTheme: () => void;
  refreshExtensions: () => void;
  applyTheme?: () => void;
}

export function createExtensionInstallerHost(
  getProject: () => ProjectSchema,
  commitProject: (project: ProjectSchema) => void,
  afterContentChanged?: () => void,
): ExtensionInstallerHost {
  return { getProject, commitProject, afterContentChanged };
}

export function refreshAfterExtensionContentChange(
  hooks: ExtensionPanelRefreshHooks,
): () => void {
  return () => {
    hooks.syncBlocks();
    hooks.refreshComponents();
    hooks.refreshLayouts();
    hooks.refreshAssets();
    hooks.refreshTheme();
    hooks.refreshExtensions();
    hooks.applyTheme?.();
  };
}
