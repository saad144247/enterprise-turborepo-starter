"use server";

import { revalidatePath } from "next/cache";
import {
  TaskCreateSchema,
  TaskUpdateSchema,
  type TaskListResponse,
  type TaskPriority,
  type TaskResponse,
  type TaskStatus,
} from "@repo/shared";
import {
  deleteTaskRecord,
  insertTaskRecord,
  queryAllTasks,
  updateTaskStatusRecord,
  type FallbackTask,
} from "@/lib/db";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function toIsoString(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function mapRowToTask(row: FallbackTask): TaskResponse {
  return {
    id: String(row.id),
    title: row.title,
    description: row.description ?? null,
    priority: row.priority,
    status: row.status,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  } as TaskResponse;
}

export async function listTasksAction(): Promise<TaskListResponse> {
  try {
    const rows = await queryAllTasks();
    const items = rows.map(mapRowToTask);
    return { items, total: items.length };
  } catch (error) {
    console.error("listTasksAction error:", error);
    return { items: [], total: 0 };
  }
}

export async function createTaskAction(formData: FormData): Promise<ActionResult> {
  const rawTitle = formData.get("title");
  const rawDescription = formData.get("description");
  const rawStatus = formData.get("status");
  const rawPriority = formData.get("priority");

  const parsedInput = TaskCreateSchema.safeParse({
    title: typeof rawTitle === "string" ? rawTitle : "",
    description:
      typeof rawDescription === "string" && rawDescription.trim().length > 0
        ? rawDescription
        : null,
    status: typeof rawStatus === "string" ? rawStatus : "todo",
    priority: typeof rawPriority === "string" ? rawPriority : "medium",
  });

  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0];
    return {
      ok: false,
      error: firstIssue ? firstIssue.message : "Invalid task input.",
    };
  }

  try {
    await insertTaskRecord({
      title: parsedInput.data.title,
      description: parsedInput.data.description ?? null,
      priority: parsedInput.data.priority,
      status: parsedInput.data.status,
    });

    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    console.error("createTaskAction error:", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? `Task save error: ${error.message}`
          : "Failed to create task.",
    };
  }
}

export async function updateTaskStatusAction(
  taskId: string,
  status: TaskStatus,
): Promise<ActionResult> {
  const parsedUpdate = TaskUpdateSchema.safeParse({ status });
  if (!parsedUpdate.success) {
    return { ok: false, error: "Invalid task status update." };
  }

  const numericId = Number(taskId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return { ok: false, error: "Invalid task ID." };
  }

  try {
    await updateTaskStatusRecord(numericId, parsedUpdate.data.status ?? status);

    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    console.error("updateTaskStatusAction error:", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? `Failed to update task: ${error.message}`
          : "Failed to update task.",
    };
  }
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  const numericId = Number(taskId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return { ok: false, error: "Invalid task ID." };
  }

  try {
    await deleteTaskRecord(numericId);

    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    console.error("deleteTaskAction error:", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? `Failed to delete task: ${error.message}`
          : "Failed to delete task.",
    };
  }
}

export type { TaskPriority, TaskResponse, TaskStatus };
