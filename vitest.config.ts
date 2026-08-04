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
