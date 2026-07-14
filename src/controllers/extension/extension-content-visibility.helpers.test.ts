/**
 * @fileoverview Devre dışı eklenti içerik görünürlüğü
 */
import { describe, expect, it } from "vitest";
import {
  collectDisabledExtensionIds,
  filterOutDisabledExtensionContent,
  isOwnedByDisabledExtension,
} from "./extension-content-visibility.helpers";
import type { ProjectSchema } from "../../modules/project/index";

function projectWithExtensions(
  extensions: ProjectSchema["extensions"],
): ProjectSchema {
  return {
    id: "p1",
    name: "Test",
    version: "1.0.0",
    createdAt: 0,
    updatedAt: 0,
    pages: [],
    extensions,
  } as ProjectSchema;
}

describe("extension-content-visibility", () => {
  it("disabled eklenti id'lerini toplar", () => {
    const project = projectWithExtensions([
      {
        id: "kit-a",
        name: "A",
        version: "1.0.0",
        enabled: false,
        installedAt: 1,
      },
      {
        id: "kit-b",
        name: "B",
        version: "1.0.0",
        enabled: true,
        installedAt: 1,
      },
    ]);
    const disabled = collectDisabledExtensionIds(project);
    expect(disabled.has("kit-a")).toBe(true);
    expect(disabled.has("kit-b")).toBe(false);
  });

  it("devre dışı eklenti componentlerini filtreler, proje içeriğini bırakır", () => {
    const project = projectWithExtensions([
      {
        id: "kit-a",
        name: "A",
        version: "1.0.0",
        enabled: false,
        installedAt: 1,
      },
    ]);
    const items = [
      { id: "c1", name: "Proje", extensionId: undefined },
      { id: "c2", name: "Kit", extensionId: "kit-a" },
      { id: "c3", name: "Başka", extensionId: "kit-b" },
    ];
    const filtered = filterOutDisabledExtensionContent(items, project);
    expect(filtered.map((i) => i.id)).toEqual(["c1", "c3"]);
  });

  it("extensionId yoksa disabled saymaz", () => {
    const disabled = new Set(["kit-a"]);
    expect(isOwnedByDisabledExtension({ extensionId: undefined }, disabled)).toBe(
      false,
    );
    expect(isOwnedByDisabledExtension({ extensionId: "kit-a" }, disabled)).toBe(
      true,
    );
  });
});
