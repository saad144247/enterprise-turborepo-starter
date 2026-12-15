import { Pool } from "pg";
import fs from "fs";
import path from "path";

export interface FallbackTask {
  id: number;
  title: string;
  description: string | null;
  priority: "low" | "medium" | "high";
  status: "todo" | "in_progress" | "done";
  created_at: string;
  updated_at: string;
}

declare global {
  var __pgPool: Pool | undefined;
  var __fallbackTasks: FallbackTask[] | undefined;
}

const FALLBACK_FILE = path.join("/tmp", "turborepo_tasks_fallback.json");

function loadFallbackTasks(): FallbackTask[] {
  if (global.__fallbackTasks) return global.__fallbackTasks;
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FALLBACK_FILE, "utf8"));
      if (Array.isArray(parsed)) { global.__fallbackTasks = parsed; return parsed; }
    }
  } catch {}
  global.__fallbackTasks = [];
  return global.__fallbackTasks;
}

function saveFallbackTasks(rows: FallbackTask[]): void {
  global.__fallbackTasks = rows;
  try { fs.writeFileSync(FALLBACK_FILE, JSON.stringify(rows), "utf8"); } catch {}
}

function getConnectionString(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  return url && url.length > 0 ? url : null;
}

export function getPool(): Pool | null {
  const conn = getConnectionString();
  if (!conn) return null;
  if (!global.__pgPool) {
    global.__pgPool = new Pool({ connectionString: conn, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 3000 });
  }
  return global.__pgPool;
}

export async function ensureTasksTable(): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  try {
    await pool.query("CREATE TABLE IF NOT EXISTS tasks (id SERIAL PRIMARY KEY, title VARCHAR(255) NOT NULL, description TEXT, priority VARCHAR(32) NOT NULL DEFAULT 'medium', status VARCHAR(32) NOT NULL DEFAULT 'todo', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
    return true;
  } catch { return false; }
}

export async function queryAllTasks(): Promise<FallbackTask[]> {
  if (await ensureTasksTable()) {
    const pool = getPool();
    if (pool) {
      try {
        const res = await pool.query<FallbackTask>("SELECT id, title, description, priority, status, created_at, updated_at FROM tasks ORDER BY id DESC");
        return res.rows;
      } catch {}
    }
  }
  return [...loadFallbackTasks()].sort((a, b) => b.id - a.id);
}

export async function insertTaskRecord(input: { title: string; description: string | null; priority: "low" | "medium" | "high"; status: "todo" | "in_progress" | "done"; }): Promise<void> {
  if (await ensureTasksTable()) {
    const pool = getPool();
    if (pool) {
      try {
        await pool.query("INSERT INTO tasks (title, description, priority, status) VALUES ($1, $2, $3, $4)", [input.title, input.description, input.priority, input.status]);
        return;
      } catch {}
    }
  }
  const cur = loadFallbackTasks();
  const nextId = cur.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
  const now = new Date().toISOString();
  cur.unshift({ id: nextId, title: input.title, description: input.description, priority: input.priority, status: input.status, created_at: now, updated_at: now });
  saveFallbackTasks(cur);
}

export async function updateTaskStatusRecord(id: number, status: "todo" | "in_progress" | "done"): Promise<void> {
  if (await ensureTasksTable()) {
    const pool = getPool();
    if (pool) {
      try {
        await pool.query("UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2", [status, id]);
        return;
      } catch {}
    }
  }
  const now = new Date().toISOString();
  saveFallbackTasks(loadFallbackTasks().map((r) => (r.id === id ? { ...r, status, updated_at: now } : r)));
}

export async function deleteTaskRecord(id: number): Promise<void> {
  if (await ensureTasksTable()) {
    const pool = getPool();
    if (pool) {
      try {
        await pool.query("DELETE FROM tasks WHERE id = $1", [id]);
        return;
      } catch {}
    }
  }
  saveFallbackTasks(loadFallbackTasks().filter((r) => r.id !== id));
}
