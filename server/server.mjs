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
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3920;
const DATA_DIR = process.env.WM_DATA_DIR || join(__dirname, "data");
const PROJECTS_DIR = join(DATA_DIR, "projects");
const LEGACY_FILE = join(DATA_DIR, "project.json");
const DEFAULT_PROJECT_ID = "default";
const API_KEY = process.env.WM_API_KEY?.trim() || "";

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(PROJECTS_DIR)) mkdirSync(PROJECTS_DIR, { recursive: true });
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
        authRequired: Boolean(API_KEY),
      });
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
  if (API_KEY) {
    console.log(`  Auth: X-Api-Key veya Authorization: Bearer (WM_API_KEY ayarlı)`);
  }
});
