/**
 * @fileoverview Kod editörü HTML/JSON formatlama
 * @module panel/code-editor-format
 */
import { html as beautifyHtml } from "js-beautify";
import type { CodeEditorFormat } from "../editor/code-editor.helpers";

export type FormatCodeEditorResult =
  | { readonly ok: true; readonly content: string }
  | { readonly ok: false; readonly error: string };

const HTML_BEAUTIFY_OPTIONS = {
  indent_size: 2,
  indent_char: " ",
  wrap_line_length: 120,
  wrap_attributes: "auto" as const,
  wrap_attributes_indent_size: 2,
  preserve_newlines: true,
  max_preserve_newlines: 2,
  indent_inner_html: true,
  indent_scripts: "normal" as const,
  end_with_newline: true,
  extra_liners: [] as string[],
  unformatted: ["code", "pre", "textarea"],
};

const FORMAT_ROOT_TAG = "wm-format-root";

function stripFormatRootWrapper(formatted: string): string {
  const open = new RegExp(`^<${FORMAT_ROOT_TAG}>\\s*`, "i");
  const close = new RegExp(`\\s*</${FORMAT_ROOT_TAG}>\\s*$`, "i");
  return formatted.replace(open, "").replace(close, "").trimEnd();
}

function tryBeautifyHtml(source: string): string | null {
  try {
    return beautifyHtml(source, HTML_BEAUTIFY_OPTIONS);
  } catch {
    return null;
  }
}

function formatHtml(source: string): string | null {
  const direct = tryBeautifyHtml(source);
  if (direct !== null) return direct;

  const wrapped = `<${FORMAT_ROOT_TAG}>\n${source}\n</${FORMAT_ROOT_TAG}>`;
  const wrappedResult = tryBeautifyHtml(wrapped);
  if (wrappedResult === null) return null;

  return stripFormatRootWrapper(wrappedResult);
}

function tryParseJson(source: string): unknown {
  return JSON.parse(source);
}

function formatJson(source: string): string | null {
  try {
    const parsed = tryParseJson(source);
    return JSON.stringify(parsed, null, 2);
  } catch {
    try {
      const withoutTrailingCommas = source.replace(/,\s*([}\]])/g, "$1");
      const parsed = tryParseJson(withoutTrailingCommas);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return null;
    }
  }
}

export function formatCodeEditorContent(
  source: string,
  language: CodeEditorFormat,
): FormatCodeEditorResult {
  const trimmed = source.trim();
  if (!trimmed) {
    return { ok: false, error: "Formatlanacak kod yok." };
  }

  if (language === "json") {
    const formatted = formatJson(trimmed);
    if (formatted === null) {
      return {
        ok: false,
        error: "JSON formatlanamadı — geçerli sözdizimi gerekir.",
      };
    }
    return { ok: true, content: formatted };
  }

  const formatted = formatHtml(trimmed);
  if (formatted === null) {
    return { ok: false, error: "HTML formatlanamadı." };
  }
  return { ok: true, content: formatted };
}
