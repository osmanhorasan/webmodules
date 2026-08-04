/**
 * Fix UTF-8 Turkish mojibake in editor.controllers.ts
 * (UTF-8 bytes misinterpreted as Latin-1/Windows-1252)
 */
import fs from "fs";
import path from "path";

const target = path.resolve(
  "src/controllers/editor/editor.controllers.ts",
);

let s = fs.readFileSync(target, "utf8");

const pairs = [
  ["â€”", "—"],
  ["â€“", "–"],
  ["â€œ", '"'],
  ["â€", '"'],
  ["â€˜", "'"],
  ["â€™", "'"],
  ["â†’", "→"],
  ["Ä±", "ı"],
  ["ÄŸ", "ğ"],
  ["Äž", "Ğ"],
  ["Ä°", "İ"],
  ["ÅŸ", "ş"],
  ["Åž", "Ş"],
  ["Ã¼", "ü"],
  ["Ãœ", "Ü"],
  ["Ã¶", "ö"],
  ["Ã–", "Ö"],
  ["Ã§", "ç"],
  ["Ã‡", "Ç"],
  ["Ã¡", "á"],
  ["Ã©", "é"],
  ["Ã³", "ó"],
];

let replaced = 0;
for (const [from, to] of pairs) {
  const n = s.split(from).length - 1;
  if (n > 0) {
    replaced += n;
    s = s.split(from).join(to);
  }
}

fs.writeFileSync(target, s, "utf8");

const remaining = (
  s.match(/Ä±|Ã¼|Ã¶|ÅŸ|Ã§|ÄŸ|Ã‡|Ã–|Ãœ|Ä°|Åž|Äž|â€|â†/g) || []
).length;

console.log(`Replaced ${replaced} sequences; remaining suspicious: ${remaining}`);
console.log(s.split("\n").slice(0, 8).join("\n"));
