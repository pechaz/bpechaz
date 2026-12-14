import { AdminShell } from "@/components/admin/AdminShell";
import { requireUser } from "@/lib/auth/dal";
import { getNavCounts } from "@/lib/admin/queries";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The layout authenticates for the shell; every page re-checks its own
  // permission because layouts do not re-render on client navigations.
  const user = await requireUser({ allowPasswordChange: true });
  const counts = await getNavCounts();

  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role }}
      counts={counts}
      locked={user.mustChangePassword}
    >
      {children}
    </AdminShell>
  );
}
