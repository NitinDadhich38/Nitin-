import { AdminDock } from "./admin-dock";
import Link from "next/link";

import { memberNo } from "@/lib/membership/format";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";

import { ActionForm } from "@/components/membership/action-form";

const GROUPS: Array<{ verb: string; items: Array<{ href: string; label: string }> }> = [
  {
    verb: "Record",
    items: [
      { href: "/admin/operations", label: "Operations" },
      { href: "/admin/board", label: "Board" },
      { href: "/admin/requests", label: "Requests" },
      { href: "/admin/members", label: "Members" },
      { href: "/admin/members/new", label: "Add a member" },
      { href: "/admin/documents", label: "Documents" },
      { href: "/admin/activity", label: "Activity" },
    ],
  },
  {
    verb: "Check",
    items: [{ href: "/admin/approvals", label: "Approvals" }],
  },
  {
    verb: "Publish",
    items: [{ href: "/admin/pool/FY2026-27", label: "The pool" }],
  },
  {
    verb: "Issue",
    items: [{ href: "/admin/certificates", label: "Certificates" }],
  },
];

export function AdminShell({
  staffName,
  active,
  children,
  rail,
  demo,
}: {
  staffName: string;
  active: string;
  children: React.ReactNode;
  rail?: React.ReactNode;
  demo: boolean;
}) {
  return (
    <div className="min-h-screen bg-pran-paper">
      {demo && (
        <div className="border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-center text-[12px] text-amber-900">
          <span className="font-medium">Local preview.</span> Local file, no database. Every figure is illustrative.
        </div>
      )}
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        <aside className="shrink-0 border-b border-pran-forest/12 bg-pran-forest px-4 py-4 text-white sm:px-5 lg:min-h-screen lg:w-[248px] lg:border-b-0 lg:py-7">
          <div className="flex items-center justify-between gap-3 lg:block">
            <div>
              <Link href="/" aria-label="PRAN home" className="inline-block">
                <Logo className="h-8 text-white" />
              </Link>
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/50">Admin</p>
              <p className="mt-1 text-[12px] text-white/70 lg:mt-4">{staffName}</p>
            </div>
            <div className="lg:hidden">
              <ActionForm
                endpoint="/api/membership/sign-out"
                payload={{ to: "/admin/sign-in" }}
                label="Sign out"
                variant="quiet"
                className="[&_button]:min-h-11 [&_button]:border-white/25 [&_button]:bg-transparent [&_button]:px-3 [&_button]:text-white/85 [&_button]:hover:bg-white/10"
              />
            </div>
          </div>
          <nav aria-label="Admin workspace" className="mt-4 hidden grid-cols-2 gap-2 sm:grid-cols-4 lg:mt-8 lg:flex lg:flex-col lg:gap-6">
            {GROUPS.map((group) => (
              <div key={group.verb} className="min-w-0 rounded-lg border border-white/10 p-2 sm:p-2.5 lg:rounded-none lg:border-0 lg:p-0">
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/45">{group.verb}</p>
                <ul className="mt-1 flex flex-wrap gap-1 lg:mt-2 lg:flex-col lg:gap-0.5">
                  {group.items.map((item) => {
                    const isActive = active === item.href || active.startsWith(`${item.href}/`);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={cn(
                            "inline-flex min-h-10 items-center whitespace-nowrap rounded-md px-2.5 py-1.5 text-[12px] transition-colors lg:block lg:text-[13px]",
                            isActive ? "bg-white/15 font-medium text-white" : "text-white/75 hover:bg-white/10",
                          )}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-6 hidden lg:block">
            <ActionForm
              endpoint="/api/membership/sign-out"
              payload={{ to: "/admin/sign-in" }}
              label="Sign out"
              variant="quiet"
              className="[&_button]:h-9 [&_button]:border-white/25 [&_button]:bg-transparent [&_button]:text-white/80 [&_button]:hover:bg-white/10"
            />
          </div>
        </aside>
        <AdminDock active={active} items={[...GROUPS.flatMap(group => group.items), {href:"/admin/kyc",label:"KYC"}, ...["Email","Profiles","Staff"].map(label=>({href:"/admin/operations?tab="+label,label}))]} />
        <div className="min-w-0 flex-1 pb-28 lg:pb-0">
          <div className={`grid grid-cols-1 gap-8 px-4 py-6 sm:px-6 ${rail ? "lg:grid-cols-[minmax(0,1fr)_290px]" : ""} lg:py-8`}>
            <div className="min-w-0">{children}</div>
            {rail && (
              <aside className="lg:sticky lg:top-6 lg:self-start">
                <div className="rounded-card border border-pran-forest/12 bg-white/70 p-5">
                  <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-pran-forest/45">
                    What this screen will not do
                  </p>
                  <div className="mt-3 text-[12.5px] leading-relaxed text-pran-forest/70">{rail}</div>
                </div>
              </aside>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PageHead({
  title,
  line,
  meta,
}: {
  title: string;
  line?: string;
  meta?: React.ReactNode;
}) {
  return (
    <header className="mb-6 border-b border-pran-forest/12 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-medium tracking-tight text-pran-forest">{title}</h1>
          {line && <p className="mt-1 max-w-[70ch] text-[13.5px] leading-relaxed text-pran-forest/65">{line}</p>}
        </div>
        {meta && <div className="shrink-0 text-right text-[12px] text-pran-forest/55">{meta}</div>}
      </div>
    </header>
  );
}

export function MemberTag({ no }: { no: number }) {
  return <span className="font-mono text-[12px] text-pran-forest/60">No. {memberNo(no)}</span>;
}
