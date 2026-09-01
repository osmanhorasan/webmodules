import { describe, expect, it } from "vitest";
import type { ProjectSchema } from "../../modules/project/index";
import {
  canRedoHistory,
  canUndoHistory,
  cloneProjectSnapshot,
  createHistoryBuffer,
  pushHistorySnapshot,
  redoHistory,
  resetHistory,
  undoHistory,
} from "./editor-history.helpers";

function project(name: string): ProjectSchema {
  return { metadata: { name, version: "1.0.0" }, pages: [] };
}

describe("editor-history", () => {
  it("clones snapshots without sharing references", () => {
    const original = project("A");
    const copy = cloneProjectSnapshot(original);
    expect(copy).toEqual(original);
    expect(copy).not.toBe(original);
    expect(copy.metadata).not.toBe(original.metadata);
  });

  it("pushes, undoes and redoes", () => {
    let buffer = createHistoryBuffer();
    buffer = pushHistorySnapshot(buffer, project("one"), true);
    buffer = pushHistorySnapshot(buffer, project("two"), true);
    expect(canUndoHistory(true, buffer.index)).toBe(true);
    expect(canRedoHistory(true, buffer)).toBe(false);

    const undone = undoHistory(buffer, true);
    expect(undone?.project.metadata.name).toBe("one");
    expect(canRedoHistory(true, undone!.buffer)).toBe(true);

    const redone = redoHistory(undone!.buffer, true);
    expect(redone?.project.metadata.name).toBe("two");
  });

  it("resetHistory starts a fresh stack", () => {
    const buffer = resetHistory(project("fresh"));
    expect(buffer.index).toBe(0);
    expect(buffer.stack).toHaveLength(1);
    expect(canUndoHistory(true, buffer.index)).toBe(false);
  });

  it("ignores pushes when history is disabled", () => {
    const buffer = pushHistorySnapshot(createHistoryBuffer(), project("x"), false);
    expect(buffer.stack).toHaveLength(0);
    expect(undoHistory(buffer, false)).toBeNull();
  });
});
