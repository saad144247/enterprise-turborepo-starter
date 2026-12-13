import {
  createTaskAction,
  deleteTaskAction,
  listTasksAction,
  updateTaskStatusAction,
  type TaskResponse,
  type TaskStatus,
} from "./actions";

export const dynamic = "force-dynamic";

function nextStatus(current: TaskStatus): TaskStatus {
  if (current === "todo") return "in_progress";
  if (current === "in_progress") return "done";
  return "todo";
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const { items, total } = await listTasksAction();

  async function handleCreate(formData: FormData) {
    "use server";
    const result = await createTaskAction(formData);
    if (!result.ok) {
      throw new Error(result.error || "Failed to create task");
    }
  }

  async function handleCycleStatus(formData: FormData) {
    "use server";
    const taskId = String(formData.get("taskId") || "");
    const currentStatus = String(formData.get("currentStatus") || "todo") as TaskStatus;
    if (!taskId) return;
    const result = await updateTaskStatusAction(taskId, nextStatus(currentStatus));
    if (!result.ok) {
      throw new Error(result.error || "Failed to update task status");
    }
  }

  async function handleDelete(formData: FormData) {
    "use server";
    const taskId = String(formData.get("taskId") || "");
    if (!taskId) return;
    const result = await deleteTaskAction(taskId);
    if (!result.ok) {
      throw new Error(result.error || "Failed to delete task");
    }
  }

  return (
    <main className="container">
      <header className="header">
        <h1>Enterprise Turborepo Task Board</h1>
        <p>
          Next.js 16 + @repo/shared (Zod & TypeScript) + FastAPI + SQLAlchemy 2 + Alembic
        </p>
      </header>

      {resolvedSearchParams.error ? (
        <div className="error-banner" role="alert">
          {resolvedSearchParams.error}
        </div>
      ) : null}

      <div className="grid">
        <section className="card" aria-label="Create Task">
          <h2>Create Task</h2>
          <form action={handleCreate}>
            <div className="field">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                name="title"
                type="text"
                required
                maxLength={160}
                placeholder="Implement Alembic head check"
              />
            </div>

            <div className="field">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={2000}
                placeholder="Optional technical details..."
              />
            </div>

            <div className="field">
              <label htmlFor="priority">Priority</label>
              <select id="priority" name="priority" defaultValue="medium">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" defaultValue="todo">
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <button type="submit" className="button">
              Create Task
            </button>
          </form>
        </section>

        <section className="card" aria-label="Tasks List">
          <h2>Tasks ({total})</h2>
          {items.length === 0 ? (
            <p className="empty-state">
              No tasks found. Ensure FastAPI is running on port 8000 and create your first task.
            </p>
          ) : (
            <div className="task-list">
              {items.map((task: TaskResponse) => (
                <article key={task.id} className="task-item">
                  <div className="task-top">
                    <h3 className="task-title">{task.title}</h3>
                    <div className="task-meta">
                      <span className="badge">Status: {task.status}</span>
                      <span className="badge">Priority: {task.priority}</span>
                    </div>
                  </div>

                  {task.description ? <p>{task.description}</p> : null}

                  <div className="task-meta">
                    <span>ID: {task.id}</span>
                    <span>Updated: {task.updated_at}</span>
                  </div>

                  <div className="task-actions">
                    <form action={handleCycleStatus}>
                      <input type="hidden" name="taskId" value={task.id} />
                      <input type="hidden" name="currentStatus" value={task.status} />
                      <button type="submit" className="button button-secondary">
                        Advance Status ({nextStatus(task.status)})
                      </button>
                    </form>

                    <form action={handleDelete}>
                      <input type="hidden" name="taskId" value={task.id} />
                      <button type="submit" className="button button-danger">
                        Delete
                      </button>
                    </form>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}