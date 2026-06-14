import fs from "fs";
import path from "path";

const skip = new Set([
  path.join(process.cwd(), "src/styles/inject-styles.ts"),
]);

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith(".ts") && !skip.has(p)) out.push(p);
  }
  return out;
}

for (const file of walk(path.join(process.cwd(), "src"))) {
  let content = fs.readFileSync(file, "utf8");
  const next = content.replace(
    /function ensureStyles\(doc: Document\): void \{[\s\S]*?\n\}\r?\n/g,
    "",
  );
  if (next !== content) {
    fs.writeFileSync(file, next);
    console.log("removed ensureStyles from", path.relative(process.cwd(), file));
  }
}
