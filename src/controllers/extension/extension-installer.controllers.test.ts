import { describe, expect, it } from "vitest";
import type { ProjectSchema } from "../../modules/project/index";
import { buildDemoUiKitPackage } from "./demo-ui-kit.helpers";
import {
  installExtensionIntoHost,
  listInstalledExtensions,
  purgeOrphanExtensionsOnHost,
  uninstallExtensionFromHost,
} from "./extension-installer.controllers";
import {
  packExtensionToWmkit,
  unpackWmkit,
} from "./extension-pack.helpers";
import { validateExtensionPackage } from "./extension-validate.helpers";
import { defineExtension } from "./extension-define.helpers";
import { activateExtensionPackage, deactivateExtensionRuntime } from "./extension-context.helpers";
import { createMemoryExtensionRegistry, registerLocalRegistryPackage } from "./extension-registry.controllers";

function emptyProject(): ProjectSchema {
  return {
    metadata: { name: "Test", version: "1.0.0" },
    components: [],
    extensions: [],
  };
}

describe("extension installer + pack", () => {
  it("validates and installs demo ui kit", () => {
    const pkg = buildDemoUiKitPackage();
    const validation = validateExtensionPackage(pkg);
    expect(validation.ok).toBe(true);

    let project = emptyProject();
    const host = {
      getProject: () => project,
      commitProject: (next: ProjectSchema) => {
        project = next;
      },
    };

    const result = installExtensionIntoHost(host, pkg, { source: "file" });
    expect(result.ok).toBe(true);
    expect(listInstalledExtensions(project)).toHaveLength(1);
    expect(project.components?.length).toBe(2);
    expect(project.components?.[0]?.extensionId).toBe(pkg.manifest.id);
    expect(String(project.components?.[0]?.id)).toMatch(/^ext:webmodules\.demo-ui-kit:/);

    const removed = uninstallExtensionFromHost(host, pkg.manifest.id);
    expect(removed.ok).toBe(true);
    expect(project.components?.length).toBe(0);
    expect(listInstalledExtensions(project)).toHaveLength(0);
  });

  it("round-trips .wmkit pack/unpack", () => {
    const pkg = buildDemoUiKitPackage();
    const bytes = packExtensionToWmkit(pkg);
    const restored = unpackWmkit(bytes);
    expect(restored.manifest.id).toBe(pkg.manifest.id);
    expect(restored.content.components?.length).toBe(2);
  });

  it("skips conflicts by default on second install", () => {
    const pkg = buildDemoUiKitPackage();
    let project = emptyProject();
    const host = {
      getProject: () => project,
      commitProject: (next: ProjectSchema) => {
        project = next;
      },
    };
    installExtensionIntoHost(host, pkg, { conflict: "skip" });
    const second = installExtensionIntoHost(host, pkg, {
      conflict: "skip",
      allowUpdate: true,
    });
    expect(second.ok).toBe(true);
    expect(second.skippedIds.length).toBeGreaterThan(0);
    expect(project.components?.length).toBe(2);
  });

  it("keepContent detaches provenance; purge only removes true orphans", () => {
    const pkg = buildDemoUiKitPackage();
    let project = emptyProject();
    const host = {
      getProject: () => project,
      commitProject: (next: ProjectSchema) => {
        project = next;
      },
    };
    installExtensionIntoHost(host, pkg, { source: "file" });
    uninstallExtensionFromHost(host, pkg.manifest.id, { keepContent: true });
    expect(project.components?.length).toBeGreaterThan(0);
    expect(project.components?.every((c) => !c.extensionId)).toBe(true);
    expect(purgeOrphanExtensionsOnHost(host).changed).toBe(false);

    // Simüle: eski bug — listeden düşmüş ama provenance duruyor
    project = {
      ...project,
      components: (project.components ?? []).map((c) => ({
        ...c,
        extensionId: pkg.manifest.id,
      })),
    };
    expect(purgeOrphanExtensionsOnHost(host).changed).toBe(true);
    expect(project.components?.length ?? 0).toBe(0);
  });

  it("uninstall removes components even when only extensionId remains", () => {
    const pkg = buildDemoUiKitPackage();
    let project = emptyProject();
    const host = {
      getProject: () => project,
      commitProject: (next: ProjectSchema) => {
        project = next;
      },
    };
    installExtensionIntoHost(host, pkg, { source: "file" });
    // Simüle: ownedIds kaybolmuş ama provenance duruyor
    project = {
      ...project,
      extensions: (project.extensions ?? []).map((e) =>
        e.id === pkg.manifest.id
          ? { ...e, ownedIds: { components: [] } }
          : e,
      ),
    };
    expect(project.components?.every((c) => c.extensionId === pkg.manifest.id)).toBe(
      true,
    );
    const removed = uninstallExtensionFromHost(host, pkg.manifest.id, {
      keepContent: false,
    });
    expect(removed.ok).toBe(true);
    expect(project.components?.length ?? 0).toBe(0);
  });

  it("activates plugin runtime via defineExtension", async () => {
    let activated = false;
    const pkg = defineExtension({
      manifest: {
        id: "acme.plugin",
        name: "Acme Plugin",
        version: "1.0.0",
        kind: "plugin",
        contributes: { hooks: true },
        permissions: ["hooks"],
      },
      content: {},
      activate(ctx) {
        activated = true;
        ctx.notify("hi");
      },
    });

    await activateExtensionPackage(pkg, {
      getTheme: () => null,
      on: () => () => undefined,
    });
    expect(activated).toBe(true);
    await deactivateExtensionRuntime(pkg.manifest.id);
  });

  it("memory registry serves demo kit", async () => {
    const pkg = buildDemoUiKitPackage();
    registerLocalRegistryPackage(pkg);
    const client = createMemoryExtensionRegistry();
    // re-register on fresh client catalog — use shared memory via registerLocal
    registerLocalRegistryPackage(pkg);
    const found = await client.search("demo");
    expect(found.some((e) => e.id === pkg.manifest.id)).toBe(true);
    const buf = await client.download(pkg.manifest.id);
    expect(buf.byteLength).toBeGreaterThan(20);
  });
});
