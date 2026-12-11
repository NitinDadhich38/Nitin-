"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { DemoBar } from "@/components/demo-bar";
import { signOut } from "@/lib/data";
import { no as pad } from "@/lib/format";
import { canOpen, STAGE_META, STAGES, statusOf, type Approval, type Stage, type Submission } from "@/lib/gate";

const NAV: Array<{ href: string; label: string; requires?: Stage }> = [
  { href: "/account/", label: "Your year" },
  { href: "/account/intake/", label: "Intake", requires: "intake" },
  { href: "/account/documents/", label: "Documents", requires: "documents" },
  { href: "/account/ledger/", label: "Footprint", requires: "footprint" },
];

export function MemberShell({
  name,
  memberNo,
  stage,
  children,
}: {
  name: string;
  memberNo: number;
  stage: Stage;
  children: React.ReactNode;
}) {
  const path = usePathname();
  return (
    <div className="min-h-screen">
      <DemoBar />
      <header className="border-b border-forest/15 bg-white">
        <div className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <Link href="/account/" className="text-lg font-semibold tracking-tight">
              PRAN
            </Link>
            <span className="text-[11px] uppercase tracking-[0.18em] text-forest/50">Membership</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[12.5px] font-medium leading-tight">{name}</p>
              <p className="font-mono text-[11px] leading-tight text-forest/55">No. {pad(memberNo)}</p>
            </div>
            <button
              onClick={() => {
                void signOut().then(() => {
                  window.location.href = "/sign-in/";
                });
              }}
              className="h-8 rounded-lg border border-forest/25 px-3 text-[12px] text-forest/80"
            >
              Sign out
            </button>
          </div>
        </div>
        <nav className="mx-auto max-w-content px-2">
          <ul className="flex gap-1 overflow-x-auto pb-1">
            {NAV.map((item) => {
              const locked = item.requires ? !canOpen(item.requires, stage) : false;
              const active = path === item.href;
              const cls = `shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-[12.5px] ${
                active ? "border-forest font-medium text-forest" : "border-transparent text-forest/60"
              }`;
              return (
                <li key={item.href}>
                  {locked ? (
                    <span className={`${cls} cursor-not-allowed text-forest/25`} title="Opens after PRAN approves the step before it">
                      {item.label} (locked)
                    </span>
                  ) : (
                    <Link href={item.href} className={cls}>
                      {item.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-content px-4 py-7">{children}</main>
      <footer className="mx-auto max-w-content px-4 pb-10 text-[11.5px] text-forest/45">
        Nothing here is published, and nothing is claimed until the March retirement is verified.
      </footer>
    </div>
  );
}

export function Steps({ stage, submissions, approvals }: { stage: Stage; submissions: Submission[]; approvals: Approval[] }) {
  return (
    <ol className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      {STAGES.map((s) => {
        const status = statusOf(s, stage, submissions, approvals);
        const meta = STAGE_META[s];
        const label =
          status === "approved" ? "Approved" : status === "submitted" ? "With PRAN" : status === "open" ? "Open now" : "Opens later";
        const tone =
          status === "approved" ? "bg-emerald-600/10 text-emerald-800" : status === "submitted" ? "bg-amber-100 text-amber-900" : status === "open" ? "bg-forest text-white" : "bg-forest/10 text-forest/70";
        return (
          <li key={s} className={`rounded-xl border bg-white p-3.5 ${status === "open" ? "border-forest/35" : "border-forest/10"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] text-forest/40">0{meta.step}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${tone}`}>{label}</span>
            </div>
            <p className="mt-2 text-[13.5px] font-medium leading-snug">{meta.title}</p>
            <p className="mt-1 text-[11.5px] leading-snug text-forest/60">{meta.line}</p>
          </li>
        );
      })}
    </ol>
  );
}

export function Locked({ what }: { what: string }) {
  return (
    <div className="mx-auto max-w-[58ch] rounded-xl border border-forest/15 bg-white p-6">
      <h1 className="text-lg font-medium">This page opens later.</h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-forest/75">
        Every step is checked by a person at PRAN before the next one opens. Your account is fine, and nothing you
        have sent is lost.
      </p>
      <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-[12.5px] text-forest/70">
        {what} is not open yet. The step you are on is waiting for approval.
      </p>
      <Link href="/account/" className="mt-5 inline-flex h-10 items-center rounded-lg bg-forest px-4 text-[13.5px] font-medium text-white">
        Back to your year
      </Link>
    </div>
  );
}

export function AdminShell({ name, children }: { name: string; children: React.ReactNode }) {
  const path = usePathname();
  const items = [
    { href: "/admin/approvals/", label: "Approvals" },
    { href: "/admin/members/", label: "Members" },
    { href: "/admin/ledgers/", label: "Ledgers" },
  ];
  return (
    <div className="min-h-screen">
      <DemoBar />
      <header className="border-b border-forest/15 bg-forest text-white">
        <div className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="text-lg font-semibold tracking-tight">PRAN</span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-white/50">Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-[12.5px] text-white/75">{name}</p>
            <button
              onClick={() => {
                void signOut().then(() => {
                  window.location.href = "/sign-in/";
                });
              }}
              className="h-8 rounded-lg border border-white/25 px-3 text-[12px] text-white/80"
            >
              Sign out
            </button>
          </div>
        </div>
        <nav className="mx-auto max-w-content px-4">
          <ul className="flex gap-1 pb-1">
            {items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  className={`block border-b-2 px-3 py-2 text-[12.5px] ${
                    path === i.href ? "border-white font-medium text-white" : "border-transparent text-white/65"
                  }`}
                >
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-content px-4 py-7">{children}</main>
    </div>
  );
}
