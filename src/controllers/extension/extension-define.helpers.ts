/**
 * @fileoverview defineExtension — npm/host SDK girişi
 * @module extension/define
 */
import type {
  DefineExtensionInput,
  ExtensionPackage,
} from "../../modules/extension/index";

/** npm paketlerinden host Editor'a verilecek paket üretir */
export function defineExtension(input: DefineExtensionInput): ExtensionPackage {
  if (!input?.manifest) {
    throw new Error("defineExtension: manifest zorunlu");
  }
  return {
    manifest: input.manifest,
    content: input.content ?? {},
    activate: input.activate,
    deactivate: input.deactivate,
  };
}
