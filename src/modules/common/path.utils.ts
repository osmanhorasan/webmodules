/**
 * @fileoverview Path utility functions
 * @module types/path
 */

import type { Path } from "./core.types";

export function asPath(path: string): Path {
  return path as Path;
}
