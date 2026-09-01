/**
 * Dual-package load smoke: CJS require + ESM import.
 * DOM yokluğunda oluşan runtime hataları kabul; SyntaxError / ERR_REQUIRE_ESM fatal.
 */
import { createRequire } from "module";
import { spawnSync } from "child_process";
import path from "path";
import { pathToFileURL } from "url";

const root = process.cwd();
const cjsEntry = path.join(root, "dist", "cjs", "index.js");
const esmEntry = path.join(root, "dist", "esm", "index.js");

function fail(message) {
  console.error(message);
  process.exit(1);
}

function syntaxCheck(file) {
  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
  });
  if (result.status !== 0) {
    fail(`Syntax check failed for ${file}\n${result.stderr || result.stdout}`);
  }
}

function isAcceptableRuntimeError(error) {
  if (error instanceof SyntaxError) return false;
  const code = error?.code;
  if (
    code === "ERR_REQUIRE_ESM" ||
    code === "ERR_REQUIRE_ASYNC_MODULE" ||
    code === "ERR_MODULE_NOT_FOUND" ||
    code === "MODULE_NOT_FOUND"
  ) {
    return false;
  }
  const message = String(error?.message ?? error);
  return (
    /document is not defined/i.test(message) ||
    /window is not defined/i.test(message) ||
    /HTMLElement is not defined/i.test(message) ||
    /localStorage is not defined/i.test(message) ||
    /indexedDB is not defined/i.test(message) ||
    /navigator is not defined/i.test(message)
  );
}

syntaxCheck(cjsEntry);
syntaxCheck(esmEntry);

const require = createRequire(import.meta.url);
try {
  require(cjsEntry);
  console.log("CJS require: ok");
} catch (error) {
  if (!isAcceptableRuntimeError(error)) {
    fail(`CJS require failed: ${error?.stack || error}`);
  }
  console.log(`CJS require: loaded (runtime env skip: ${error.message})`);
}

try {
  await import(pathToFileURL(esmEntry).href);
  console.log("ESM import: ok");
} catch (error) {
  if (!isAcceptableRuntimeError(error)) {
    fail(`ESM import failed: ${error?.stack || error}`);
  }
  console.log(`ESM import: loaded (runtime env skip: ${error.message})`);
}

console.log("package-load-smoke passed");
