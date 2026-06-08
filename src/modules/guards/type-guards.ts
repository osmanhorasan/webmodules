/**
 * @fileoverview Type guard functions
 * @module guards
 */

import type { HTMLElementTypes } from "../html/index";
import type { Component } from "../component/index";
import type { Page } from "../page/index";
import type { Asset } from "../asset/index";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isHTMLElement(value: unknown): value is HTMLElementTypes {
  return isObject(value) && typeof value.tag === "string";
}

export function isComponent(value: unknown): value is Component {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    isHTMLElement(value.element)
  );
}

export function isPage(value: unknown): value is Page {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.title === "string" &&
    typeof value.route === "string"
  );
}

export function isAsset(value: unknown): value is Asset {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.type === "string" &&
    typeof value.path === "string"
  );
}
