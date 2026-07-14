/**
 * @fileoverview Plugin ExtensionContext + runtime registry
 * @module extension/context
 */
import type { Theme } from "../../modules/theme/index";
import type {
  ExtensionBlockFactoryContribution,
  ExtensionContext,
  ExtensionManifest,
  ExtensionPackage,
  ExtensionPanelContribution,
  ExtensionToolbarContribution,
} from "../../modules/extension/index";

export interface ExtensionRuntimeHost {
  getTheme(): Theme | null;
  on(event: string, handler: (payload: unknown) => void): () => void;
  notify?(message: string, level?: "info" | "warn" | "error"): void;
}

export interface ActiveExtensionRuntime {
  readonly manifest: ExtensionManifest;
  readonly panels: ExtensionPanelContribution[];
  readonly toolbarActions: ExtensionToolbarContribution[];
  readonly blockFactories: ExtensionBlockFactoryContribution[];
  readonly disposers: Array<() => void>;
  deactivate?: () => void | Promise<void>;
}

const activeRuntimes = new Map<string, ActiveExtensionRuntime>();

export function getActiveExtensionRuntimes(): readonly ActiveExtensionRuntime[] {
  return [...activeRuntimes.values()];
}

export function getExtensionRuntime(
  id: string,
): ActiveExtensionRuntime | undefined {
  return activeRuntimes.get(id);
}

/** Sandbox / harici activate yolları için runtime kaydı */
export function setActiveExtensionRuntime(
  id: string,
  runtime: ActiveExtensionRuntime,
): void {
  activeRuntimes.set(id, runtime);
}

export function createExtensionContext(
  manifest: ExtensionManifest,
  host: ExtensionRuntimeHost,
  bucket: ActiveExtensionRuntime,
): ExtensionContext {
  return {
    manifest,
    registerPanel(def) {
      bucket.panels.push(def);
    },
    registerToolbarAction(def) {
      bucket.toolbarActions.push(def);
    },
    registerBlockFactory(def) {
      bucket.blockFactories.push(def);
    },
    on(event, handler) {
      const off = host.on(event, handler);
      bucket.disposers.push(off);
      return off;
    },
    getTheme() {
      return host.getTheme();
    },
    notify(message, level = "info") {
      host.notify?.(message, level);
      if (!host.notify) {
        const fn =
          level === "error"
            ? console.error
            : level === "warn"
              ? console.warn
              : console.info;
        fn(`[extension:${manifest.id}] ${message}`);
      }
    },
  };
}

export async function activateExtensionPackage(
  pkg: ExtensionPackage,
  host: ExtensionRuntimeHost,
): Promise<ActiveExtensionRuntime | null> {
  if (!pkg.activate && !pkg.deactivate) return null;

  await deactivateExtensionRuntime(pkg.manifest.id);

  const bucket: ActiveExtensionRuntime = {
    manifest: pkg.manifest,
    panels: [],
    toolbarActions: [],
    blockFactories: [],
    disposers: [],
    deactivate: pkg.deactivate,
  };

  if (pkg.activate) {
    const ctx = createExtensionContext(pkg.manifest, host, bucket);
    const result = await pkg.activate(ctx);
    if (typeof result === "function") {
      bucket.disposers.push(result);
    }
  }

  activeRuntimes.set(pkg.manifest.id, bucket);
  return bucket;
}

export async function deactivateExtensionRuntime(
  extensionId: string,
): Promise<void> {
  const runtime = activeRuntimes.get(extensionId);
  if (!runtime) return;
  for (const d of runtime.disposers.splice(0)) {
    try {
      d();
    } catch {
      /* ignore */
    }
  }
  try {
    await runtime.deactivate?.();
  } catch {
    /* ignore */
  }
  activeRuntimes.delete(extensionId);
}

export async function deactivateAllExtensionRuntimes(): Promise<void> {
  const ids = [...activeRuntimes.keys()];
  for (const id of ids) {
    await deactivateExtensionRuntime(id);
  }
}
