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
  // Screen-specific guidance made the console noisy on mobile. Keep the page
  // heading focused on the task and leave process policy in the runbook.
  void line;
  void rail;
  return (
    <AdminShell staffName={ctx.staff.name} active={active} demo={demoMode()}>
      <PageHead title={title} meta={meta} />
      {children}
    </AdminShell>
  );
}
