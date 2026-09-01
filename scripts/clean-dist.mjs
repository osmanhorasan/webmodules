import fs from "fs";
import path from "path";

const dist = path.join(process.cwd(), "dist");
fs.rmSync(dist, { recursive: true, force: true });
console.log("Removed dist/");
