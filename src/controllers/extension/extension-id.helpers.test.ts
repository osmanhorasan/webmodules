import { describe, expect, it } from "vitest";
import {
  isNamespacedExtensionId,
  namespacedExtensionEntityId,
  parseNamespacedExtensionId,
  sanitizeExtensionId,
} from "./extension-id.helpers";

describe("extension-id helpers", () => {
  it("sanitizes manifest ids", () => {
    expect(sanitizeExtensionId("Acme.Dashboard Kit!")).toBe("acme.dashboard-kit");
  });

  it("builds stable namespaced ids", () => {
    const id = namespacedExtensionEntityId("acme.kit", "card-1");
    expect(id).toBe("ext:acme.kit:card-1");
    expect(isNamespacedExtensionId(id)).toBe(true);
    expect(parseNamespacedExtensionId(id)).toEqual({
      manifestId: "acme.kit",
      localId: "card-1",
    });
  });
});
