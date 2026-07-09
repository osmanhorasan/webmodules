import { describe, expect, it, beforeEach, afterEach } from "vitest";
import {
  parseProjectJson,
  validateDatabaseConfig,
  getDefaultPersistencePreferences,
  savePersistencePreferences,
  loadPersistencePreferences,
  PERSISTENCE_PREFS_STORAGE_KEY,
} from "./project-persistence.helpers";

describe("project-persistence helpers", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("parseProjectJson accepts valid project", () => {
    const project = parseProjectJson(
      JSON.stringify({
        metadata: { name: "Demo", version: "1.0.0" },
        pages: [],
      }),
    );
    expect(project.metadata.name).toBe("Demo");
  });

  it("parseProjectJson rejects invalid JSON", () => {
    expect(() => parseProjectJson("{")).toThrow(/Geçersiz JSON/);
  });

  it("parseProjectJson rejects missing metadata.name", () => {
    expect(() => parseProjectJson(JSON.stringify({ metadata: {} }))).toThrow(
      /metadata\.name/,
    );
  });

  it("validateDatabaseConfig requires apiUrl only", () => {
    expect(validateDatabaseConfig(undefined)).toMatch(/eksik/);
    expect(
      validateDatabaseConfig({
        host: "",
        port: 5432,
        database: "",
        username: "",
        password: "",
        apiUrl: "",
      }),
    ).toMatch(/apiUrl/);
    expect(
      validateDatabaseConfig({
        host: "",
        port: 5432,
        database: "",
        username: "",
        password: "",
        apiUrl: "not-a-url",
      }),
    ).toMatch(/URL/);
    expect(
      validateDatabaseConfig({
        host: "localhost",
        port: 5432,
        database: "wm",
        username: "u",
        password: "",
        apiUrl: "http://localhost:3920",
      }),
    ).toBeNull();
  });

  it("persistence preferences round-trip", () => {
    const prefs = {
      ...getDefaultPersistencePreferences(),
      backend: "database" as const,
      database: {
        host: "localhost",
        port: 5432,
        database: "wm",
        username: "u",
        password: "p",
        apiUrl: "http://localhost:3920",
      },
    };
    savePersistencePreferences(prefs);
    expect(localStorage.getItem(PERSISTENCE_PREFS_STORAGE_KEY)).toBeTruthy();
    const loaded = loadPersistencePreferences();
    expect(loaded.backend).toBe("database");
    expect(loaded.database?.apiUrl).toBe("http://localhost:3920");
  });
});
