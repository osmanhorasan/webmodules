/**
 * @fileoverview Eklenti / UI Kit paket sözleşmesi
 * @module extension
 */
import type { ID, Timestamp } from "../common/index";
import type { Component } from "../component/index";
import type { Layout } from "../layout/index";
import type { Theme } from "../theme/index";
import type { Asset } from "../asset/index";
import type { APIEndpoint } from "../api/index";
import type { BlockManagerBlockInput } from "../block/block.config.types";

export type ExtensionKind = "ui-kit" | "plugin" | "bundle";

export type ExtensionSource = "file" | "npm" | "registry" | "builtin";

export type ExtensionConflictPolicy = "skip" | "replace" | "rename";

export type ExtensionPermission =
  | "network"
  | "filesystem"
  | "clipboard"
  | "panels"
  | "toolbar"
  | "hooks"
  | "blocks";

export interface ExtensionContributes {
  readonly components?: boolean;
  readonly layouts?: boolean;
  readonly themes?: boolean;
  readonly assets?: boolean;
  readonly api?: boolean;
  readonly blocks?: boolean;
  readonly panels?: boolean;
  readonly toolbarActions?: boolean;
  readonly hooks?: boolean;
}

export interface ExtensionDependencyRef {
  readonly id: string;
  readonly version: string;
}

export interface ExtensionManifest {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly kind: ExtensionKind;
  readonly description?: string;
  readonly author?: string;
  readonly license?: string;
  readonly homepage?: string;
  readonly engines?: { readonly webmodules?: string };
  readonly minEditorVersion?: string;
  readonly dependencies?: readonly ExtensionDependencyRef[];
  readonly contributes: ExtensionContributes;
  /** Plugin entry (ör. plugin/index.js) — data kit için yok */
  readonly entry?: string;
  readonly permissions?: readonly ExtensionPermission[];
  readonly changelog?: string;
  readonly icon?: string;
  /** sha256 hex — pack sırasında üretilir, install’da doğrulanır */
  readonly integrity?: string;
}

export interface ExtensionContent {
  readonly components?: readonly Component[];
  readonly layouts?: readonly Layout[];
  readonly themes?: readonly Theme[];
  readonly assets?: readonly Asset[];
  readonly apiEndpoints?: readonly APIEndpoint[];
  readonly blocks?: readonly BlockManagerBlockInput[];
}

export interface ExtensionOwnedIds {
  readonly components?: readonly ID[];
  readonly layouts?: readonly ID[];
  readonly themes?: readonly ID[];
  readonly assets?: readonly ID[];
  readonly apiEndpoints?: readonly ID[];
  readonly blocks?: readonly ID[];
}

export interface InstalledExtension {
  readonly id: string;
  readonly version: string;
  readonly kind: ExtensionKind;
  readonly name: string;
  readonly installedAt: Timestamp;
  readonly updatedAt?: Timestamp;
  readonly source: ExtensionSource;
  readonly enabled: boolean;
  readonly ownedIds: ExtensionOwnedIds;
  readonly permissions?: readonly ExtensionPermission[];
}

/** Paket yüklendikten sonra bellek modeli */
export interface ExtensionPackage {
  readonly manifest: ExtensionManifest;
  readonly content: ExtensionContent;
  /** Plugin activate kaynağı (trusted npm / unpacked) */
  readonly activate?: ExtensionActivateFn;
  readonly deactivate?: ExtensionDeactivateFn;
  readonly readme?: string;
  readonly iconBytes?: Uint8Array;
  readonly pluginSource?: string;
}

export interface ExtensionInstallOptions {
  readonly conflict?: ExtensionConflictPolicy;
  readonly source?: ExtensionSource;
  /** true ise aynı id kuruluysa update sayılır */
  readonly allowUpdate?: boolean;
  /**
   * Manifest’te integrity varsa doğrulamayı zorunlu kıl (varsayılan: true).
   * false → soft warning yolu (validateExtensionPackage).
   */
  readonly requireIntegrity?: boolean;
}

export interface ExtensionUninstallOptions {
  /** true ise content projede kalır, sadece extensions kaydı silinir */
  readonly keepContent?: boolean;
}

export interface ExtensionExportOptions {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly kind?: ExtensionKind;
  readonly description?: string;
  readonly author?: string;
  readonly license?: string;
  readonly componentIds?: readonly ID[];
  readonly layoutIds?: readonly ID[];
  readonly themeIds?: readonly ID[];
  readonly assetIds?: readonly ID[];
  readonly apiEndpointIds?: readonly ID[];
}

export interface ExtensionInstallResult {
  readonly ok: boolean;
  readonly extensionId: string;
  readonly version: string;
  readonly ownedIds: ExtensionOwnedIds;
  readonly skippedIds: readonly string[];
  readonly replacedIds: readonly string[];
  readonly renamed: readonly { readonly from: string; readonly to: string }[];
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

export interface ExtensionValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

export interface ExtensionRegistryEntry {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly kind: ExtensionKind;
  readonly description?: string;
  readonly author?: string;
  readonly downloads?: number;
  readonly updatedAt?: Timestamp;
  readonly downloadUrl?: string;
}

export interface ExtensionRegistryClient {
  search(query: string): Promise<readonly ExtensionRegistryEntry[]>;
  get(id: string): Promise<ExtensionRegistryEntry | null>;
  download(id: string, version?: string): Promise<ArrayBuffer>;
  latestVersion(id: string): Promise<string | null>;
}

export interface ExtensionPanelContribution {
  readonly id: ID;
  readonly title: string;
  readonly zone?: "left" | "right";
  readonly order?: number;
  readonly icon?: string;
  mount(container: HTMLElement): void | (() => void);
}

export interface ExtensionToolbarContribution {
  readonly panelId: ID;
  readonly actionId: ID;
  readonly label: string;
  readonly icon?: string;
  readonly title?: string;
  onClick(): void;
}

export interface ExtensionBlockFactoryContribution {
  readonly id: ID;
  readonly label: string;
  readonly category?: string;
  readonly icon?: string;
  create(): unknown;
}

export interface ExtensionContext {
  readonly manifest: ExtensionManifest;
  registerPanel(def: ExtensionPanelContribution): void;
  registerToolbarAction(def: ExtensionToolbarContribution): void;
  registerBlockFactory(def: ExtensionBlockFactoryContribution): void;
  on(event: string, handler: (payload: unknown) => void): () => void;
  getTheme(): Theme | null;
  notify(message: string, level?: "info" | "warn" | "error"): void;
}

export type ExtensionActivateFn = (
  ctx: ExtensionContext,
) => void | Promise<void> | (() => void) | Promise<() => void>;

export type ExtensionDeactivateFn = () => void | Promise<void>;

export interface DefineExtensionInput {
  readonly manifest: ExtensionManifest;
  readonly content?: ExtensionContent;
  readonly activate?: ExtensionActivateFn;
  readonly deactivate?: ExtensionDeactivateFn;
}

export interface ExtensionTelemetryEvent {
  readonly type:
    | "extension:installed"
    | "extension:updated"
    | "extension:uninstalled"
    | "extension:failed"
    | "extension:enabled"
    | "extension:disabled";
  readonly extensionId: string;
  readonly version?: string;
  readonly source?: ExtensionSource;
  readonly message?: string;
  readonly timestamp: Timestamp;
}
