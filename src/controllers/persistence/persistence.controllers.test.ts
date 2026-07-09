import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { PersistenceController } from "./persistence.controllers";

describe("PersistenceController", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("defaults to localStorage backend", () => {
    const prefs = PersistenceController.getDefaultPreferences();
    expect(prefs.backend).toBe("localStorage");
  });

  it("parseJson and serializeProject round-trip", () => {
    const project = {
      metadata: { name: "Demo", version: "1.0.0" },
      pages: [],
    };
    const text = PersistenceController.serializeProject(project);
    const parsed = PersistenceController.parseJson(text);
    expect(parsed.metadata.name).toBe("Demo");
  });

  it("saveLocal and loadLocal round-trip", async () => {
    const project = {
      metadata: { name: "Local", version: "1.0.0" },
      pages: [],
    };
    await PersistenceController.saveLocal(project, "wm-test-project");
    const loaded = PersistenceController.loadLocal("wm-test-project");
    expect(loaded?.metadata.name).toBe("Local");
  });

  it("validateApiConfig requires apiUrl", () => {
    expect(
      PersistenceController.validateApiConfig({
        host: "",
        port: 5432,
        database: "",
        username: "",
        password: "",
        apiUrl: "",
      }),
    ).toMatch(/apiUrl/);
  });
});
