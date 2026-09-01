import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: [
        "src/controllers/persistence/**/*.ts",
        "src/controllers/ui/style-controls/style-bind*.ts",
        "src/controllers/html/style-bind-runtime.helpers.ts",
        "src/controllers/extension/extension-integrity.helpers.ts",
        "src/controllers/extension/extension-content-visibility.helpers.ts",
        "src/controllers/extension/sha256.helpers.ts",
        "src/controllers/editor/editor-history.helpers.ts",
        "src/controllers/editor/editor-collection.helpers.ts",
        "src/controllers/editor/editor-project-ops.helpers.ts",
        "src/controllers/editor/editor-persistence.helpers.ts",
        "src/controllers/editor/editor-extension-ops.helpers.ts",
        "src/controllers/editor/editor-element-ops.helpers.ts",
        "src/controllers/editor/editor-canvas-ops.helpers.ts",
        "src/controllers/editor/editor-chrome.helpers.ts",
        "src/controllers/editor/editor-toolbar-modals.helpers.ts",
        "src/controllers/editor/editor-html-import.helpers.ts",
        "src/controllers/editor/editor-topbar-sync.helpers.ts",
        "src/controllers/editor/editor-edit-canvas.helpers.ts",
        "src/controllers/editor/editor-asset-picker.helpers.ts",
        "src/controllers/editor/editor-onboarding-gate.helpers.ts",
        "src/controllers/simulator/simulator-sandbox.helpers.ts",
      ],
      exclude: ["**/*.test.ts", "**/*.smoke.test.ts", "**/index.ts"],
      thresholds: {
        lines: 55,
        functions: 55,
        statements: 55,
        branches: 50,
      },
    },
  },
});
