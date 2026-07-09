/**
 * @fileoverview Central UI strings — English
 * @module i18n/messages.en
 */
import type { Messages } from "./messages.tr";

export const messagesEn: Messages = {
  empty: {
    canvasTitle: "Page is empty",
    canvasDescription:
      "Drag blocks from the left panel or use quick add to get started.",
    inspectorTitle: "Nothing selected",
    inspectorDescription: "Select an element on the canvas to edit its properties.",
    inspectorPageSettings: "Page settings",
  },
  toast: {
    saved: "Project saved",
    saveFailed: "Save failed",
    saveFailedDetail: (reason: string) => `Save failed: ${reason}`,
    exportedJson: "JSON exported",
    exportedZip: "Site ZIP downloaded",
    exportedZipLive: "Site ZIP (live data) downloaded",
    exportedZipLiveSummary: (
      pageCount: number,
      assetCount: number,
      endpointCount: number,
    ) =>
      `Site ZIP (live data) — ${pageCount} pages, ${assetCount} media, ${endpointCount} API endpoints`,
    exportedZipSummary: (pageCount: number, assetCount: number) =>
      `Site ZIP — ${pageCount} pages, ${assetCount} media`,
    exportFailed: "Export failed",
    exportFailedDetail: (reason: string) => `Export failed: ${reason}`,
    exportPartial: (skipped: number) =>
      `${skipped} page(s) could not be rendered and were skipped in the ZIP`,
    imported: "Project imported",
    importFailed: "Import failed",
    importFailedDetail: (reason: string) => `Import failed: ${reason}`,
    importInvalidSchema: "Invalid project JSON — metadata.name is required",
    dbLoadFailed: "Could not load project from database",
    dbLoadFailedDetail: (reason: string) => `Database load failed: ${reason}`,
    dbLoaded: "Project loaded from database",
    previewFailed: "Could not generate preview HTML",
    validationFailed: (count: number) => `Validation failed (${count} error(s))`,
    deleted: "Item deleted",
    copied: "Copied to clipboard",
    pasted: "Pasted",
    duplicated: "Item duplicated",
    schemaLoaded: (count: number) => `${count} field(s) loaded`,
    apiTestOk: (status: number, ms: number) => `API test OK (${status}, ${ms}ms)`,
    apiTestFail: "API test failed",
  },
  shortcuts: {
    title: "Keyboard shortcuts",
  },
  topBar: {
    save: "Save (Ctrl+S)",
    undo: "Undo (Ctrl+Z)",
    redo: "Redo (Ctrl+Y)",
    export: "Export",
    import: "Import",
    preview: "Preview",
    settings: "Settings",
    codeEditor: "Code editor",
    publish: "Publish",
    unpublish: "Unpublish",
    pageSelect: "Select page",
    viewportWidth: "Preview width",
    exportJson: "JSON project",
    exportZip: "Site ZIP",
    exportZipPublished: "Site ZIP (published only)",
    exportZipLive: "Site ZIP (live data)",
    statusDirty: "Unsaved",
    statusCurrent: "Up to date",
    statusJustSaved: "Saved just now",
    statusMinutesAgo: (minutes: number) => `Saved ${minutes} min ago`,
    statusHoursAgo: (hours: number) => `Saved ${hours} h ago`,
  },
  locale: {
    label: "Language",
    tr: "Türkçe",
    en: "English",
  },
  stylePanel: {
    empty: "Select an element to edit styles.",
    breakpointAria: "Style breakpoint",
    breakpointOverrideHint: "Custom styles saved for this breakpoint",
    breakpointBaseHint: "Base style layer for all screen sizes",
    breakpointMobileHint: "Edit mobile style overrides",
    breakpointTabletHint: "Edit tablet style overrides",
    resetField: "Reset",
    modifiedField: "Customized on this layer",
    modifiedSection: "This section has customized fields",
    uniformSpacing: "All sides",
    individualSpacing: "Per side",
  },
};
