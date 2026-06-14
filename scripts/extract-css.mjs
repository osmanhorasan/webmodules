import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const root = process.cwd();
const skipFiles = new Set([
  "src/controllers/theme/editor-theme-ui.styles.ts",
]);

const overlayCss = `
/* === overlays (editor.controllers.ts) === */
.wm-settings-overlay {
  position: absolute;
  inset: 0;
  z-index: 1100;
  background: color-mix(in srgb, var(--wm-color-text) 35%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  box-sizing: border-box;
}
.wm-settings-dialog {
  width: min(680px, 100%);
  max-height: min(90vh, 720px);
  display: flex;
  flex-direction: column;
  background: var(--wm-color-bg);
  border: 1px solid var(--wm-color-border);
  border-radius: 12px;
  box-shadow: 0 16px 48px color-mix(in srgb, var(--wm-color-text) 18%, transparent);
  overflow: hidden;
}
.wm-settings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1rem 0.75rem;
  border-bottom: 1px solid var(--wm-color-border);
  flex-shrink: 0;
}
.wm-settings-body {
  flex: 1;
  min-height: 280px;
  overflow-y: auto;
}
.wm-preview-overlay {
  position: absolute;
  inset: 0;
  z-index: 1090;
  background: color-mix(in srgb, var(--wm-color-text) 40%, transparent);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.wm-preview-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  background: var(--wm-color-bg);
  border-bottom: 1px solid var(--wm-color-border);
  flex-shrink: 0;
}
.wm-preview-bar-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.wm-preview-frame {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  justify-content: center;
  padding: 1.5rem;
  box-sizing: border-box;
}
.wm-preview-inner {
  max-width: 100%;
  min-height: 12rem;
  background: var(--wm-color-bg);
  border: 1px solid var(--wm-color-border);
  border-radius: 8px;
  padding: 1rem;
  box-sizing: border-box;
}
.wm-editor-ui-settings-hint {
  margin: 0;
  padding: 0 var(--wm-gap-md, 16px);
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text-muted);
}
.wm-inspector-root {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden;
}
.wm-inspector-slot {
  display: contents;
}
`;

function readGitFile(relPath) {
  try {
    return execSync(`git show HEAD:${relPath.replace(/\\/g, "/")}`, {
      cwd: root,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
}

function readFileContent(relPath) {
  const abs = path.join(root, relPath);
  if (fs.existsSync(abs)) {
    return fs.readFileSync(abs, "utf8");
  }
  return readGitFile(relPath);
}

function walk(dir, rel = "") {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const relPath = rel ? `${rel}/${ent.name}` : ent.name;
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walk(abs, relPath));
    } else if (ent.name.endsWith(".ts") && !skipFiles.has(relPath.replace(/\\/g, "/"))) {
      out.push(relPath.replace(/\\/g, "/"));
    }
  }
  return out;
}

function collectConstMap(content, constMap = {}) {
  for (const m of content.matchAll(/export const (\w+) = "([^"]+)" as const/g)) {
    constMap[m[1]] = m[2];
  }
  for (const m of content.matchAll(/export const (\w+) =\s*\n\s*"([^"]+)" as const/g)) {
    constMap[m[1]] = m[2];
  }
  for (const m of content.matchAll(/export const (\w+) = '([^']+)' as const/g)) {
    constMap[m[1]] = m[2];
  }
  for (const m of content.matchAll(/const (\w+) = "([^"]+)" as const/g)) {
    if (!(m[1] in constMap)) constMap[m[1]] = m[2];
  }
  return constMap;
}

function buildGlobalConstMap(allContents) {
  const constMap = {};
  for (const content of allContents) {
    collectConstMap(content, constMap);
  }
  return constMap;
}

function expandRailPanelBodySelectors(css, constMap) {
  const zoneClass = constMap.ZONE_RAIL_ZONE_CLASS ?? "wm-zone-rail-zone";
  const panelClass = constMap.EDITOR_PANEL_CLASS ?? "wm-panel";
  const panelAttr = constMap.EDITOR_PANEL_ATTR ?? "data-wm-panel";
  const railIds = [
    "theme",
    "palette",
    "layers",
    "assets",
    "layouts",
    "routes",
    "navigations",
    "components",
    "properties",
    "api",
  ];

  const selector = railIds
    .map(
      (id) =>
        `.${zoneClass} .${panelClass}[${panelAttr}="${id}"] .wm-panel-body`,
    )
    .join(",\n");

  return css.replace(
    /\$\{RAIL_PANEL_BODY_IDS\.map\([\s\S]*?\)\.join\([^)]+\)\}/,
    selector,
  );
}

function resolveCssTemplate(css, constMap) {
  let resolved = expandRailPanelBodySelectors(css, constMap);
  resolved = resolved.replace(/\$\{(\w+)\}/g, (_, name) => {
    if (name in constMap) return constMap[name];
    return `\${${name}}`;
  });
  return resolved;
}

function extractCssBlocks(relPath, content, globalConstMap) {
  const localMap = collectConstMap(content, {});
  const constMap = { ...globalConstMap, ...localMap };

  const blocks = [];
  const re = /const ((?:\w+_CSS)|CSS) = `([\s\S]*?)`;/g;
  let match;
  while ((match = re.exec(content)) !== null) {
    const css = resolveCssTemplate(match[2].trim(), constMap);
    blocks.push({
      file: relPath,
      name: match[1],
      css,
    });
  }
  return blocks;
}

const srcDir = path.join(root, "src");
const files = walk(srcDir, "src");
const allContents = [];

for (const relPath of files) {
  let content = readFileContent(relPath);
  if (!content) continue;

  const hasCssInWorkingTree = extractCssBlocks(relPath, content, {}).length > 0;
  if (!hasCssInWorkingTree) {
    const gitContent = readGitFile(relPath);
    if (gitContent) content = gitContent;
  }
  allContents.push(content);
}

const globalConstMap = buildGlobalConstMap(allContents);
const cssBlocks = [];

for (let i = 0; i < files.length; i++) {
  cssBlocks.push(...extractCssBlocks(files[i], allContents[i], globalConstMap));
}

if (cssBlocks.length === 0) {
  console.error("No CSS blocks found. Cannot rebuild webmodules.css.");
  process.exit(1);
}

const sections = cssBlocks.map(
  (b) => `/* === ${b.file} :: ${b.name} === */\n${b.css}`,
);

const cssBody = `${sections.join("\n\n")}\n${overlayCss}`;
if (cssBody.length < 20_000) {
  console.error(
    `Warning: generated CSS looks too small (${cssBody.length} bytes). Aborting to prevent broken UI.`,
  );
  console.error("Restore CSS from git with: git show HEAD:src/controllers/... or fix extract-css.mjs");
  process.exit(1);
}

const outPath = path.join(root, "src", "styles", "webmodules.css");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(
  outPath,
  `/**\n * Webmodules editör UI stilleri — tek kaynak dosya\n * Derleme: npm run build (CSS otomatik gömülür)\n * Yeniden oluşturma: npm run styles:extract\n */\n\n${sections.join("\n\n")}\n${overlayCss}\n`,
);

console.log(`Wrote ${outPath} (${cssBlocks.length} sections + overlays)`);
