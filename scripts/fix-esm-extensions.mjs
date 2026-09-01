/**
 * Node ESM, uzantısız göreli import çözmez. tsc yol yazmaz;
 * dist/esm içindeki from/export specifiers'a .js ekler.
 */
import fs from "fs";
import path from "path";

const root = path.join(process.cwd(), "dist", "esm");
const SPEC =
  /((?:from|import)\s*|(?:export\s+(?:type\s+)?\*\s+from\s+)|(?:export\s+(?:type\s+)?\{[^}]*\}\s+from\s+))(["'])(\.[^"']+)\2/g;

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.name.endsWith(".js") || entry.name.endsWith(".d.ts")) acc.push(full);
  }
  return acc;
}

function resolveSpecifier(fromFile, spec) {
  if (!spec.startsWith(".")) return spec;
  if (spec.endsWith(".js") || spec.endsWith(".json") || spec.endsWith(".mjs") || spec.endsWith(".cjs")) {
    return spec;
  }

  const base = path.resolve(path.dirname(fromFile), spec);
  if (fs.existsSync(`${base}.js`)) return `${spec}.js`;
  if (fs.existsSync(path.join(base, "index.js"))) return `${spec}/index.js`;
  if (fs.existsSync(`${base}.d.ts`) && fromFile.endsWith(".d.ts")) return `${spec}.js`;
  return spec;
}

let changedFiles = 0;
for (const file of walk(root)) {
  const original = fs.readFileSync(file, "utf8");
  const next = original.replace(SPEC, (match, prefix, quote, spec) => {
    const resolved = resolveSpecifier(file, spec);
    if (resolved === spec) return match;
    return `${prefix}${quote}${resolved}${quote}`;
  });
  if (next !== original) {
    fs.writeFileSync(file, next);
    changedFiles += 1;
  }
}

console.log(`fix-esm-extensions: updated ${changedFiles} files under dist/esm`);
