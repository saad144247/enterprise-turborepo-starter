import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureTasksTable, getPool } from "@/lib/db";

const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  description: z.string().trim().optional().nullable(),
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
  status: z.enum(["todo", "in_progress", "done"]).optional().default("todo"),
});

export async function GET() {
  try {
    await ensureTasksTable();
    const pool = getPool();
    const result = await pool.query(
      "SELECT id, title, description, priority, status, created_at, updated_at FROM tasks ORDER BY id DESC"
    );
    return NextResponse.json(
      { items: result.rows, total: result.rowCount ?? result.rows.length },
      { status: 200 }
    );
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : "Failed to load tasks" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureTasksTable();
    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { detail: parsed.error.issues[0]?.message || "Invalid task payload" },
        { status: 400 }
      );
    }

    const { title, description, priority, status } = parsed.data;
    const pool = getPool();
    const result = await pool.query(
      `INSERT INTO tasks (title, description, priority, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, description, priority, status, created_at, updated_at`,
      [title, description && description.length > 0 ? description : null, priority, status]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : "Failed to create task" },
      { status: 500 }
    );
  }
}