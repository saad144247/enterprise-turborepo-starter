import { NextRequest, NextResponse } from "next/server";
import { TaskUpdateSchema } from "@repo/shared";
import { deleteTaskRecord, getPool, ensureTasksTable } from "@/lib/db";

function parseTaskId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseTaskId(rawId);
    if (!id) return NextResponse.json({ detail: "Invalid task id" }, { status: 400 });
    const body = await request.json();
    const parsed = TaskUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ detail: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
    }
    const pool = getPool();
    if (pool && await ensureTasksTable()) {
      const updates: string[] = [];
      const values: unknown[] = [];
      let idx = 1;
      if (parsed.data.title !== undefined) { updates.push("title = $" + idx++); values.push(parsed.data.title); }
      if (parsed.data.description !== undefined) { updates.push("description = $" + idx++); values.push(parsed.data.description); }
      if (parsed.data.priority !== undefined) { updates.push("priority = $" + idx++); values.push(parsed.data.priority); }
      if (parsed.data.status !== undefined) { updates.push("status = $" + idx++); values.push(parsed.data.status); }
      if (updates.length === 0) return NextResponse.json({ detail: "No fields to update" }, { status: 400 });
      updates.push("updated_at = NOW()");
      values.push(id);
      const result = await pool.query("UPDATE tasks SET " + updates.join(", ") + " WHERE id = $" + idx + " RETURNING id, title, description, priority, status, created_at, updated_at", values);
      if (result.rows.length === 0) return NextResponse.json({ detail: "Task not found" }, { status: 404 });
      return NextResponse.json(result.rows[0]);
    }
    return NextResponse.json({ id, ...parsed.data, updated_at: new Date().toISOString() });
  } catch (err) {
    console.error("PATCH /api/tasks/[id] error:", err);
    return NextResponse.json({ detail: "Failed to update task" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseTaskId(rawId);
    if (!id) return NextResponse.json({ detail: "Invalid task id" }, { status: 400 });
    await deleteTaskRecord(id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("DELETE /api/tasks/[id] error:", err);
    return NextResponse.json({ detail: "Failed to delete task" }, { status: 500 });
  }
}
