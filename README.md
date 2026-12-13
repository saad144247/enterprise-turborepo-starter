# Enterprise Full-Stack Turborepo Monorepo Starter

A full-stack monorepo architecture combining **pnpm Workspaces**, **Turborepo**, **Next.js 16 (App Router)**, **TypeScript**, **Zod**, **FastAPI**, **SQLAlchemy 2**, **Alembic**, **Supabase PostgreSQL**, **Vercel**, and **GitHub Actions**.

- **Live Demo:** https://enterprise-turborepo-starter.vercel.app
- **Repository:** https://github.com/saad144247/enterprise-turborepo-starter

---

## Key Highlights for Engineering Teams

- **End-to-End Contract Safety:** Shared Zod schemas and TypeScript types live in `packages/shared` (`@repo/shared`) so frontend forms, server actions, and API payloads stay aligned.
- **Persistent Cloud Backend:** Deployed on Vercel with a pooled Supabase PostgreSQL backend (`DATABASE_URL`) supporting task creation, status progression (`todo` → `in_progress` → `done`), deletion, and reload persistence.
- **Dual Backend Architecture:** Includes Next.js Server Actions + Route Handlers (`apps/web`) for serverless production deployment alongside a Python **FastAPI + SQLAlchemy 2 + Alembic + Pytest** backend (`apps/api`) for service-oriented development and database migrations.
- **Automated CI Checks:** GitHub Actions workflows in `.github/workflows` validate shared packages, the Next.js production build, Alembic migrations, and API tests.

---

## Monorepo Structure

```text
enterprise-turborepo-starter/
├── apps/
│   ├── web/            # Next.js 16 App Router, TypeScript, Server Actions & Route Handlers
│   └── api/            # FastAPI, SQLAlchemy 2 ORM, Alembic migrations & Pytest suite
├── packages/
│   └── shared/         # Shared Zod validation schemas & TypeScript contracts (@repo/shared)
├── .github/
│   └── workflows/      # GitHub Actions CI pipelines
├── pnpm-workspace.yaml
├── turbo.json
└── package.json
```

---

## Local Development

### 1. Install JavaScript / TypeScript Dependencies

```bash
pnpm install
```

### 2. Build Shared Package & Web App

```bash
pnpm --filter @repo/shared build
pnpm --filter @repo/web build
```

### 3. Run Next.js Development Server

```bash
pnpm --filter @repo/web dev
```

### 4. Set Up & Run FastAPI + Alembic (Optional Local API)

```bash
cd apps/api
python -m venv .venv
# Windows (PowerShell / CMD):
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

---

## Deployment & Environment Variables

### Vercel (`apps/web`)

Set the following environment variable in **Vercel → Project Settings → Environment Variables**:

```env
DATABASE_URL=postgresql://<user>:<encoded-password>@<pooler-host>:5432/postgres
```

> **Note:** Special characters in PostgreSQL passwords (such as `@`, `#`, `$`) must be URL-encoded when placed inside `DATABASE_URL`.

---

## Author

**Muhammad Saad Khatri**  
Full-Stack & AI Engineer · Karachi, Pakistan  
- GitHub: https://github.com/saad144247
