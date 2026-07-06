import { describe, expect, it } from "vitest";
import { LAYOUT_COLUMN_BLOCK_DEFINITIONS } from "./layout-column-blocks";

describe("LAYOUT_COLUMN_BLOCK_DEFINITIONS", () => {
  it("includes flex row templates", () => {
    const twoCol = LAYOUT_COLUMN_BLOCK_DEFINITIONS.find(
      (block) => block.id === "block-col-2-50-50",
    );
    expect(twoCol?.htmlTemplate?.attributes?.class).toBe("wm-row");
    expect(String(twoCol?.htmlTemplate?.attributes?.style)).toContain("display:flex");
    expect(twoCol?.htmlTemplate?.children?.length).toBe(2);
  });

  it("uses single row for one column", () => {
    const oneCol = LAYOUT_COLUMN_BLOCK_DEFINITIONS.find(
      (block) => block.id === "block-col-1",
    );
    expect(oneCol?.htmlTemplate?.tag).toBe("div");
    expect(oneCol?.htmlTemplate?.children?.length ?? 0).toBe(0);
  });
});
