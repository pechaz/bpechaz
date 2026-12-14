import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { Icon } from "@/components/admin/icons";
import { Avatar, Badge, PageHeader, Panel } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/dal";
import { ROLE_DESCRIPTIONS } from "@/lib/auth/permissions";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser({ allowPasswordChange: true });

  return (
    <>
      <PageHeader eyebrow="System" title="Account" description="Your profile and sign-in security." />

      {user.mustChangePassword && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-(--accent-amber)/30 bg-(--accent-amber)/10 px-4 py-3 text-sm text-(--foreground-secondary)">
          <Icon name="key" size={16} className="mt-0.5 shrink-0 text-(--accent-amber)" />
          You are using a temporary password. Choose a new one to continue.
        </div>
      )}

      <div className="space-y-6">
        <Panel>
          <div className="flex items-center gap-4">
            <Avatar name={user.name} size={52} />
            <div>
              <p className="font-display text-lg font-semibold text-(--foreground)">{user.name}</p>
              <p className="text-sm text-(--foreground-muted)">{user.email}</p>
              <div className="mt-2 flex items-center gap-2">
                <Badge tone={user.role === "owner" ? "violet" : user.role === "admin" ? "primary" : "neutral"}>
                  {user.role}
                </Badge>
                <span className="text-xs text-(--foreground-subtle)">{ROLE_DESCRIPTIONS[user.role]}</span>
              </div>
            </div>
          </div>
        </Panel>

        <Panel title="Change password" description="Other devices are signed out when you change it." flush>
          <ChangePasswordForm forced={user.mustChangePassword} />
        </Panel>
      </div>
    </>
  );
}
