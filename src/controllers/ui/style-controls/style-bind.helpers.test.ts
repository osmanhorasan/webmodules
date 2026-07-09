import { describe, expect, it } from "vitest";
import type { HTMLElementTypes } from "../../../modules/html/index";
import { HTMLElementControllers } from "../../html/html_element.controllers";
import {
  isStyleFieldBound,
  readStyleFieldBind,
  readStyleFieldBinds,
  writeStyleFieldBind,
} from "./style-bind.helpers";

describe("style-bind.helpers", () => {
  it("writes and reads per-property bind keys", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div");
    element = writeStyleFieldBind(element, "color", "api.theme.primary");
    expect(readStyleFieldBind(element, "color")).toBe("api.theme.primary");
    expect(readStyleFieldBinds(element)).toEqual({ color: "api.theme.primary" });
    expect(isStyleFieldBound(element, "color")).toBe(true);
  });

  it("removes bind key when cleared", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div");
    element = writeStyleFieldBind(element, "color", "api.foo");
    element = writeStyleFieldBind(element, "color", undefined);
    expect(readStyleFieldBind(element, "color")).toBeUndefined();
    expect(isStyleFieldBound(element, "color")).toBe(false);
  });

  it("stores multiple property binds", () => {
    let element: HTMLElementTypes = HTMLElementControllers.create("div");
    element = writeStyleFieldBind(element, "color", "api.primary");
    element = writeStyleFieldBind(element, "font-size", "api.bodySize");
    expect(readStyleFieldBinds(element)).toEqual({
      color: "api.primary",
      "font-size": "api.bodySize",
    });
  });
});
