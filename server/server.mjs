/**
 * Minimal proje kayıt API sunucusu — webmodules persistence sözleşmesi
 *
 * POST / veya POST /project — { project, savedAt }  (varsayılan proje)
 * GET /project — { project }
 * GET /projects — { projects: [{ id, name, savedAt }] }
 * GET /projects/:id — { project, savedAt }
 * POST /projects/:id — { project, savedAt? }
 *
 * Opsiyonel: WM_API_KEY — yazma isteklerinde X-Api-Key veya Authorization: Bearer
 */
import { createServer } from "node:http";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3920;
const DATA_DIR = process.env.WM_DATA_DIR || join(__dirname, "data");
const PROJECTS_DIR = join(DATA_DIR, "projects");
const EXTENSIONS_DIR = join(DATA_DIR, "extensions");
const EXTENSIONS_CATALOG = join(EXTENSIONS_DIR, "catalog.json");
const LEGACY_FILE = join(DATA_DIR, "project.json");
const DEFAULT_PROJECT_ID = "default";
const API_KEY = process.env.WM_API_KEY?.trim() || "";

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(PROJECTS_DIR)) mkdirSync(PROJECTS_DIR, { recursive: true });
  if (!existsSync(EXTENSIONS_DIR)) mkdirSync(EXTENSIONS_DIR, { recursive: true });
  if (!existsSync(EXTENSIONS_CATALOG)) {
    writeFileSync(EXTENSIONS_CATALOG, JSON.stringify({ entries: [] }, null, 2), "utf8");
  }
}

function loadExtensionsCatalog() {
  ensureDataDir();
  try {
    return JSON.parse(readFileSync(EXTENSIONS_CATALOG, "utf8"));
  } catch {
    return { entries: [] };
  }
}

function saveExtensionsCatalog(catalog) {
  ensureDataDir();
  writeFileSync(EXTENSIONS_CATALOG, JSON.stringify(catalog, null, 2), "utf8");
}

function extensionPackagePath(id, version) {
  const safeId = String(id).replace(/[^a-zA-Z0-9._-]/g, "_");
  const safeVer = String(version).replace(/[^a-zA-Z0-9._-]/g, "_");
  return join(EXTENSIONS_DIR, `${safeId}@${safeVer}.wmkit`);
}

function listExtensionEntries(query = "") {
  const catalog = loadExtensionsCatalog();
  const q = String(query || "").trim().toLowerCase();
  const all = Array.isArray(catalog.entries) ? catalog.entries : [];
  if (!q) return all;
  return all.filter(
    (e) =>
      String(e.id).toLowerCase().includes(q) ||
      String(e.name).toLowerCase().includes(q) ||
      String(e.description || "")
        .toLowerCase()
        .includes(q),
  );
}

function getExtensionEntry(id) {
  return listExtensionEntries("").find((e) => e.id === id) ?? null;
}

function sendBinary(res, status, bytes, contentType = "application/zip") {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Api-Key",
    "Content-Length": bytes.length,
  });
  res.end(bytes);
}

function projectFile(id) {
  return join(PROJECTS_DIR, `${id}.json`);
}

function loadProject(id) {
  ensureDataDir();
  const file = projectFile(id);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function saveProject(id, payload) {
  ensureDataDir();
  writeFileSync(projectFile(id), JSON.stringify(payload, null, 2), "utf8");
}

function migrateLegacyIfNeeded() {
  if (!existsSync(LEGACY_FILE)) return;
  if (loadProject(DEFAULT_PROJECT_ID)) return;
  try {
    const legacy = JSON.parse(readFileSync(LEGACY_FILE, "utf8"));
    if (legacy?.project) {
      saveProject(DEFAULT_PROJECT_ID, legacy);
    }
  } catch {
    /* ignore */
  }
}

function listProjects() {
  ensureDataDir();
  migrateLegacyIfNeeded();
  const entries = readdirSync(PROJECTS_DIR).filter((name) => name.endsWith(".json"));
  return entries.map((name) => {
    const id = name.replace(/\.json$/, "");
    const stored = loadProject(id);
    const nameFromMeta = stored?.project?.metadata?.name;
    return {
      id,
      name: typeof nameFromMeta === "string" ? nameFromMeta : id,
      savedAt: stored?.savedAt ?? null,
    };
  });
}

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Api-Key",
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function extractApiKey(req) {
  const header = req.headers["x-api-key"];
  if (typeof header === "string" && header.trim()) return header.trim();
  const auth = req.headers.authorization;
  if (typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return "";
}

function requireApiKey(req, res) {
  if (!API_KEY) return true;
  if (extractApiKey(req) === API_KEY) return true;
  sendJson(res, 401, { error: "Geçersiz veya eksik API anahtarı" });
  return false;
}

migrateLegacyIfNeeded();

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://localhost:${PORT}`);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (req.method === "OPTIONS") {
    sendJson(res, 204, {});
    return;
  }

  try {
    const projectIdMatch = path.match(/^\/projects\/([^/]+)$/);
    const projectId = projectIdMatch?.[1];

    if (req.method === "GET" && path === "/projects") {
      sendJson(res, 200, { projects: listProjects() });
      return;
    }

    if (projectId && req.method === "GET") {
      const stored = loadProject(projectId);
      if (!stored?.project) {
        sendJson(res, 404, { error: `Proje bulunamadı: ${projectId}` });
        return;
      }
      sendJson(res, 200, { project: stored.project, savedAt: stored.savedAt, id: projectId });
      return;
    }

    if (
      projectId &&
      (req.method === "POST" || req.method === "PUT")
    ) {
      if (!requireApiKey(req, res)) return;
      const body = await readBody(req);
      if (!body?.project || typeof body.project !== "object") {
        sendJson(res, 400, { error: "Body.project gerekli" });
        return;
      }
      const payload = {
        project: body.project,
        savedAt: body.savedAt || new Date().toISOString(),
        connection: body.connection,
      };
      saveProject(projectId, payload);
      sendJson(res, 200, { ok: true, id: projectId, savedAt: payload.savedAt });
      return;
    }

    if (
      (req.method === "POST" && (path === "/" || path === "/project")) ||
      (req.method === "PUT" && path === "/project")
    ) {
      if (!requireApiKey(req, res)) return;
      const body = await readBody(req);
      if (!body?.project || typeof body.project !== "object") {
        sendJson(res, 400, { error: "Body.project gerekli" });
        return;
      }
      const payload = {
        project: body.project,
        savedAt: body.savedAt || new Date().toISOString(),
        connection: body.connection,
      };
      saveProject(DEFAULT_PROJECT_ID, payload);
      sendJson(res, 200, { ok: true, savedAt: payload.savedAt, id: DEFAULT_PROJECT_ID });
      return;
    }

    if (req.method === "GET" && (path === "/project" || path === "/")) {
      const stored = loadProject(DEFAULT_PROJECT_ID);
      if (!stored?.project) {
        sendJson(res, 404, { error: "Kayıtlı proje yok" });
        return;
      }
      sendJson(res, 200, { project: stored.project, savedAt: stored.savedAt });
      return;
    }

    if (req.method === "GET" && path === "/health") {
      sendJson(res, 200, {
        ok: true,
        hasProject: Boolean(loadProject(DEFAULT_PROJECT_ID)?.project),
        projectCount: listProjects().length,
        extensionCount: listExtensionEntries("").length,
        authRequired: Boolean(API_KEY),
      });
      return;
    }

    // --- Extension registry ---
    if (req.method === "GET" && path === "/extensions") {
      const q = url.searchParams.get("q") || "";
      sendJson(res, 200, { extensions: listExtensionEntries(q) });
      return;
    }

    const extMatch = path.match(/^\/extensions\/([^/]+)(?:\/(download|versions))?$/);
    if (extMatch) {
      const extId = decodeURIComponent(extMatch[1]);
      const action = extMatch[2];

      if (req.method === "GET" && !action) {
        const entry = getExtensionEntry(extId);
        if (!entry) {
          sendJson(res, 404, { error: `Eklenti bulunamadı: ${extId}` });
          return;
        }
        sendJson(res, 200, { extension: entry });
        return;
      }

      if (req.method === "GET" && action === "versions") {
        const entry = getExtensionEntry(extId);
        if (!entry) {
          sendJson(res, 404, { error: `Eklenti bulunamadı: ${extId}` });
          return;
        }
        sendJson(res, 200, {
          versions: entry.versions ?? [entry.version],
          latest: entry.version,
        });
        return;
      }

      if (req.method === "GET" && action === "download") {
        const entry = getExtensionEntry(extId);
        if (!entry) {
          sendJson(res, 404, { error: `Eklenti bulunamadı: ${extId}` });
          return;
        }
        const version = url.searchParams.get("version") || entry.version;
        const file = extensionPackagePath(extId, version);
        if (!existsSync(file)) {
          sendJson(res, 404, { error: `Paket dosyası yok: ${extId}@${version}` });
          return;
        }
        sendBinary(res, 200, readFileSync(file));
        return;
      }
    }

    if (req.method === "POST" && path === "/extensions") {
      if (!requireApiKey(req, res)) return;
      const body = await readBody(req);
      const id = body?.id;
      const version = body?.version;
      const wmkitBase64 = body?.wmkitBase64;
      if (!id || !version || typeof wmkitBase64 !== "string") {
        sendJson(res, 400, {
          error: "Body.id, Body.version ve Body.wmkitBase64 gerekli",
        });
        return;
      }
      const bytes = Buffer.from(wmkitBase64, "base64");
      const file = extensionPackagePath(id, version);
      writeFileSync(file, bytes);
      const integrity =
        body.integrity ||
        createHash("sha256").update(bytes).digest("hex");
      const catalog = loadExtensionsCatalog();
      const entries = Array.isArray(catalog.entries) ? [...catalog.entries] : [];
      const nameNorm = String(body.name || id)
        .trim()
        .toLocaleLowerCase("tr");
      const nameClash = entries.find(
        (e) =>
          e.id !== id &&
          String(e.name || "")
            .trim()
            .toLocaleLowerCase("tr") === nameNorm,
      );
      if (nameClash) {
        sendJson(res, 409, {
          error: `Aynı ada sahip eklenti zaten kayıtlı: "${nameClash.name}" (${nameClash.id}). Magazada eklenti adı tekil olmalı.`,
        });
        return;
      }
      const idx = entries.findIndex((e) => e.id === id);
      const prev = idx >= 0 ? entries[idx] : null;
      // Aynı id + aynı version üzerine yazılabilir; farklı id ile aynı ad engellendi.
      const versions = new Set([...(prev?.versions ?? []), version]);
      const entry = {
        id,
        name: body.name || prev?.name || id,
        version,
        kind: body.kind || prev?.kind || "ui-kit",
        description: body.description ?? prev?.description,
        author: body.author ?? prev?.author,
        updatedAt: new Date().toISOString(),
        downloadUrl: `/extensions/${encodeURIComponent(id)}/download`,
        integrity,
        versions: [...versions],
        downloads: prev?.downloads ?? 0,
      };
      if (idx >= 0) entries[idx] = entry;
      else entries.push(entry);
      saveExtensionsCatalog({ entries });
      sendJson(res, 200, { ok: true, extension: entry });
      return;
    }

    sendJson(res, 404, { error: `Bulunamadı: ${req.method} ${path}` });
  } catch (error) {
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

server.listen(PORT, () => {
  console.log(`[webmodules-server] http://localhost:${PORT}`);
  console.log(`  GET  /health`);
  console.log(`  GET  /projects`);
  console.log(`  GET  /project`);
  console.log(`  GET  /projects/:id`);
  console.log(`  POST /project  { project, savedAt? }`);
  console.log(`  POST /projects/:id  { project, savedAt? }`);
  console.log(`  GET  /extensions?q=`);
  console.log(`  GET  /extensions/:id`);
  console.log(`  GET  /extensions/:id/download`);
  console.log(`  GET  /extensions/:id/versions`);
  console.log(`  POST /extensions  { id, version, wmkitBase64, ... }`);
  if (API_KEY) {
    console.log(`  Auth: X-Api-Key veya Authorization: Bearer (WM_API_KEY ayarlı)`);
  }
});
