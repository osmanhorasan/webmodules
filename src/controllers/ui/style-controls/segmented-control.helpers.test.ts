import { describe, expect, it, vi } from "vitest";
import { createSegmentedControl } from "./segmented-control.helpers";

describe("createSegmentedControl", () => {
  it("reads and writes selected value", () => {
    const doc = document.implementation.createHTMLDocument("");
    const onChange = vi.fn();
    const control = createSegmentedControl({
      doc,
      name: "direction",
      ariaLabel: "Direction",
      options: [
        { value: "row", label: "Row", icon: "→" },
        { value: "column", label: "Column", icon: "↓" },
      ],
      value: "row",
      onChange,
    });

    doc.body.appendChild(control.root);
    expect(control.readValue()).toBe("row");

    const columnBtn = control.root.querySelector(
      '[data-value="column"]',
    ) as HTMLButtonElement;
    columnBtn.click();
    expect(onChange).toHaveBeenCalledWith("column");
    expect(control.readValue()).toBe("column");
    expect(columnBtn.classList.contains("is-active")).toBe(true);
  });

  it("clears value when allowEmpty and same option clicked", () => {
    const doc = document.implementation.createHTMLDocument("");
    const onChange = vi.fn();
    const control = createSegmentedControl({
      doc,
      name: "align",
      ariaLabel: "Align",
      allowEmpty: true,
      options: [{ value: "center", label: "Center", icon: "C" }],
      value: "center",
      onChange,
    });

    const btn = control.root.querySelector("button") as HTMLButtonElement;
    btn.click();
    expect(onChange).toHaveBeenCalledWith("");
    expect(control.readValue()).toBe("");
  });
});
