import fs from "fs";
import path from "path";

const root = process.cwd();
const skip = new Set([
  path.join(root, "src/controllers/theme/editor-theme-ui.styles.ts"),
  path.join(root, "src/styles/webmodules.css.generated.ts"),
  path.join(root, "src/styles/inject-styles.ts"),
]);

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith(".ts") && !skip.has(p)) out.push(p);
  }
  return out;
}

const importPathCache = new Map();

function injectImport(file, content) {
  if (!content.includes("ensureWebmodulesStyles(")) return content;
  const imp = `import { ensureWebmodulesStyles } from "${relativeImport(file)}";`;
  if (content.includes(imp) || content.includes('from "../../styles/inject-styles"')) {
    return content;
  }
  const lines = content.split("\n");
  let lastImport = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("import ")) lastImport = i;
  }
  lines.splice(lastImport + 1, 0, imp);
  return lines.join("\n");
}

function relativeImport(file) {
  if (importPathCache.has(file)) return importPathCache.get(file);
  const fromDir = path.dirname(file);
  const to = path.join(root, "src/styles/inject-styles.ts");
  let rel = path.relative(fromDir, to).replace(/\\/g, "/");
  if (!rel.startsWith(".")) rel = `./${rel}`;
  rel = rel.replace(/\.ts$/, "");
  importPathCache.set(file, rel);
  return rel;
}

for (const file of walk(path.join(root, "src"))) {
  let content = fs.readFileSync(file, "utf8");
  const before = content;

  content = content.replace(
    /import \{\nimport \{ ensureWebmodulesStyles \} from "[^"]+";\n/g,
    "import {\n",
  );

  content = content.replace(/const ((?:\w+_CSS)|CSS) = `[\s\S]*?`;\r?\n/g, "");

  content = content.replace(
    /function ensure\w+Styles\(doc: Document\): void \{[\s\S]*?\n\}\r?\n/g,
    "",
  );

  content = content.replace(
    /if \(!doc\.getElementById\("[^"]+"\)\) \{\s*const style = doc\.createElement\("style"\);[\s\S]*?\}\r?\n/g,
    "",
  );

  content = content.replace(
    /ensure(?:Toolbar|Blocks|Modal|DragDrop|PageList|Default)\w*Styles\(doc\)/g,
    "ensureWebmodulesStyles(doc)",
  );
  content = content.replace(/\bensureStyles\(doc\)/g, "ensureWebmodulesStyles(doc)");

  content = injectImport(file, content);

  const seen = new Set();
  content = content.replace(
    /^import \{ ensureWebmodulesStyles \} from "[^"]+";\r?\n/gm,
    (line) => {
      if (seen.has("ensure")) return "";
      seen.add("ensure");
      return line;
    },
  );

  if (content !== before) {
    fs.writeFileSync(file, content);
    console.log("Updated", path.relative(root, file));
  }
}
