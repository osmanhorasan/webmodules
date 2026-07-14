/**
 * @fileoverview Kullanıcı/proje CSS’ini canvas köküne scope eder (editör chrome koruması)
 * @module stylesheet/scope
 */

const PASSTHROUGH_AT = new Set([
  "keyframes",
  "-webkit-keyframes",
  "-moz-keyframes",
  "font-face",
  "import",
  "charset",
  "namespace",
  "property",
  "counter-style",
  "font-feature-values",
  "page",
]);

const NEST_AT = new Set([
  "media",
  "supports",
  "container",
  "layer",
  "document",
  "scope",
]);

function skipComment(css: string, i: number): number {
  if (css[i] !== "/" || css[i + 1] !== "*") return i;
  const end = css.indexOf("*/", i + 2);
  return end === -1 ? css.length : end + 2;
}

function skipString(css: string, i: number): number {
  const quote = css[i];
  if (quote !== '"' && quote !== "'") return i;
  i += 1;
  while (i < css.length) {
    if (css[i] === "\\") {
      i += 2;
      continue;
    }
    if (css[i] === quote) return i + 1;
    i += 1;
  }
  return css.length;
}

function readAtName(css: string, atIndex: number): string {
  let i = atIndex + 1;
  let name = "";
  while (i < css.length && /[a-zA-Z0-9_-]/.test(css[i]!)) {
    name += css[i];
    i += 1;
  }
  return name.toLowerCase();
}

function findBlockEnd(css: string, openBrace: number): number {
  let depth = 0;
  let i = openBrace;
  while (i < css.length) {
    if (css[i] === "/" && css[i + 1] === "*") {
      i = skipComment(css, i);
      continue;
    }
    if (css[i] === '"' || css[i] === "'") {
      i = skipString(css, i);
      continue;
    }
    if (css[i] === "{") depth += 1;
    else if (css[i] === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return css.length - 1;
}

/** Seçici listesini virgülle ayır (parantez/köşeli parantez dengeli) */
export function splitSelectors(selectorList: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;
  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i]!;
    if (ch === '"' || ch === "'") {
      const next = skipString(selectorList, i);
      current += selectorList.slice(i, next);
      i = next - 1;
      continue;
    }
    if (ch === "(" || ch === "[" ) depth += 1;
    else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

/**
 * Tek seçiciyi scope altına alır.
 * :root / html / body → scope; diğerleri → `${scope} ${sel}`
 */
export function scopeSelector(selector: string, scope: string): string {
  let sel = selector.trim();
  if (!sel) return sel;

  // :root → scope (kök değişkenleri canvas’a)
  sel = sel.replace(/(^|[\s>+~,(])(:root)\b/g, `$1${scope}`);

  // Tek başına html / body (ve kombinasyonları)
  const htmlBodyOnly =
    /^(?:html|body)(?:\s+(?:html|body))*(?:\s*:\S+)?$/i.test(sel) ||
    /^(?:html|body)$/i.test(sel);
  if (htmlBodyOnly) {
    return scope;
  }

  // `html something` / `body something` → scope something
  sel = sel
    .replace(/^(?:html|body)\s+/i, "")
    .replace(/\s+(?:html|body)\s+/gi, " ");

  // Universal
  if (sel === "*") {
    return `${scope}, ${scope} *`;
  }

  // Zaten scope ile başlıyorsa dokunma
  if (
    sel === scope ||
    sel.startsWith(`${scope} `) ||
    sel.startsWith(`${scope}.`) ||
    sel.startsWith(`${scope}:`) ||
    sel.startsWith(`${scope}[`)
  ) {
    return sel;
  }

  return `${scope} ${sel}`;
}

export function scopeSelectorList(selectorList: string, scope: string): string {
  return splitSelectors(selectorList)
    .map((s) => scopeSelector(s, scope))
    .filter(Boolean)
    .join(", ");
}

function scopeRuleBlock(body: string, scope: string): string {
  return scopeCssToSelector(body, scope);
}

/**
 * Kullanıcı CSS’ini verilen seçici altına scope eder.
 * @keyframes / @font-face / @import dokunulmaz; @media/@supports gövdesi recursive.
 */
export function scopeCssToSelector(css: string, scope: string): string {
  if (!css.trim() || !scope.trim()) return css;

  let out = "";
  let i = 0;

  while (i < css.length) {
    if (css[i] === "/" && css[i + 1] === "*") {
      const next = skipComment(css, i);
      out += css.slice(i, next);
      i = next;
      continue;
    }

    // Boşlukları koru ama @-rule / selector tespitinden önce atla
    if (/\s/.test(css[i]!)) {
      out += css[i];
      i += 1;
      continue;
    }

    if (css[i] === "@") {
      const atName = readAtName(css, i);
      const brace = css.indexOf("{", i);
      const semi = css.indexOf(";", i);

      // @import url(...); gibi bloksuz kurallar
      if (
        PASSTHROUGH_AT.has(atName) &&
        (brace === -1 || (semi !== -1 && semi < brace))
      ) {
        const end = semi === -1 ? css.length : semi + 1;
        out += css.slice(i, end);
        i = end;
        continue;
      }

      if (brace === -1) {
        out += css[i];
        i += 1;
        continue;
      }

      const end = findBlockEnd(css, brace);
      const prelude = css.slice(i, brace);
      const body = css.slice(brace + 1, end);

      if (PASSTHROUGH_AT.has(atName)) {
        out += `${prelude}{${body}}`;
      } else if (NEST_AT.has(atName) || atName.startsWith("media")) {
        out += `${prelude}{${scopeRuleBlock(body, scope)}}`;
      } else {
        // Bilinmeyen @-rule: içeriği de dene
        out += `${prelude}{${scopeRuleBlock(body, scope)}}`;
      }
      i = end + 1;
      continue;
    }

    // Normal kural: selectors { body }
    const brace = css.indexOf("{", i);
    if (brace === -1) {
      out += css.slice(i);
      break;
    }

    // Aradaki metin (whitespace)
    const ahead = css.slice(i, brace);
    if (!ahead.trim()) {
      out += ahead;
      i = brace;
      // fallthrough to handle { as unexpected — skip
      const end = findBlockEnd(css, brace);
      out += css.slice(brace, end + 1);
      i = end + 1;
      continue;
    }

    // Eğer ahead sadece whitespace değil ve @ değilse selector
    const end = findBlockEnd(css, brace);
    const selectors = css.slice(i, brace).trim();
    const body = css.slice(brace + 1, end);
    // Declarations-only check: selector olmalı
    if (selectors) {
      out += `${scopeSelectorList(selectors, scope)}{${body}}`;
    } else {
      out += css.slice(i, end + 1);
    }
    i = end + 1;
  }

  return out;
}
