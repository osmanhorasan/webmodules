/**
 * @fileoverview Genel amaçlı modal form tip tanımları
 * @module modal
 */
export type ModalFieldType =
  | "string"
  | "number"
  | "boolean"
  | "textarea"
  | "select"
  | "creatable-select"
  | "path"
  | "asset"
  | "reference";

export interface ModalFieldOption {
  readonly label: string;
  readonly value: string | number | boolean;
}

export interface ModalField {
  readonly name: string;
  readonly label: string;
  readonly type: ModalFieldType;
  readonly required?: boolean;
  readonly placeholder?: string;
  readonly defaultValue?: unknown;
  readonly options?: readonly ModalFieldOption[];
  readonly description?: string;
  readonly emptyOptionLabel?: string;
  readonly createOptionLabel?: string;
  readonly readOnly?: boolean;
  readonly hidden?: boolean;
}

export type ModalMode = "create" | "edit" | "delete" | "custom";

export interface ModalConfig {
  readonly id?: string;
  readonly mode?: ModalMode;
  readonly title: string;
  readonly description?: string;
  readonly fields: readonly ModalField[];
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly destructive?: boolean;
}

export interface ModalSubmitResult<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly values: T;
  readonly mode: ModalMode;
}

export type ModalSubmitHandler<T extends Record<string, unknown> = Record<string, unknown>> = (
  result: ModalSubmitResult<T>,
) => void | Promise<void>;

/**
 * Kaynak alan değişince hedef alanları doldurur.
 * Kullanıcı hedefi elle düzenlediyse üzerine yazmaz.
 */
export interface ModalFieldSync {
  readonly source: string;
  readonly targets: Readonly<
    Record<string, (sourceValue: string, values: Record<string, string>) => string>
  >;
  /**
   * true (varsayılan): modal açılınca bir kez uygular (oluşturma).
   * false: yalnızca kaynak alan değişince uygular (düzenleme — mevcut slug/route korunur).
   */
  readonly applyOnOpen?: boolean;
}

export interface ModalOpenOptions<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly config: ModalConfig;
  readonly initialValues?: Partial<T>;
  readonly onSubmit: ModalSubmitHandler<T>;
  readonly onCancel?: () => void;
  readonly mountTarget?: HTMLElement | string;
  readonly fieldSync?: ModalFieldSync;
}

export interface ModalHandle {
  readonly close: () => void;
  readonly element: HTMLElement;
}
