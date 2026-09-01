import { describe, expect, it } from "vitest";
import { resolveSimulatorSandboxTokens } from "./simulator-sandbox.helpers";

describe("resolveSimulatorSandboxTokens", () => {
  it("includes same-origin by default", () => {
    expect(resolveSimulatorSandboxTokens(false)).toContain("allow-same-origin");
  });

  it("omits same-origin in strict isolation mode", () => {
    expect(resolveSimulatorSandboxTokens(true)).not.toContain("allow-same-origin");
    expect(resolveSimulatorSandboxTokens(true)).toContain("allow-scripts");
  });
});
