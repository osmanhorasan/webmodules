import fs from "fs";
import path from "path";

const root = process.cwd();

function writeType(dir, type) {
  const target = path.join(root, dir);
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(
    path.join(target, "package.json"),
    `${JSON.stringify({ type }, null, 2)}\n`,
  );
}

writeType("dist/esm", "module");
writeType("dist/cjs", "commonjs");
console.log("Wrote dist/esm and dist/cjs package.json module types");
