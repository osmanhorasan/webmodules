/**
 * @fileoverview Builder type definitions
 * @module builder
 */

import type { ProjectSchema } from "../project/index";
import type { ValidationResult } from "../validation/index";

export interface BuildResult {
  readonly project: ProjectSchema;
  readonly validation: ValidationResult;
}
