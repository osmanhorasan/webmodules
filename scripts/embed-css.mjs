import fs from "fs";
import path from "path";

const cssPath = path.join(process.cwd(), "src", "styles", "webmodules.css");
const outPath = path.join(process.cwd(), "src", "styles", "webmodules.css.generated.ts");

const css = fs.readFileSync(cssPath, "utf8");
const ts = `/** Otomatik üretilir — scripts/embed-css.mjs */\nexport const WEBMODULES_CSS = ${JSON.stringify(css)};\n`;

fs.writeFileSync(outPath, ts);
console.log(`Embedded ${css.length} bytes -> ${path.relative(process.cwd(), outPath)}`);
