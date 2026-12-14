import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/LoginForm";
import { Icon } from "@/components/admin/icons";
import { getSession } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  if (await getSession()) redirect("/admin");
  const { next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span
            className="font-display mb-5 flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-[0_12px_32px_-8px_rgba(124,79,240,0.85)]"
            style={{ background: "var(--grad-btn)" }}
          >
            BP
          </span>
          <p className="font-mono-x mb-2 flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-(--accent-primary)">
            <span className="h-px w-6" style={{ background: "var(--grad)" }} />
            Restricted area
            <span className="h-px w-6" style={{ background: "var(--grad)" }} />
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-(--foreground)">
            Sign in to Console
          </h1>
          <p className="mt-2 text-sm text-(--foreground-muted)">
            Messages, meetings and availability for bpechaz.ir
          </p>
        </div>

        <div className="glass rounded-2xl p-6 shadow-(--shadow-md) sm:p-8">
          <LoginForm next={next} />
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-(--foreground-subtle)">
          <Icon name="shield" size={14} />
          Encrypted session · authorised access only
        </p>
        <p className="mt-3 text-center text-sm">
          <Link
            href="/en"
            className="text-(--foreground-muted) transition-colors hover:text-(--accent-primary)"
          >
            ← Back to the site
          </Link>
        </p>
      </div>
    </main>
  );
}
