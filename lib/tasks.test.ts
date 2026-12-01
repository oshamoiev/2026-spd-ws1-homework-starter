import { beforeEach, describe, expect, it } from "vitest";
import { openDb } from "./db";
import { createTask, listTasks, moveTask, RuleViolation } from "./tasks";
import type { DatabaseSync } from "node:sqlite";

let db: DatabaseSync;
beforeEach(() => {
  db = openDb(":memory:");
});

describe("tasks", () => {
  it("creates a task in todo", () => {
    const t = createTask(db, { title: "Write the team agreement", estimateHours: 2 });
    expect(t.status).toBe("todo");
    expect(listTasks(db)).toHaveLength(1);
  });

  it("rejects an empty title", () => {
    expect(() => createTask(db, { title: "  " })).toThrow(RuleViolation);
  });

  it("follows todo → doing → done and keeps done final", () => {
    const t = createTask(db, { title: "Add a hook" });
    moveTask(db, t.id, "doing");
    moveTask(db, t.id, "done");
    expect(() => moveTask(db, t.id, "todo")).toThrow(RuleViolation);
  });

  it("does not skip doing", () => {
    const t = createTask(db, { title: "Path rule" });
    expect(() => moveTask(db, t.id, "done")).toThrow(RuleViolation);
  });
});

describe("estimateHours (TASK-7: whole hours 1..40)", () => {
  const message = "estimateHours must be a whole number 1..40";
  // The type says number; the API passes whatever JSON the client sent.
  const create = (estimateHours: unknown) => createTask(db, { title: "Estimate", estimateHours: estimateHours as number });

  it("accepts the boundaries 1 and 40", () => {
    expect(create(1).estimateHours).toBe(1);
    expect(create(40).estimateHours).toBe(40);
  });

  it.each([0, 41])("rejects %s", (value) => {
    expect(() => create(value)).toThrow(message);
  });

  it("rejects a fractional number", () => {
    expect(() => create(1.5)).toThrow(message);
  });

  it("rejects a numeric string", () => {
    expect(() => create("3")).toThrow(message);
  });

  it("rejects a non-numeric string with a RuleViolation, not a database error", () => {
    expect(() => create("abc")).toThrow(RuleViolation);
    expect(() => create("abc")).toThrow(message);
  });

  it("stores nothing when the estimate is rejected", () => {
    for (const value of [0, 41, 1.5, "3", "abc"]) expect(() => create(value)).toThrow(RuleViolation);
    expect(listTasks(db)).toHaveLength(0);
  });

  it("creates a task without an estimate, stored as null", () => {
    expect(createTask(db, { title: "No estimate" }).estimateHours).toBeNull();
  });
});
