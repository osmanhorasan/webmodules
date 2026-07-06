/**
 * @fileoverview Canvas önizlemede @media (genişlik) kurallarını @container'a çevirir
 * @module stylesheet/viewport
 */

const WIDTH_CONTAINER_FEATURE =
  /^\(\s*(?:(?:min-|max-)?(?:width|height|inline-size|block-size)\s*:|(?:width|height|inline-size|block-size)\s*(?:>=|<=|<|>)\s*)[^)]+\)$/i;

function normalizeMediaPrelude(prelude: string): string {
  return prelude
    .trim()
    .replace(/^only\s+/i, "")
    .replace(/^(?:screen|all)\s+and\s+/i, "")
    .trim();
}

function splitTopLevelConditions(condition: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;

  for (let i = 0; i < condition.length; i += 1) {
    const ch = condition[i];
    if (ch === "(") {
      depth += 1;
      current += ch;
      continue;
    }
    if (ch === ")") {
      depth -= 1;
      current += ch;
      continue;
    }
    if (depth === 0) {
      const rest = condition.slice(i);
      const junction = rest.match(/^\s+(?:and|or)\s+/i);
      if (junction) {
        if (current.trim()) parts.push(current.trim());
        current = "";
        i += junction[0].length - 1;
        continue;
      }
    }
    current += ch;
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

function canConvertMediaPreludeToContainer(prelude: string): boolean {
  const normalized = normalizeMediaPrelude(prelude);
  if (!normalized) return false;
  const parts = splitTopLevelConditions(normalized);
  if (!parts.length) return false;
  return parts.every((part) => WIDTH_CONTAINER_FEATURE.test(part.trim()));
}

function parseAtRuleBlock(
  css: string,
  start: number,
  name: string,
): { end: number; prelude: string; body: string } | null {
  const marker = `@${name}`;
  if (!css.slice(start, start + marker.length).toLowerCase().startsWith(marker.toLowerCase())) {
    return null;
  }

  let i = start + marker.length;
  while (i < css.length && /\s/.test(css[i])) i += 1;

  const preludeStart = i;
  while (i < css.length && css[i] !== "{") i += 1;
  if (css[i] !== "{") return null;

  const prelude = css.slice(preludeStart, i).trim();
  let depth = 1;
  const bodyStart = i + 1;
  i += 1;

  while (i < css.length && depth > 0) {
    if (css[i] === "{") depth += 1;
    else if (css[i] === "}") depth -= 1;
    i += 1;
  }

  if (depth !== 0) return null;

  return {
    end: i,
    prelude,
    body: css.slice(bodyStart, i - 1),
  };
}

/**
 * Canvas viewport çerçevesi genişliğine göre responsive kuralların çalışması için
 * yalnızca genişlik/yükseklik odaklı @media bloklarını @container'a dönüştürür.
 */
export function transformViewportMediaQueriesForCanvas(css: string): string {
  let result = "";
  let pos = 0;

  while (pos < css.length) {
    const idx = css.indexOf("@media", pos);
    if (idx === -1) {
      result += css.slice(pos);
      break;
    }

    result += css.slice(pos, idx);
    const block = parseAtRuleBlock(css, idx, "media");
    if (!block) {
      result += "@media";
      pos = idx + 6;
      continue;
    }

    const transformedBody = transformViewportMediaQueriesForCanvas(block.body);
    if (canConvertMediaPreludeToContainer(block.prelude)) {
      const condition = normalizeMediaPrelude(block.prelude);
      result += `@container ${condition} {${transformedBody}}`;
    } else {
      result += `@media ${block.prelude} {${transformedBody}}`;
    }

    pos = block.end;
  }

  return result;
}
