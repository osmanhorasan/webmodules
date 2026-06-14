import fs from "fs";
import path from "path";

const root = process.cwd();

const targets = [
  "src/controllers/panel/element-properties.controllers.ts",
  "src/controllers/panel/panel-toolbar.controllers.ts",
  "src/controllers/panel/page-list.controllers.ts",
  "src/controllers/panel/blocks.controllers.ts",
  "src/controllers/ui/modal/modal.controllers.ts",
  "src/controllers/panel/component-editor.controllers.ts",
  "src/controllers/dragdrop/dragdrop.dom.ts",
  "src/controllers/panel/persistence-settings.controllers.ts",
  "src/controllers/panel/top-bar.controllers.ts",
  "src/controllers/panel/asset-library.controllers.ts",
  "src/controllers/panel/route-list.controllers.ts",
  "src/controllers/panel/navigation-list.controllers.ts",
  "src/controllers/ui/property-form/property-form.controllers.ts",
  "src/controllers/panel/theme-properties.controllers.ts",
  "src/controllers/panel/panel-list.base.ts",
  "src/controllers/panel/page-properties.controllers.ts",
  "src/controllers/panel/layout-editor.controllers.ts",
  "src/controllers/panel/panel-zone-rail.controllers.ts",
  "src/controllers/canvas/canvas-viewport.controllers.ts",
  "src/controllers/canvas/canvas-selection.controllers.ts",
  "src/controllers/canvas/canvas-resize.controllers.ts",
  "src/controllers/canvas/canvas-reorder.controllers.ts",
];

function relativeImport(fromFile) {
  const fromDir = path.dirname(fromFile);
  const to = path.join(root, "src/styles/inject-styles.ts");
  let rel = path.relative(fromDir, to).replace(/\\/g, "/");
  if (!rel.startsWith(".")) rel = `./${rel}`;
  return rel.replace(/\.ts$/, "");
}

for (const rel of targets) {
  const file = path.join(root, rel);
  let content = fs.readFileSync(file, "utf8");
  const before = content;

  content = content.replace(
    /import \{\nimport \{ ensureWebmodulesStyles \} from "[^"]+";\n/g,
    "import {\n",
  );

  content = content.replace(/const ((?:\w+_CSS)|CSS) = `[\s\S]*?`;\n\n/g, "");

  content = content.replace(
    /function ensure\w+Styles\(doc: Document\): void \{[\s\S]*?\n\}\n\n/g,
    "",
  );

  content = content.replace(
    /if \(!doc\.getElementById\("[^"]+"\)\) \{\s*const style = doc\.createElement\("style"\);[\s\S]*?\}\n\n/g,
    "",
  );

  content = content.replace(
    /ensure(?:Toolbar|Blocks|Modal|DragDrop|PageList)\w*Styles\(doc\)/g,
    "ensureWebmodulesStyles(doc)",
  );
  content = content.replace(/\bensureStyles\(doc\)/g, "ensureWebmodulesStyles(doc)");

  if (content.includes("ensureWebmodulesStyles")) {
    const imp = `import { ensureWebmodulesStyles } from "${relativeImport(file)}";`;
    if (!content.includes('from "../../styles/inject-styles"') && !content.includes(imp)) {
      const lines = content.split("\n");
      let lastImport = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith("import ")) lastImport = i;
      }
      lines.splice(lastImport + 1, 0, imp);
      content = lines.join("\n");
    }
  }

  const imports = content.match(/^import \{ ensureWebmodulesStyles \} from "[^"]+";\n/gm) ?? [];
  if (imports.length > 1) {
    content = content.replace(/^import \{ ensureWebmodulesStyles \} from "[^"]+";\n/gm, "");
    const lines = content.split("\n");
    let lastImport = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith("import ")) lastImport = i;
    }
    lines.splice(lastImport + 1, 0, imports[0].trimEnd());
    content = lines.join("\n");
  }

  if (content !== before) {
    fs.writeFileSync(file, content);
    console.log("Fixed", rel);
  }
}
