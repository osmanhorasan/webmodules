import { describe, expect, it } from "vitest";
import { resolveProjectApiBaseUrl } from "./resolve-project-api.helpers";

describe("resolveProjectApiBaseUrl", () => {
  it("prefers project.api.baseUrl", () => {
    const url = resolveProjectApiBaseUrl({
      metadata: { name: "x", version: "1" },
      api: { baseUrl: "https://api.example.com/" },
      config: { apiBaseUrl: "https://config.example.com" },
    });
    expect(url).toBe("https://api.example.com");
  });

  it("falls back to config.apiBaseUrl", () => {
    const url = resolveProjectApiBaseUrl({
      metadata: { name: "x", version: "1" },
      config: { apiBaseUrl: "https://config.example.com/" },
    });
    expect(url).toBe("https://config.example.com");
  });

  it("returns empty when unset", () => {
    expect(
      resolveProjectApiBaseUrl({ metadata: { name: "x", version: "1" } }),
    ).toBe("");
  });
});
