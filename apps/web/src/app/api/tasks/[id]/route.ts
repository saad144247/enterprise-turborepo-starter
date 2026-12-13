import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureTasksTable, getPool } from "@/lib/db";

const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  description: z.string().trim().nullable().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
});

function parseTaskId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureTasksTable();
    const { id: rawId } = await context.params;
    const taskId = parseTaskId(rawId);
    if (!taskId) {
      return NextResponse.json({ detail: "Invalid task ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { detail: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const updates: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (parsed.data.title !== undefined) {
      updates.push(`title = $${idx++}`);
      values.push(parsed.data.title);
    }
    if (parsed.data.description !== undefined) {
      updates.push(`description = $${idx++}`);
      values.push(parsed.data.description);
    }
    if (parsed.data.priority !== undefined) {
      updates.push(`priority = $${idx++}`);
      values.push(parsed.data.priority);
    }
    if (parsed.data.status !== undefined) {
      updates.push(`status = $${idx++}`);
      values.push(parsed.data.status);
    }

    updates.push(`updated_at = NOW()`);
    values.push(taskId);

    const pool = getPool();
    const result = await pool.query(
      `UPDATE tasks SET ${updates.join(", ")} WHERE id = $${idx}
       RETURNING id, title, description, priority, status, created_at, updated_at`,
      values
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ detail: "Task not found" }, { status: 404 });
    }

    return NextResponse.json(result.rows[0], { status: 200 });
  } catch (err) {
    console.error("PATCH /api/tasks/[id] error:", err);
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : "Failed to update task" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureTasksTable();
    const { id: rawId } = await context.params;
    const taskId = parseTaskId(rawId);
    if (!taskId) {
      return NextResponse.json({ detail: "Invalid task ID" }, { status: 400 });
    }

    const pool = getPool();
    const result = await pool.query(
      "DELETE FROM tasks WHERE id = $1 RETURNING id",
      [taskId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ detail: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id: taskId }, { status: 200 });
  } catch (err) {
    console.error("DELETE /api/tasks/[id] error:", err);
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : "Failed to delete task" },
      { status: 500 }
    );
  }
}