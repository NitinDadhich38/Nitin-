import Link from "next/link";

import { memberNo } from "@/lib/membership/format";
import { cn } from "@/lib/utils";

import { ActionForm } from "@/components/membership/action-form";

const GROUPS: Array<{ verb: string; line: string; items: Array<{ href: string; label: string }> }> = [
  {
    verb: "Record",
    line: "Something happened in the world",
    items: [
      { href: "/admin/board", label: "Board" },
      { href: "/admin/members", label: "Members" },
      { href: "/admin/members/new", label: "Add a member" },
      { href: "/admin/documents", label: "Documents" },
      { href: "/admin/activity", label: "Activity" },
    ],
  },
  {
    verb: "Check",
    line: "Before a number reaches a member",
    items: [{ href: "/admin/approvals", label: "Approvals" }],
  },
  {
    verb: "Publish",
    line: "Cannot be undone by an edit",
    items: [{ href: "/admin/pool/FY2026-27", label: "The pool" }],
  },
  {
    verb: "Issue",
    line: "A document a member keeps",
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
        <aside className="shrink-0 border-b border-pran-forest/12 bg-pran-forest px-5 py-5 text-white lg:min-h-screen lg:w-[248px] lg:border-b-0 lg:py-7">
          <div className="flex items-baseline justify-between gap-3 lg:block">
            <div>
              <p className="font-display text-lg font-semibold tracking-tight">PRAN</p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/50">Admin</p>
            </div>
            <p className="text-[12px] text-white/70 lg:mt-4">{staffName}</p>
          </div>
          <nav className="mt-5 flex gap-6 overflow-x-auto lg:mt-8 lg:flex-col lg:gap-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {GROUPS.map((group) => (
              <div key={group.verb} className="shrink-0">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-white/40">{group.verb}</p>
                <p className="mt-0.5 hidden text-[11px] leading-tight text-white/35 lg:block">{group.line}</p>
                <ul className="mt-2 flex gap-1 lg:flex-col lg:gap-0.5">
                  {group.items.map((item) => {
                    const isActive = active === item.href || active.startsWith(`${item.href}/`);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={cn(
                            "block whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] transition-colors",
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
              label="Sign out"
              variant="quiet"
              className="[&_button]:h-9 [&_button]:border-white/25 [&_button]:bg-transparent [&_button]:text-white/80 [&_button]:hover:bg-white/10"
            />
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-1 gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_290px] lg:py-8">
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
