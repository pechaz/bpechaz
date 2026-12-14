import { asc } from "drizzle-orm";

import { CreateUserForm, UsersList, type UserRow } from "@/components/admin/UsersManager";
import { PageHeader, Panel } from "@/components/admin/ui";
import { db } from "@/db";
import { users } from "@/db/schema";
import { relativeTime } from "@/lib/admin/format";
import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS, ROLE_DESCRIPTIONS, can } from "@/lib/auth/permissions";
import { USER_ROLES } from "@/db/schema";

export const metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requirePermission("users:manage");
  const rows = await db.select().from(users).orderBy(asc(users.createdAt));

  const list: UserRow[] = rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    disabled: Boolean(u.disabledAt),
    mustChangePassword: u.mustChangePassword,
    lastLogin: u.lastLoginAt ? relativeTime(u.lastLoginAt) : "never",
  }));

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="Users"
        description="People who can sign in to this console, and what each role is allowed to do."
      />

      <div className="space-y-6">
        <Panel title={`Team · ${list.length}`} flush>
          <UsersList users={list} currentUserId={me.id} />
        </Panel>

        <Panel title="Add a user" description="They sign in at /admin/login with the temporary password." flush>
          <CreateUserForm />
        </Panel>

        <Panel title="Role permissions" description="Enforced on the server for every page and action" flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-(--border) text-start">
                  <th className="font-mono-x px-5 py-3 text-start text-[11px] font-medium uppercase tracking-[0.14em] text-(--foreground-subtle)">
                    Permission
                  </th>
                  {USER_ROLES.map((r) => (
                    <th key={r} className="font-mono-x px-4 py-3 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-(--foreground-subtle)">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border)">
                {PERMISSIONS.map((p) => (
                  <tr key={p}>
                    <td className="font-mono-x px-5 py-2.5 text-xs text-(--foreground-secondary)">{p}</td>
                    {USER_ROLES.map((r) => (
                      <td key={r} className="px-4 py-2.5 text-center">
                        {can(r, p) ? (
                          <span className="text-(--success-text)">●</span>
                        ) : (
                          <span className="text-(--foreground-subtle) opacity-40">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-1 border-t border-(--border) px-5 py-4 text-xs text-(--foreground-muted)">
            {USER_ROLES.map((r) => (
              <li key={r}>
                <span className="font-mono-x text-(--foreground)">{r}</span> — {ROLE_DESCRIPTIONS[r]}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
