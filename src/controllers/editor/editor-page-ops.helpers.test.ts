import { describe, expect, it } from "vitest";
import type { ID } from "../../modules/common/index";
import {
  isInExclusiveEditMode,
  resolveEnterComponentEdit,
  resolveEnterLayoutEdit,
  resolveExitComponentEdit,
  resolveExitLayoutEdit,
} from "./editor-page-ops.helpers";

describe("editor-page-ops", () => {
  it("entering component edit clears layout edit", () => {
    const next = resolveEnterComponentEdit(
      { layoutEditMode: "lyt-1" as ID },
      "comp-1" as ID,
    );
    expect(next.componentEditMode).toBe("comp-1");
    expect(next.layoutEditMode).toBeUndefined();
  });

  it("entering layout edit clears component edit", () => {
    const next = resolveEnterLayoutEdit(
      { componentEditMode: "comp-1" as ID },
      "lyt-1" as ID,
    );
    expect(next.layoutEditMode).toBe("lyt-1");
    expect(next.componentEditMode).toBeUndefined();
  });

  it("exit helpers clear the active mode", () => {
    expect(
      resolveExitComponentEdit({ componentEditMode: "c" as ID }).componentEditMode,
    ).toBeUndefined();
    expect(
      resolveExitLayoutEdit({ layoutEditMode: "l" as ID }).layoutEditMode,
    ).toBeUndefined();
  });

  it("detects exclusive edit mode", () => {
    expect(isInExclusiveEditMode({})).toBe(false);
    expect(isInExclusiveEditMode({ componentEditMode: "c" as ID })).toBe(true);
  });
});
