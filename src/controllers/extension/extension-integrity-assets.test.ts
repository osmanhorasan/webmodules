/**
 * data-URL asset’li .wmkit integrity round-trip
 */
import { describe, expect, it } from "vitest";
import type { ID } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { Component } from "../../modules/component/index";
import {
  packExtensionToWmkit,
  unpackWmkit,
} from "./extension-pack.helpers";
import {
  computeExtensionIntegritySync,
  verifyExtensionIntegrity,
} from "./extension-integrity.helpers";
import { validateExtensionPackage } from "./extension-validate.helpers";
import { buildDemoUiKitPackage } from "./demo-ui-kit.helpers";

function styleAssetWithDataUrl(): Asset {
  const css =
    "html{font-family:sans-serif}button.btn{color:red;padding:8px}".repeat(40);
  const dataUrl = `data:text/css;base64,${btoa(css)}`;
  return {
    id: "asset-style-test" as ID,
    name: "test.css",
    type: "style",
    path: "assets/asset-style-test" as Asset["path"],
    url: dataUrl,
    size: css.length,
    mimeType: "text/css",
    metadata: { applyGlobally: true, format: "css" },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function sampleComponent(): Component {
  return {
    id: "comp-btn" as ID,
    name: "Btn",
    category: "form",
    group: "BUTTON",
    element: { tag: "button", content: "Ok" },
    metadata: { id: "comp-btn" as ID, type: "component" },
  };
}

describe("wmkit integrity with style assets", () => {
  it("round-trips data-URL style asset integrity", () => {
    const pkg = {
      manifest: {
        id: "test.style-kit",
        name: "Style Kit",
        version: "1.0.0",
        kind: "ui-kit" as const,
        contributes: { components: true, assets: true },
      },
      content: {
        components: [sampleComponent()],
        assets: [styleAssetWithDataUrl()],
      },
    };
    const bytes = packExtensionToWmkit(pkg);
    const unpacked = unpackWmkit(bytes);
    expect(unpacked.manifest.integrity).toBeTruthy();
    expect(verifyExtensionIntegrity(unpacked).ok).toBe(true);
    expect(unpacked.content?.assets?.[0]?.url?.startsWith("data:")).toBe(true);

    // Re-pack same unpack keeps integrity algorithm stable
    const again = unpackWmkit(packExtensionToWmkit(unpacked));
    expect(again.manifest.integrity).toBe(unpacked.manifest.integrity);
    expect(verifyExtensionIntegrity(again).ok).toBe(true);
  });

  it("percent-encoded data URL matches base64 after pack", () => {
    const css = ".x{color:blue}";
    const percent = `data:text/css,${encodeURIComponent(css)}`;
    const pkg = {
      manifest: {
        id: "test.pct",
        name: "Pct",
        version: "1.0.0",
        kind: "ui-kit" as const,
        contributes: { assets: true },
      },
      content: {
        assets: [
          {
            id: "a1" as ID,
            name: "a.css",
            type: "style" as const,
            path: "assets/a1" as Asset["path"],
            url: percent,
            mimeType: "text/css",
          },
        ],
      },
    };
    const unpacked = unpackWmkit(packExtensionToWmkit(pkg));
    expect(verifyExtensionIntegrity(unpacked).ok).toBe(true);
  });

  it("stale integrity is warning not hard error", () => {
    const demo = buildDemoUiKitPackage();
    const sealed = {
      ...demo,
      manifest: {
        ...demo.manifest,
        integrity: "sha256-fnv1a:deadbeef:1",
      },
    };
    const soft = validateExtensionPackage(sealed);
    expect(soft.ok).toBe(true);
    expect(soft.warnings.some((w) => w.includes("integrity"))).toBe(true);

    const hard = validateExtensionPackage(sealed, { requireIntegrity: true });
    expect(hard.ok).toBe(false);
  });

  it("demo kit still round-trips", () => {
    const bytes = packExtensionToWmkit(buildDemoUiKitPackage());
    const unpacked = unpackWmkit(bytes);
    expect(verifyExtensionIntegrity(unpacked).ok).toBe(true);
    expect(computeExtensionIntegritySync(unpacked)).toBe(
      unpacked.manifest.integrity,
    );
  });
});
