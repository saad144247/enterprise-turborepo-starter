"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  TaskCreateSchema,
  TaskListResponseSchema,
  TaskResponseSchema,
  TaskUpdateSchema,
  type TaskListResponse,
  type TaskPriority,
  type TaskResponse,
  type TaskStatus,
} from "@repo/shared";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

async function getInternalApiBaseUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/+$/, "");
  }

  const hdrs = await headers();
  const host =
    hdrs.get("x-forwarded-host") ||
    hdrs.get("host") ||
    process.env.VERCEL_URL ||
    "127.0.0.1:3000";

  const cleanHost = host.replace(/^https?:\/\//, "");
  const proto =
    hdrs.get("x-forwarded-proto") ||
    (cleanHost.startsWith("localhost") || cleanHost.startsWith("127.0.0.1")
      ? "http"
      : "https");

  return `${proto}://${cleanHost}`;
}

async function extractErrorDetail(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { detail?: unknown };
    if (typeof data.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data.detail)) {
      return data.detail
        .map((item) =>
          typeof item === "object" && item !== null && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : String(item),
        )
        .join("; ");
    }
  } catch {
    // Fallback to HTTP status text
  }
  return `Request failed with status ${response.status} (${response.statusText})`;
}

export async function listTasksAction(): Promise<TaskListResponse> {
  try {
    const baseUrl = await getInternalApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/tasks`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return { items: [], total: 0 };
    }

    const json: unknown = await response.json();
    const parsed = TaskListResponseSchema.safeParse(json);
    if (!parsed.success) {
      return { items: [], total: 0 };
    }

    return parsed.data;
  } catch {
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
    const baseUrl = await getInternalApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parsedInput.data),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        error: await extractErrorDetail(response),
      };
    }

    const createdJson: unknown = await response.json();
    const parsedResponse = TaskResponseSchema.safeParse(createdJson);
    if (!parsedResponse.success) {
      return {
        ok: false,
        error: "Backend returned an unexpected task payload.",
      };
    }

    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? `Unable to reach API: ${error.message}`
          : "Unable to reach API.",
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

  try {
    const baseUrl = await getInternalApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parsedUpdate.data),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        error: await extractErrorDetail(response),
      };
    }

    const updatedJson: unknown = await response.json();
    const parsedResponse = TaskResponseSchema.safeParse(updatedJson);
    if (!parsedResponse.success) {
      return {
        ok: false,
        error: "Backend returned an invalid updated task response.",
      };
    }

    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? `Unable to update task: ${error.message}`
          : "Unable to update task.",
    };
  }
}

export async function deleteTaskAction(taskId: string): Promise<ActionResult> {
  try {
    const baseUrl = await getInternalApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/tasks/${taskId}`, {
      method: "DELETE",
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        error: await extractErrorDetail(response),
      };
    }

    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? `Unable to delete task: ${error.message}`
          : "Unable to delete task.",
    };
  }
}

export type { TaskPriority, TaskResponse, TaskStatus };