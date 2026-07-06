/**
 * @fileoverview CodeMirror 6 tabanlı kod editörü kurulumu
 * @module panel/codemirror-editor
 */
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightSpecialChars,
  type ViewUpdate,
} from "@codemirror/view";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  syntaxHighlighting,
  HighlightStyle,
} from "@codemirror/language";
import { html } from "@codemirror/lang-html";
import { json } from "@codemirror/lang-json";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { tags as t } from "@lezer/highlight";
import type { CodeEditorFormat } from "../editor/code-editor.helpers";
import { formatCodeEditorContent } from "./code-editor-format.helpers";

export type CodeMirrorLanguage = CodeEditorFormat;

export interface WmCodeMirrorHandle {
  readonly view: EditorView;
  setLanguage(language: CodeMirrorLanguage): void;
  setReadOnly(readOnly: boolean): void;
  getDoc(): string;
  setDoc(content: string): void;
  format(language: CodeMirrorLanguage): string | null;
  focus(): void;
  destroy(): void;
}

export interface WmCodeMirrorViewOptions {
  readonly parent: HTMLElement;
  readonly language: CodeMirrorLanguage;
  readonly initialDoc?: string;
  readonly readOnly?: boolean;
  readonly onChange?: () => void;
  readonly onFormat?: () => void;
}

const wmSyntaxColors = HighlightStyle.define([
  { tag: t.tagName, color: "#0550ae", fontWeight: "500" },
  { tag: t.angleBracket, color: "#57606a" },
  { tag: t.attributeName, color: "#116329" },
  { tag: t.attributeValue, color: "#953800" },
  { tag: t.string, color: "#953800" },
  { tag: t.number, color: "#0550ae" },
  { tag: t.bool, color: "#0550ae" },
  { tag: t.null, color: "#8250df" },
  { tag: t.propertyName, color: "#116329" },
  { tag: t.comment, color: "#6e7781", fontStyle: "italic" },
  { tag: t.keyword, color: "#cf222e" },
  { tag: t.operator, color: "#57606a" },
  { tag: t.punctuation, color: "#57606a" },
  { tag: t.meta, color: "#8250df" },
]);

function languageExtension(language: CodeMirrorLanguage): Extension {
  return language === "json"
    ? json()
    : html({ autoCloseTags: true, matchClosingTags: true });
}

function buildEditorTheme(): Extension {
  return EditorView.theme(
    {
      "&": {
        height: "100%",
        backgroundColor: "var(--wm-color-bg)",
        color: "var(--wm-color-text)",
      },
      ".cm-scroller": {
        fontFamily:
          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
        fontSize: "13px",
        lineHeight: "1.55",
      },
      ".cm-gutters": {
        backgroundColor:
          "color-mix(in srgb, var(--wm-color-surface) 88%, var(--wm-color-border))",
        color: "var(--wm-color-text-muted)",
        borderRight: "1px solid var(--wm-color-border)",
      },
      ".cm-activeLineGutter": {
        backgroundColor:
          "color-mix(in srgb, var(--wm-color-primary) 8%, transparent)",
      },
      ".cm-activeLine": {
        backgroundColor:
          "color-mix(in srgb, var(--wm-color-primary) 6%, transparent)",
      },
      ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {
        backgroundColor:
          "color-mix(in srgb, var(--wm-color-primary) 22%, transparent) !important",
      },
      ".cm-cursor": {
        borderLeftColor: "var(--wm-color-primary)",
      },
      ".cm-foldPlaceholder": {
        backgroundColor:
          "color-mix(in srgb, var(--wm-color-border) 40%, transparent)",
        border: "none",
        color: "var(--wm-color-text-muted)",
      },
      "&.cm-focused": {
        outline: "none",
      },
    },
    { dark: false },
  );
}

function buildExtensions(
  languageCompartment: Compartment,
  readOnlyCompartment: Compartment,
  language: CodeMirrorLanguage,
  readOnly: boolean,
  onChange?: () => void,
  onFormat?: () => void,
): Extension[] {
  const formatKeymap: Extension[] = onFormat
    ? [
        keymap.of([
          {
            key: "Shift-Alt-f",
            run: () => {
              onFormat();
              return true;
            },
          },
          {
            key: "Mod-Shift-i",
            run: () => {
              onFormat();
              return true;
            },
          },
        ]),
      ]
    : [];

  return [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightActiveLine(),
    highlightSpecialChars(),
    history(),
    foldGutter(),
    drawSelection(),
    dropCursor(),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    rectangularSelection(),
    crosshairCursor(),
    syntaxHighlighting(wmSyntaxColors),
    buildEditorTheme(),
    EditorView.lineWrapping,
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...historyKeymap,
      ...foldKeymap,
      indentWithTab,
    ]),
    languageCompartment.of(languageExtension(language)),
    readOnlyCompartment.of(EditorState.readOnly.of(readOnly)),
    EditorView.updateListener.of((update: ViewUpdate) => {
      if (update.docChanged) {
        onChange?.();
      }
    }),
    ...formatKeymap,
  ];
}

export function createWmCodeMirrorView(
  options: WmCodeMirrorViewOptions,
): WmCodeMirrorHandle {
  const languageCompartment = new Compartment();
  const readOnlyCompartment = new Compartment();

  const view = new EditorView({
    state: EditorState.create({
      doc: options.initialDoc ?? "",
      extensions: buildExtensions(
        languageCompartment,
        readOnlyCompartment,
        options.language,
        options.readOnly ?? false,
        options.onChange,
        options.onFormat,
      ),
    }),
    parent: options.parent,
  });

  return {
    view,
    setLanguage(language) {
      view.dispatch({
        effects: languageCompartment.reconfigure(languageExtension(language)),
      });
    },
    setReadOnly(readOnly) {
      view.dispatch({
        effects: readOnlyCompartment.reconfigure(EditorState.readOnly.of(readOnly)),
      });
    },
    getDoc() {
      return view.state.doc.toString();
    },
    setDoc(content) {
      const current = view.state.doc.toString();
      if (current === content) return;
      view.dispatch({
        changes: {
          from: 0,
          to: view.state.doc.length,
          insert: content,
        },
      });
    },
    format(language) {
      const source = view.state.doc.toString();
      const result = formatCodeEditorContent(source, language);
      return result.ok ? result.content : null;
    },
    focus() {
      view.focus();
    },
    destroy() {
      view.destroy();
    },
  };
}
