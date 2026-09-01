import type { Page } from "@playwright/test";

export async function waitForEditorBoot(page: Page): Promise<void> {
  await page.waitForSelector("[data-wm-topbar]", { state: "visible" });
}

export async function activatePanel(page: Page, panelId: string): Promise<void> {
  await page.locator(`[data-panel-id="${panelId}"]`).click();
  await page
    .locator(`[data-wm-panel="${panelId}"].wm-zone-rail-panel`)
    .waitFor({ state: "visible" });
}

export async function panelToolbarAction(
  page: Page,
  panelId: string,
  action: string,
  options?: { customAction?: boolean },
): Promise<void> {
  await activatePanel(page, panelId);
  const attr = options?.customAction ? "data-action-id" : "data-action";
  const button = page.locator(
    `[data-wm-panel-toolbar="${panelId}"] [${attr}="${action}"]`,
  );
  await button.waitFor({ state: "visible" });
  await button.click();
}

export async function submitModal(page: Page): Promise<void> {
  const modal = page.locator(".wm-modal-root");
  await modal.waitFor({ state: "visible" });
  await modal
    .locator(".wm-modal-btn-primary, .wm-modal-btn-danger, button:has-text('Oluştur')")
    .first()
    .click();
}

export async function fillModalField(
  page: Page,
  name: string,
  value: string,
): Promise<void> {
  const field = page.locator(`#wm-modal-${name}`);
  await field.waitFor({ state: "visible" });
  await field.fill(value);
}
