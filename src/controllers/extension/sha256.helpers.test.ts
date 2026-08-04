import { describe, expect, it } from "vitest";
import { sha256Hex, sha256DigestTagFromString } from "./sha256.helpers";

describe("sha256.helpers", () => {
  it("matches known empty digest", () => {
    // SHA-256("") =
    expect(sha256Hex(new Uint8Array())).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  it("tags digest with length", () => {
    const tag = sha256DigestTagFromString("abc");
    expect(tag.startsWith("sha256:")).toBe(true);
    expect(tag.endsWith(":3")).toBe(true);
  });
});
