import { describe, expect, it, afterEach } from "vitest";
import {
  buildDefaultStyleBindOptions,
  openStyleBindPickerModal,
} from "./style-bind-picker.helpers";
import { ensureWebmodulesStyles } from "../../../styles/inject-styles";

describe("style-bind-picker", () => {
  afterEach(() => {
    document.body.replaceChildren();
    document.querySelector(".wm-modal-overlay")?.remove();
  });

  it("buildDefaultStyleBindOptions includes theme and api paths", () => {
    const options = buildDefaultStyleBindOptions(["price", "title"]);
    expect(options.some((o) => o.value === "theme.primary")).toBe(true);
    expect(options.some((o) => o.value === "api.price")).toBe(true);
    expect(options.some((o) => o.value === "api.title")).toBe(true);
  });

  it("openStyleBindPickerModal resolves selected bind key", async () => {
    ensureWebmodulesStyles(document);
    const host = document.createElement("div");
    document.body.appendChild(host);

    const promise = openStyleBindPickerModal({
      mountTarget: host,
      bindOptions: buildDefaultStyleBindOptions(),
      current: "",
    });

    const dialog = host.querySelector(".wm-modal-dialog");
    expect(dialog).toBeTruthy();

    const select = host.querySelector(".wm-modal-select") as HTMLSelectElement;
    expect(select).toBeTruthy();
    select.value = "theme.primary";
    select.dispatchEvent(new Event("change", { bubbles: true }));

    const confirm = host.querySelector(".wm-modal-btn-primary") as HTMLButtonElement;
    confirm.click();

    await expect(promise).resolves.toBe("theme.primary");
  });

  it("openStyleBindPickerModal resolves undefined when cleared", async () => {
    ensureWebmodulesStyles(document);
    const host = document.createElement("div");
    document.body.appendChild(host);

    const promise = openStyleBindPickerModal({
      mountTarget: host,
      bindOptions: buildDefaultStyleBindOptions(),
      current: "theme.primary",
    });

    const select = host.querySelector(".wm-modal-select") as HTMLSelectElement;
    select.value = "";
    select.dispatchEvent(new Event("change", { bubbles: true }));

    const confirm = host.querySelector(".wm-modal-btn-primary") as HTMLButtonElement;
    confirm.click();

    await expect(promise).resolves.toBeUndefined();
  });

  it("openStyleBindPickerModal resolves null on cancel", async () => {
    ensureWebmodulesStyles(document);
    const host = document.createElement("div");
    document.body.appendChild(host);

    const promise = openStyleBindPickerModal({
      mountTarget: host,
      bindOptions: buildDefaultStyleBindOptions(),
    });

    const cancel = host.querySelector(".wm-modal-btn:not(.wm-modal-btn-primary)") as HTMLButtonElement;
    cancel.click();

    await expect(promise).resolves.toBeNull();
  });
});
