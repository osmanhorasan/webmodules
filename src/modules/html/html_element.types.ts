export type HTMLElementTypes<
  T extends keyof HTMLElementTagNameMap = keyof HTMLElementTagNameMap,
> = {
  readonly tag: T;
  readonly attributes?: Partial<
    HTMLElementTagNameMap[T] & Record<string, unknown>
  >;
  readonly content?: string;
  readonly children?: readonly HTMLElementTypes[];
};
