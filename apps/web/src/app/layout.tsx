import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Enterprise Turborepo Starter | Task Operations",
  description:
    "Next.js 16 + FastAPI + SQLAlchemy 2 + Alembic + Shared Zod Contracts monorepo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}