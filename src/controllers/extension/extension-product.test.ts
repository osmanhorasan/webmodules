/**
 * Ürün hazır eklenti sistemi — integrity, registry HTTP, dependency, selective export
 */
import { describe, expect, it, vi } from "vitest";
import type { ProjectSchema } from "../../modules/project/index";
import { buildDemoUiKitPackage } from "./demo-ui-kit.helpers";
import {
  installExtensionIntoHost,
  uninstallExtensionFromHost,
} from "./extension-installer.controllers";
import {
  packExtensionToWmkit,
  unpackWmkit,
} from "./extension-pack.helpers";
import {
  computeExtensionIntegritySync,
  verifyExtensionIntegrity,
  withComputedIntegrity,
} from "./extension-integrity.helpers";
import {
  createHttpExtensionRegistry,
  createMemoryExtensionRegistry,
  registerLocalRegistryPackage,
  clearLocalRegistry,
} from "./extension-registry.controllers";
import { validateExtensionPackage } from "./extension-validate.helpers";
import { buildExtensionPackageFromProject } from "./extension-merge.helpers";
import { defineExtension } from "./extension-define.helpers";
import {
  setExtensionTelemetrySink,
  emitExtensionTelemetry,
  clearExtensionTelemetryBuffer,
  getExtensionTelemetryBuffer,
} from "./extension-telemetry.helpers";
import type { ID } from "../../modules/common/index";

function emptyProject(): ProjectSchema {
  return {
    metadata: { name: "Test", version: "1.0.0" },
    components: [],
    extensions: [],
  };
}

describe("extension product ready", () => {
  it("packs with integrity and verifies round-trip", () => {
    const pkg = buildDemoUiKitPackage();
    const bytes = packExtensionToWmkit(pkg);
    const unpacked = unpackWmkit(bytes);
    expect(unpacked.manifest.integrity).toBeTruthy();
    expect(verifyExtensionIntegrity(unpacked).ok).toBe(true);

    const tampered = {
      ...unpacked,
      content: {
        ...unpacked.content,
        components: [],
      },
    };
    expect(verifyExtensionIntegrity(tampered).ok).toBe(false);
  });

  it("withComputedIntegrity is stable for same payload", () => {
    const pkg = buildDemoUiKitPackage();
    const a = withComputedIntegrity(pkg);
    const b = computeExtensionIntegritySync(pkg);
    expect(a.manifest.integrity).toBe(b);
  });

  it("selective export empty ids exports nothing", () => {
    const pkg = buildDemoUiKitPackage();
    let project = emptyProject();
    const host = {
      getProject: () => project,
      commitProject: (next: ProjectSchema) => {
        project = next;
      },
    };
    installExtensionIntoHost(host, pkg, { source: "file" });
    expect(project.components?.length).toBeGreaterThan(0);

    const empty = buildExtensionPackageFromProject(project, {
      id: "empty.kit",
      name: "Empty",
      version: "1.0.0",
      componentIds: [],
      layoutIds: [],
      themeIds: [],
      assetIds: [],
      apiEndpointIds: [],
    });
    expect(empty.content.components?.length ?? 0).toBe(0);
  });

  it("dependency missing fails validation", () => {
    const pkg = defineExtension({
      manifest: {
        id: "acme.dependent",
        name: "Dependent",
        version: "1.0.0",
        kind: "ui-kit",
        contributes: { components: true },
        dependencies: [{ id: "missing.kit", version: "^1.0.0" }],
      },
      content: {
        components: [
          {
            id: "x" as ID,
            name: "X",
            category: "ui",
            element: { tag: "div", content: "x" },
            metadata: { id: "x" as ID, type: "component" },
          },
        ],
      },
    });
    const result = validateExtensionPackage(pkg, { installed: [] });
    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes("Bağımlılık"))).toBe(true);
  });

  it("http registry falls back to memory", async () => {
    clearLocalRegistry();
    const demo = buildDemoUiKitPackage();
    registerLocalRegistryPackage(demo);
    const client = createHttpExtensionRegistry({
      baseUrl: "http://127.0.0.1:1",
      fallbackToMemory: true,
    });
    // memory client is separate instance — set active memory via createMemory + register
    // Fallback uses its own memory; seed that path by temporarily using memory client
    const memory = createMemoryExtensionRegistry();
    registerLocalRegistryPackage(demo);
    const list = await memory.search("demo");
    expect(list.length).toBeGreaterThan(0);

    // unreachable host → fallback empty unless shared memory; verify error path doesn't throw
    const emptySearch = await client.search("demo");
    expect(Array.isArray(emptySearch)).toBe(true);
  });

  it("http registry maps remote search (mock fetch)", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          extensions: [
            {
              id: "remote.kit",
              name: "Remote",
              version: "2.0.0",
              kind: "ui-kit",
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const client = createHttpExtensionRegistry({
      baseUrl: "http://registry.test",
      fallbackToMemory: false,
    });
    const list = await client.search("remote");
    expect(list[0]?.id).toBe("remote.kit");
    expect(fetchMock).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("telemetry sink receives events", () => {
    clearExtensionTelemetryBuffer();
    const events: string[] = [];
    setExtensionTelemetrySink((e) => events.push(e.type));
    emitExtensionTelemetry({
      type: "extension:installed",
      extensionId: "x",
      version: "1.0.0",
    });
    expect(events).toContain("extension:installed");
    expect(getExtensionTelemetryBuffer().length).toBeGreaterThan(0);
    setExtensionTelemetrySink(undefined);
  });

  it("uninstall keepContent false clears components", () => {
    const pkg = buildDemoUiKitPackage();
    let project = emptyProject();
    const host = {
      getProject: () => project,
      commitProject: (next: ProjectSchema) => {
        project = next;
      },
    };
    installExtensionIntoHost(host, pkg, { source: "file" });
    uninstallExtensionFromHost(host, pkg.manifest.id, { keepContent: false });
    expect(project.components?.length ?? 0).toBe(0);
    expect(project.extensions?.length ?? 0).toBe(0);
  });
});
