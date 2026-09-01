/**
 * Public barrel sözleşmesi — host API'si ve named export listesi.
 * Yeni sembol eklemek serbest; kaldırmak 2.x'te yasak (CI snapshot kırılır).
 */
import { describe, expect, it } from "vitest";
import * as api from "./index";

const HOST_CONTRACT = [
  "Editor",
  "PersistenceController",
  "defineExtension",
] as const;

describe("public barrel exports", () => {
  it("exposes the host contract", () => {
    expect(api.Editor).toBeTypeOf("function");
    expect(api.defineExtension).toBeTypeOf("function");
    expect(api.PersistenceController).toBeTruthy();
    for (const name of HOST_CONTRACT) {
      expect(api).toHaveProperty(name);
    }
  });

  it("keeps named export keys stable", () => {
    expect(Object.keys(api).sort()).toMatchSnapshot();
  });
});
