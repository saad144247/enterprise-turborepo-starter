import { NextRequest, NextResponse } from "next/server";
import { TaskCreateSchema } from "@repo/shared";
import { insertTaskRecord, queryAllTasks } from "@/lib/db";

export async function GET() {
  try {
    const items = await queryAllTasks();
    return NextResponse.json({ items, total: items.length });
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    return NextResponse.json({ items: [], total: 0 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = TaskCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ detail: parsed.error.issues[0]?.message || "Invalid task payload" }, { status: 400 });
    }
    await insertTaskRecord({
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      priority: parsed.data.priority,
      status: parsed.data.status,
    });
    const items = await queryAllTasks();
    const created = items[0] || { id: 1, title: parsed.data.title, description: parsed.data.description ?? null, priority: parsed.data.priority, status: parsed.data.status, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
    return NextResponse.json({ detail: "Failed to create task" }, { status: 500 });
  }
}
