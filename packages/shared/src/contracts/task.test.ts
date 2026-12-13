import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  TaskCreateSchema,
  TaskListResponseSchema,
  TaskResponseSchema,
  TaskUpdateSchema,
} from "./task.js";

describe("Task shared contracts", () => {
  it("applies default status and priority on TaskCreateSchema", () => {
    const parsed = TaskCreateSchema.parse({
      title: "Configure Turborepo remote cache",
      description: "Verify build and lint outputs across packages",
    });

    assert.equal(parsed.title, "Configure Turborepo remote cache");
    assert.equal(parsed.status, "todo");
    assert.equal(parsed.priority, "medium");
  });

  it("rejects empty task titles", () => {
    const result = TaskCreateSchema.safeParse({
      title: "   ",
    });

    assert.equal(result.success, false);
  });

  it("validates partial updates in TaskUpdateSchema", () => {
    const parsed = TaskUpdateSchema.parse({
      status: "done",
    });

    assert.equal(parsed.status, "done");
    assert.equal(parsed.title, undefined);
  });

  it("validates TaskResponseSchema and TaskListResponseSchema", () => {
    const sampleTask = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      title: "Ship Alembic migration",
      description: null,
      status: "in_progress",
      priority: "high",
      created_at: "2026-12-13T10:00:00Z",
      updated_at: "2026-12-13T10:05:00Z",
    };

    const task = TaskResponseSchema.parse(sampleTask);
    const list = TaskListResponseSchema.parse({
      items: [task],
      total: 1,
    });

    assert.equal(list.total, 1);
    assert.equal(list.items[0]?.id, sampleTask.id);
  });
});