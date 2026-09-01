/**
 * @fileoverview Editor yardımcılarının ihtiyaç duyduğu dar host yüzeyi.
 * Editor sınıfı bunu karşılar; helper'lar somut Editor'a bağlanmaz.
 */
import type { EditorState } from "./editor.types";
import type { ProjectSchema } from "../project/project.types";

export interface EditorHost {
  getProject(): Readonly<ProjectSchema>;
  commitProject(project: ProjectSchema): void;
  emit(type: string, data?: unknown): void;
  getState(): Readonly<EditorState>;
}
