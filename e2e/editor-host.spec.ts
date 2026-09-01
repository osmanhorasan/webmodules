import { expect, test } from "@playwright/test";
import {
  fillModalField,
  panelToolbarAction,
  submitModal,
  waitForEditorBoot,
} from "./helpers";

test.describe("Editor host contract", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  });

  test("boots top bar and destroys cleanly", async ({ page }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);
    await expect(page.locator(".wm-top-bar")).toBeVisible();

    await page.evaluate(() => {
      window.__wm?.editor.destroy();
      window.__wm = undefined;
    });

    await expect(page.locator("#wm")).toBeEmpty();
  });

  test("adds a page via layers toolbar modal", async ({ page }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);

    await panelToolbarAction(page, "layers", "add");
    await expect(page.locator(".wm-modal-root")).toBeVisible();
    await fillModalField(page, "title", "Hakkımızda");
    await submitModal(page);

    await expect(page.locator(".wm-modal-root")).toHaveCount(0);
    const pages = await page.evaluate(() => {
      return window.__wm?.editor.exportProject().pages?.length ?? 0;
    });
    expect(pages).toBeGreaterThanOrEqual(2);
  });

  test("blocks HTML import when CSS contains @tailwind", async ({ page }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);

    await panelToolbarAction(page, "components", "import-html", {
      customAction: true,
    });
    await fillModalField(page, "name", "Tailwind Deneme");
    await fillModalField(
      page,
      "html",
      '<section class="p-4"><h1>Test</h1></section>',
    );
    await fillModalField(page, "css", "@tailwind base;");
    await submitModal(page);

    const count = await page.evaluate(() => {
      return window.__wm?.editor.getProject().components?.length ?? 0;
    });
    expect(count).toBe(1);
  });

  test("enters and exits layout edit mode", async ({ page }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);

    await page.evaluate(() => {
      window.__wm?.editor.enterLayoutEditMode("layout-1");
    });
    const inEdit = await page.evaluate(() => {
      return window.__wm?.editor.getState().layoutEditMode;
    });
    expect(inEdit).toBe("layout-1");
    await expect(page.locator(".wm-top-bar-layout-banner")).toContainText("İskelet");

    await page.evaluate(() => {
      window.__wm?.editor.exitLayoutEditMode();
    });
    const mode = await page.evaluate(() => {
      return window.__wm?.editor.getState().layoutEditMode;
    });
    expect(mode).toBeUndefined();
  });

  test("enters and exits component edit mode", async ({ page }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);

    await page.evaluate(() => {
      window.__wm?.editor.enterComponentEditMode("comp-1");
    });
    const inEdit = await page.evaluate(() => {
      return window.__wm?.editor.getState().componentEditMode;
    });
    expect(inEdit).toBe("comp-1");

    await page.evaluate(() => {
      window.__wm?.editor.exitComponentEditMode();
    });
    const after = await page.evaluate(() => {
      return window.__wm?.editor.getState().componentEditMode;
    });
    expect(after).toBeUndefined();
  });

  test("triggers asset upload toolbar without crashing", async ({ page }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);

    await panelToolbarAction(page, "assets", "add");
    await expect(page.locator("[data-wm-topbar]")).toBeVisible();
  });

  test("shows onboarding wizard for empty project", async ({ page }) => {
    await page.goto("/?scenario=onboarding");
    await expect(page.locator(".wm-onboarding-root")).toBeVisible();
  });

  test("top bar save does not throw", async ({ page }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);

    const saveBtn = page.locator('.wm-top-bar-actions button[title*="Kaydet"]');
    await expect(saveBtn.first()).toBeVisible();
    await saveBtn.first().click();

    const dirty = await page.evaluate(() => {
      return window.__wm?.editor.getState().isDirty;
    });
    expect(typeof dirty).toBe("boolean");
  });

  test("persists project to localStorage via PersistenceController", async ({
    page,
  }) => {
    await page.goto("/?scenario=default");
    await waitForEditorBoot(page);

    const saved = await page.evaluate(async () => {
      const persistence = window.__wm?.persistence;
      if (!persistence) return false;
      const project = window.__wm!.editor.exportProject();
      await persistence.saveLocal(project, "wm-e2e-test");
      const loaded = await persistence.loadLocalHydrated("wm-e2e-test");
      return loaded?.metadata.name === project.metadata.name;
    });

    expect(saved).toBe(true);
  });
});
