/**
 * @fileoverview Web editör yapılandırma ve durum tip tanımları.
 * @module editor
 *
 * Ne iş yapar?
 * Editörün başlangıç ayarlarını (`EditorConfig`) ve çalışma anı durumunu (`EditorState`) tanımlar.
 *
 * Nerede kullanılır?
 * - `controllers/editor/editor.controllers.ts` — aynı tipler şu an dosya içinde de tanımlı;
 *   bu dosya modül düzeyinde paylaşım için ayrılmış referans tip kaynağıdır.
 */
import { ID, Timestamp } from "../common/core.types";
import { ProjectSchema } from "../project/project.types";

export interface EditorConfig {
  readonly container?: HTMLElement | string;
  readonly project?: ProjectSchema;
  readonly enableHistory?: boolean;
  readonly enableDragDrop?: boolean;
  readonly autoSave?: boolean;
  readonly autoSaveInterval?: number;
  readonly apiBaseUrl?: string;
  readonly enableValidation?: boolean;
  readonly enableFactory?: boolean;
}

export interface EditorState {
  readonly currentPage?: ID;
  readonly selectedElement?: ID;
  readonly isDirty: boolean;
  readonly lastSaved?: Timestamp;
}
