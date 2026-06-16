/**
 * @fileoverview Büyük asset verilerini IndexedDB'de saklar (localStorage kotası için)
 * @module editor/project-asset-blob-storage
 */
import type { ID } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { ProjectSchema } from "../../modules/project/index";

export const EXTERNAL_BLOB_PREFIX = "wm-blob://" as const;

const DB_NAME = "wm-editor-asset-blobs" as const;
const DB_VERSION = 1;
const STORE_NAME = "blobs" as const;

function blobStorageKey(projectKey: string, assetId: ID): string {
  return `${projectKey}::${assetId}`;
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB kullanılamıyor."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB açılamadı."));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = run(store);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB işlemi başarısız."));
    request.onsuccess = () => resolve(request.result);
    transaction.oncomplete = () => db.close();
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB işlemi başarısız."));
  });
}

export function isExternalBlobRef(value: string | undefined): boolean {
  return typeof value === "string" && value.startsWith(EXTERNAL_BLOB_PREFIX);
}

export function toExternalBlobRef(assetId: ID): string {
  return `${EXTERNAL_BLOB_PREFIX}${assetId}`;
}

export function parseExternalBlobRef(ref: string): ID | null {
  if (!ref.startsWith(EXTERNAL_BLOB_PREFIX)) return null;
  const assetId = ref.slice(EXTERNAL_BLOB_PREFIX.length).trim();
  return assetId ? (assetId as ID) : null;
}

function getInlineDataUrl(asset: Asset): string | null {
  const source = asset.url ?? asset.path;
  if (typeof source === "string" && source.startsWith("data:")) {
    return source;
  }
  return null;
}

export function projectNeedsAssetHydration(project: ProjectSchema): boolean {
  return (project.assets ?? []).some((asset) => {
    const source = asset.url ?? asset.path;
    return typeof source === "string" && isExternalBlobRef(source);
  });
}

export async function saveAssetBlob(
  projectKey: string,
  assetId: ID,
  dataUrl: string,
): Promise<void> {
  await withStore("readwrite", (store) =>
    store.put(dataUrl, blobStorageKey(projectKey, assetId)),
  );
}

export async function loadAssetBlob(
  projectKey: string,
  assetId: ID,
): Promise<string | null> {
  const value = await withStore("readonly", (store) =>
    store.get(blobStorageKey(projectKey, assetId)),
  );
  return typeof value === "string" ? value : null;
}

export async function deleteAssetBlob(projectKey: string, assetId: ID): Promise<void> {
  await withStore("readwrite", (store) =>
    store.delete(blobStorageKey(projectKey, assetId)),
  );
}

export async function syncProjectAssetBlobs(
  projectKey: string,
  assets: readonly Asset[] | undefined,
): Promise<void> {
  if (!assets?.length || typeof indexedDB === "undefined") return;

  const activeIds = new Set(assets.map((asset) => asset.id));
  const db = await openDatabase();

  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const prefix = `${projectKey}::`;
    const request = store.openCursor();

    request.onerror = () => reject(request.error ?? new Error("IndexedDB temizliği başarısız."));
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;

      const key = String(cursor.key);
      if (key.startsWith(prefix)) {
        const assetId = key.slice(prefix.length) as ID;
        if (!activeIds.has(assetId)) {
          cursor.delete();
        }
      }
      cursor.continue();
    };

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB temizliği başarısız."));
  });
}

export async function stripAssetBlobsForLocalStorage(
  project: ProjectSchema,
  projectKey: string,
): Promise<ProjectSchema> {
  if (!project.assets?.length) return project;

  const assets: Asset[] = [];
  for (const asset of project.assets) {
    const dataUrl = getInlineDataUrl(asset);
    if (!dataUrl) {
      assets.push(asset);
      continue;
    }

    await saveAssetBlob(projectKey, asset.id, dataUrl);
    const ref = toExternalBlobRef(asset.id);
    assets.push({
      ...asset,
      path: ref as Asset["path"],
      url: ref,
    });
  }

  await syncProjectAssetBlobs(projectKey, assets);
  return { ...project, assets };
}

export async function hydrateProjectAssets(
  project: ProjectSchema,
  projectKey: string,
): Promise<ProjectSchema> {
  if (!project.assets?.length) return project;

  const assets: Asset[] = [];
  for (const asset of project.assets) {
    const source = asset.url ?? asset.path;
    if (typeof source !== "string" || !isExternalBlobRef(source)) {
      assets.push(asset);
      continue;
    }

    const assetId = parseExternalBlobRef(source);
    if (!assetId) {
      assets.push(asset);
      continue;
    }

    const dataUrl = await loadAssetBlob(projectKey, assetId);
    if (!dataUrl) {
      assets.push(asset);
      continue;
    }

    assets.push({
      ...asset,
      path: dataUrl as Asset["path"],
      url: dataUrl,
    });
  }

  return { ...project, assets };
}
