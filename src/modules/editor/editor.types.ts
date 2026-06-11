/**
 * @fileoverview Web editör yapılandırma ve durum tip tanımları.
 * @module editor
 */
import { ID, Timestamp } from "../common/core.types";
import type {
  EditorPanelInput,
  EditorPanelState,
  EditorPanelsConfig,
} from "../panel/panel.types";
import { ProjectSchema } from "../project/project.types";

export interface EditorConfig {
  /** Editörün ana kapsayıcısı (root shell); sayfa render hedefi değildir */
  readonly container?: HTMLElement | string;
  readonly project?: ProjectSchema;
  readonly panels?: EditorPanelsConfig | readonly EditorPanelInput[];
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
  readonly panels?: EditorPanelState;
}
