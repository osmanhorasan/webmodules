/**
 * @fileoverview Block panel editör yapılandırma tipleri
 * @module block/config
 */
import type { ID } from "../common/index";
import type { Component } from "../component/index";
import type { ElementCategory } from "../element/index";
import type { HTMLElementTypes } from "../html/index";

/** Global blok girişi — doğrudan HTML içerik ile */
export interface BlockManagerBlockInput {
  readonly id: ID;
  readonly label: string;
  readonly category: ElementCategory;
  /** Sayfaya eklenecek HTML şablonu */
  readonly content: HTMLElementTypes;
  readonly icon?: string;
  readonly paletteOrder?: number;
  readonly enabled?: boolean;
  readonly description?: string;
  /** Plugin contribute bloğu → eklenti kimliği */
  readonly extensionId?: string;
}

/**
 * Bloklar yalnızca `project` içinden gelmek zorunda değildir.
 */
export interface EditorBlockManagerConfig {
  /** false ise palette mount edilmez */
  readonly enabled?: boolean;
  /** Hedef panel id (varsayılan: "palette") */
  readonly panelId?: ID;
  /** Özel mount noktası */
  readonly container?: HTMLElement | string;
  /** Built-in HTML primitives (div, button, …) — varsayılan: true */
  readonly includeBuiltins?: boolean;
  /** project.components palette'e dahil et — varsayılan: true */
  readonly includeProjectComponents?: boolean;
  /** Global HTML blokları (project dışı) */
  readonly blocks?: readonly BlockManagerBlockInput[];
  /** Global component şablonları (project dışı) */
  readonly components?: readonly Component[];
}

/** @deprecated EditorBlockManagerConfig kullanın — geriye dönük panel ayarları */
export interface EditorBlocksConfig {
  readonly enabled?: boolean;
  readonly panelId?: ID;
  readonly container?: HTMLElement | string;
  readonly includeBuiltins?: boolean;
}
