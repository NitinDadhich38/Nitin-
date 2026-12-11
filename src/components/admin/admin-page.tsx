import { AdminShell, PageHead } from "@/components/admin/admin-shell";
import type { StaffContext } from "@/lib/membership/access";
import { demoMode } from "@/lib/membership/session";

export function AdminPage({
  ctx,
  active,
  title,
  line,
  meta,
  rail,
  children,
}: {
  ctx: StaffContext;
  active: string;
  title: string;
  line?: string;
  meta?: React.ReactNode;
  rail?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AdminShell staffName={ctx.staff.name} active={active} rail={rail} demo={demoMode()}>
      <PageHead title={title} line={line} meta={meta} />
      {children}
    </AdminShell>
  );
}
