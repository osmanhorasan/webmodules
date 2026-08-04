/**
 * @fileoverview .wmkit pluginSource Worker sandbox
 * @module extension/sandbox
 */
import type { ID } from "../../modules/common/index";
import type {
  ExtensionBlockFactoryContribution,
  ExtensionPackage,
  ExtensionPanelContribution,
  ExtensionPermission,
  ExtensionToolbarContribution,
} from "../../modules/extension/index";
import type {
  ActiveExtensionRuntime,
  ExtensionRuntimeHost,
} from "./extension-context.helpers";
import {
  deactivateExtensionRuntime,
  setActiveExtensionRuntime,
} from "./extension-context.helpers";

type SandboxOutMessage =
  | { type: "ready" }
  | { type: "error"; message: string }
  | {
      type: "registerPanel";
      id: string;
      title: string;
      zone?: "left" | "right";
      html?: string;
    }
  | {
      type: "registerToolbar";
      panelId: string;
      actionId: string;
      label: string;
    }
  | {
      type: "registerBlock";
      id: string;
      label: string;
      category?: string;
    }
  | { type: "notify"; message: string; level?: "info" | "warn" | "error" }
  | { type: "subscribe"; event: string; subId: string }
  | { type: "unsubscribe"; subId: string };

const activeWorkers = new Map<string, Worker>();

function workerBootstrapSource(): string {
  return `
const permissions = new Set();
function requirePerm(p) {
  if (!permissions.has(p)) {
    throw new Error('Permission denied: ' + p);
  }
}
function createCtx(manifest) {
  return {
    manifest,
    registerPanel(def) {
      requirePerm('panels');
      self.postMessage({
        type: 'registerPanel',
        id: String(def.id),
        title: String(def.title || def.id),
        zone: def.zone,
        html: typeof def.html === 'string' ? def.html : undefined,
      });
    },
    registerToolbarAction(def) {
      requirePerm('toolbar');
      self.postMessage({
        type: 'registerToolbar',
        panelId: String(def.panelId),
        actionId: String(def.actionId),
        label: String(def.label || def.actionId),
      });
    },
    registerBlockFactory(def) {
      requirePerm('blocks');
      self.postMessage({
        type: 'registerBlock',
        id: String(def.id),
        label: String(def.label || def.id),
        category: def.category,
      });
    },
    on(event) {
      requirePerm('hooks');
      const subId = 'sub_' + Math.random().toString(36).slice(2);
      self.postMessage({ type: 'subscribe', event: String(event), subId });
      return function() { self.postMessage({ type: 'unsubscribe', subId: subId }); };
    },
    getTheme() { return null; },
    notify(message, level) {
      self.postMessage({ type: 'notify', message: String(message), level: level });
    },
  };
}
self.onmessage = async function(e) {
  var data = e.data || {};
  if (data.type === 'init-permissions') {
    (data.permissions || []).forEach(function(p) { permissions.add(p); });
    return;
  }
  if (data.type !== 'activate') return;
  try {
    var ctx = createCtx(data.manifest);
    var source = String(data.source || '');
    var runner = new Function('ctx', source + '\\n;if (typeof activate === "function") return activate(ctx);');
    await runner(ctx);
    self.postMessage({ type: 'ready' });
  } catch (err) {
    self.postMessage({ type: 'error', message: err && err.message ? err.message : String(err) });
  }
};
`;
}

function assertPermission(
  granted: ReadonlySet<string>,
  needed: ExtensionPermission,
): void {
  if (!granted.has(needed)) {
    throw new Error(`Permission denied: ${needed}`);
  }
}

function sanitizeSandboxHtml(html: string): string {
  return html
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script>/gi, "")
    .replace(/<\s*iframe[^>]*>[\s\S]*?<\s*\/\s*iframe>/gi, "")
    .replace(/<\s*object[^>]*>[\s\S]*?<\s*\/\s*object>/gi, "")
    .replace(/<\s*embed[^>]*>/gi, "")
    .replace(/<\s*link[^>]*>/gi, "")
    .replace(/<\s*meta[^>]*>/gi, "")
    .replace(/<\s*base[^>]*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /\s(href|src|xlink:href|formaction|action)\s*=\s*("|')\s*javascript:[^"']*\2/gi,
      ' $1="#"',
    )
    .replace(
      /\s(href|src|xlink:href|formaction|action)\s*=\s*javascript:[^\s>]*/gi,
      ' $1="#"',
    )
    .replace(/data:\s*text\/html/gi, "data:text/plain");
}

export function terminateSandbox(extensionId: string): void {
  const worker = activeWorkers.get(extensionId);
  if (!worker) return;
  const url = (worker as Worker & { __blobUrl?: string }).__blobUrl;
  worker.terminate();
  if (url) URL.revokeObjectURL(url);
  activeWorkers.delete(extensionId);
}

export function terminateAllSandboxes(): void {
  for (const id of [...activeWorkers.keys()]) {
    terminateSandbox(id);
  }
}

export async function activateSandboxedPlugin(
  pkg: ExtensionPackage,
  host: ExtensionRuntimeHost,
): Promise<ActiveExtensionRuntime | null> {
  if (!pkg.pluginSource?.trim()) return null;
  if (typeof Worker === "undefined") {
    throw new Error("Worker sandbox bu ortamda desteklenmiyor");
  }

  await deactivateExtensionRuntime(pkg.manifest.id);
  terminateSandbox(pkg.manifest.id);

  const permissions = new Set((pkg.manifest.permissions ?? []).map(String));
  // Boş permissions = minimum yetki yok (open-world yok). Yazar açıkça istemeli.
  if (
    (pkg.manifest.kind === "plugin" || pkg.manifest.kind === "bundle") &&
    !permissions.size
  ) {
    console.warn(
      `[extension:${pkg.manifest.id}] permissions boş — panels/toolbar/hooks/blocks kayıtları reddedilir`,
    );
  }

  const bucket: ActiveExtensionRuntime = {
    manifest: pkg.manifest,
    panels: [],
    toolbarActions: [],
    blockFactories: [],
    disposers: [],
  };

  const blob = new Blob([workerBootstrapSource()], {
    type: "application/javascript",
  });
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url);
  (worker as Worker & { __blobUrl?: string }).__blobUrl = url;
  activeWorkers.set(pkg.manifest.id, worker);

  const eventUnsubs = new Map<string, () => void>();

  const ready = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Sandbox activate timeout"));
    }, 8000);

    worker.onmessage = (ev: MessageEvent<SandboxOutMessage>) => {
      const msg = ev.data;
      try {
        switch (msg.type) {
          case "ready":
            clearTimeout(timer);
            resolve();
            break;
          case "error":
            clearTimeout(timer);
            reject(new Error(msg.message));
            break;
          case "notify":
            host.notify?.(msg.message, msg.level);
            break;
          case "registerPanel": {
            assertPermission(permissions, "panels");
            const html = msg.html ?? `<p>${msg.title}</p>`;
            const panel: ExtensionPanelContribution = {
              id: msg.id as ID,
              title: msg.title,
              zone: msg.zone,
              mount(container) {
                container.replaceChildren();
                const wrap = container.ownerDocument.createElement("div");
                wrap.className = "wm-ext-sandbox-panel";
                wrap.innerHTML = sanitizeSandboxHtml(html);
                container.appendChild(wrap);
              },
            };
            bucket.panels.push(panel);
            break;
          }
          case "registerToolbar": {
            assertPermission(permissions, "toolbar");
            const action: ExtensionToolbarContribution = {
              panelId: msg.panelId as ID,
              actionId: msg.actionId as ID,
              label: msg.label,
              onClick() {
                host.notify?.(`[${pkg.manifest.id}] ${msg.label}`, "info");
              },
            };
            bucket.toolbarActions.push(action);
            break;
          }
          case "registerBlock": {
            assertPermission(permissions, "blocks");
            const block: ExtensionBlockFactoryContribution = {
              id: msg.id as ID,
              label: msg.label,
              category: msg.category,
              create() {
                return {
                  tag: "div",
                  content: msg.label,
                  attributes: {
                    "data-wm-extension-block": msg.id,
                  },
                };
              },
            };
            bucket.blockFactories.push(block);
            break;
          }
          case "subscribe": {
            assertPermission(permissions, "hooks");
            const off = host.on(msg.event, () => undefined);
            eventUnsubs.set(msg.subId, off);
            bucket.disposers.push(off);
            break;
          }
          case "unsubscribe": {
            const off = eventUnsubs.get(msg.subId);
            off?.();
            eventUnsubs.delete(msg.subId);
            break;
          }
          default:
            break;
        }
      } catch (error) {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      reject(new Error(err.message || "Sandbox worker error"));
    };

    worker.postMessage({
      type: "init-permissions",
      permissions: [...permissions],
    });
    worker.postMessage({
      type: "activate",
      source: pkg.pluginSource,
      manifest: {
        id: pkg.manifest.id,
        name: pkg.manifest.name,
        version: pkg.manifest.version,
        kind: pkg.manifest.kind,
      },
    });
  });

  bucket.deactivate = () => {
    terminateSandbox(pkg.manifest.id);
  };
  bucket.disposers.push(() => terminateSandbox(pkg.manifest.id));

  try {
    await ready;
  } catch (error) {
    terminateSandbox(pkg.manifest.id);
    throw error;
  }

  setActiveExtensionRuntime(pkg.manifest.id, bucket);
  return bucket;
}
