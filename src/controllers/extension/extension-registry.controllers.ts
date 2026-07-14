/**
 * @fileoverview Extension registry client (memory + HTTP)
 * @module extension/registry
 */
import type { Timestamp } from "../../modules/common/index";
import type {
  ExtensionPackage,
  ExtensionRegistryClient,
  ExtensionRegistryEntry,
} from "../../modules/extension/index";
import { packExtensionToWmkit } from "./extension-pack.helpers";

const memoryCatalog = new Map<string, ExtensionRegistryEntry>();
const memoryPackages = new Map<string, ExtensionPackage>();

export interface HttpExtensionRegistryOptions {
  readonly baseUrl: string;
  readonly apiKey?: string;
  /** HTTP başarısızsa memory client’a düş */
  readonly fallbackToMemory?: boolean;
}

export function registerLocalRegistryPackage(pkg: ExtensionPackage): void {
  const nameNorm = String(pkg.manifest.name ?? "")
    .trim()
    .toLocaleLowerCase("tr");
  if (nameNorm) {
    for (const entry of memoryCatalog.values()) {
      if (
        entry.id !== pkg.manifest.id &&
        String(entry.name ?? "")
          .trim()
          .toLocaleLowerCase("tr") === nameNorm
      ) {
        throw new Error(
          `Aynı ada sahip eklenti zaten kayıtlı: "${entry.name}" (${entry.id}). Magazada eklenti adı tekil olmalı.`,
        );
      }
    }
  }
  memoryPackages.set(pkg.manifest.id, pkg);
  memoryCatalog.set(pkg.manifest.id, {
    id: pkg.manifest.id,
    name: pkg.manifest.name,
    version: pkg.manifest.version,
    kind: pkg.manifest.kind,
    description: pkg.manifest.description,
    author: pkg.manifest.author,
    updatedAt: new Date().toISOString() as Timestamp,
    downloadUrl: `memory://${pkg.manifest.id}`,
  });
}

export function clearLocalRegistry(): void {
  memoryCatalog.clear();
  memoryPackages.clear();
}

/** Yerel / bellek tabanlı registry — remote sonra plug edilir */
export function createMemoryExtensionRegistry(): ExtensionRegistryClient {
  return {
    async search(query: string) {
      const q = query.trim().toLowerCase();
      const all = [...memoryCatalog.values()];
      if (!q) return all;
      return all.filter(
        (e) =>
          e.id.toLowerCase().includes(q) ||
          e.name.toLowerCase().includes(q) ||
          (e.description ?? "").toLowerCase().includes(q),
      );
    },
    async get(id: string) {
      return memoryCatalog.get(id) ?? null;
    },
    async download(id: string) {
      const pkg = memoryPackages.get(id);
      if (!pkg) throw new Error(`Registry paketi bulunamadı: ${id}`);
      const bytes = packExtensionToWmkit(pkg);
      return bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ) as ArrayBuffer;
    },
    async latestVersion(id: string) {
      return memoryCatalog.get(id)?.version ?? null;
    },
  };
}

let activeRegistry: ExtensionRegistryClient = createMemoryExtensionRegistry();

export function setExtensionRegistryClient(
  client: ExtensionRegistryClient,
): void {
  activeRegistry = client;
}

export function getExtensionRegistryClient(): ExtensionRegistryClient {
  return activeRegistry;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function authHeaders(apiKey?: string): HeadersInit {
  if (!apiKey) return {};
  return { "X-Api-Key": apiKey };
}

/** Uzak HTTP registry (webmodules/server /extensions) */
export function createHttpExtensionRegistry(
  options: HttpExtensionRegistryOptions,
): ExtensionRegistryClient {
  const base = normalizeBaseUrl(options.baseUrl);
  const memory = createMemoryExtensionRegistry();
  const fallback = options.fallbackToMemory !== false;

  const mapEntry = (raw: Record<string, unknown>): ExtensionRegistryEntry => ({
    id: String(raw.id),
    name: String(raw.name ?? raw.id),
    version: String(raw.version ?? "0.0.0"),
    kind: (raw.kind as ExtensionRegistryEntry["kind"]) ?? "ui-kit",
    description:
      typeof raw.description === "string" ? raw.description : undefined,
    author: typeof raw.author === "string" ? raw.author : undefined,
    downloads: typeof raw.downloads === "number" ? raw.downloads : undefined,
    updatedAt: (typeof raw.updatedAt === "string"
      ? raw.updatedAt
      : undefined) as Timestamp | undefined,
    downloadUrl:
      typeof raw.downloadUrl === "string" ? raw.downloadUrl : undefined,
  });

  return {
    async search(query: string) {
      try {
        const url = `${base}/extensions?q=${encodeURIComponent(query)}`;
        const res = await fetch(url, { headers: authHeaders(options.apiKey) });
        if (!res.ok) throw new Error(`Registry search ${res.status}`);
        const data = (await res.json()) as {
          extensions?: Record<string, unknown>[];
        };
        return (data.extensions ?? []).map(mapEntry);
      } catch (error) {
        if (!fallback) throw error;
        return memory.search(query);
      }
    },
    async get(id: string) {
      try {
        const res = await fetch(
          `${base}/extensions/${encodeURIComponent(id)}`,
          { headers: authHeaders(options.apiKey) },
        );
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(`Registry get ${res.status}`);
        const data = (await res.json()) as {
          extension?: Record<string, unknown>;
        };
        return data.extension ? mapEntry(data.extension) : null;
      } catch (error) {
        if (!fallback) throw error;
        return memory.get(id);
      }
    },
    async download(id: string, version?: string) {
      try {
        const q = version ? `?version=${encodeURIComponent(version)}` : "";
        const res = await fetch(
          `${base}/extensions/${encodeURIComponent(id)}/download${q}`,
          { headers: authHeaders(options.apiKey) },
        );
        if (!res.ok) throw new Error(`Registry download ${res.status}`);
        return await res.arrayBuffer();
      } catch (error) {
        if (!fallback) throw error;
        return memory.download(id, version);
      }
    },
    async latestVersion(id: string) {
      try {
        const res = await fetch(
          `${base}/extensions/${encodeURIComponent(id)}/versions`,
          { headers: authHeaders(options.apiKey) },
        );
        if (!res.ok) throw new Error(`Registry versions ${res.status}`);
        const data = (await res.json()) as { latest?: string };
        return data.latest ?? null;
      } catch (error) {
        if (!fallback) throw error;
        return memory.latestVersion(id);
      }
    },
  };
}

export async function publishExtensionToHttpRegistry(
  options: HttpExtensionRegistryOptions,
  pkg: ExtensionPackage,
): Promise<ExtensionRegistryEntry> {
  const base = normalizeBaseUrl(options.baseUrl);
  const bytes = packExtensionToWmkit(pkg);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  const wmkitBase64 = btoa(binary);
  const res = await fetch(`${base}/extensions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(options.apiKey),
    },
    body: JSON.stringify({
      id: pkg.manifest.id,
      name: pkg.manifest.name,
      version: pkg.manifest.version,
      kind: pkg.manifest.kind,
      description: pkg.manifest.description,
      author: pkg.manifest.author,
      integrity: pkg.manifest.integrity,
      wmkitBase64,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Registry publish failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { extension: ExtensionRegistryEntry };
  return data.extension;
}

export namespace ExtensionRegistryController {
  export const createMemory = createMemoryExtensionRegistry;
  export const createHttp = createHttpExtensionRegistry;
  export const publishHttp = publishExtensionToHttpRegistry;
  export const registerLocal = registerLocalRegistryPackage;
  export const clear = clearLocalRegistry;
  export const getClient = getExtensionRegistryClient;
  export const setClient = setExtensionRegistryClient;
}
