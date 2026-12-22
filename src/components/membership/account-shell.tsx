import Link from "next/link";
import { Lock } from "lucide-react";

import { DEMO_NOTICE } from "@/lib/membership/copy";
import { memberNo } from "@/lib/membership/format";
import { stageIndex, type Stage } from "@/lib/membership/stages";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";

import { ActionForm } from "./action-form";

interface NavItem {
  href: string;
  label: string;
  requires?: Stage;
  group: "year" | "record" | "you";
}

const NAV: NavItem[] = [
  { href: "/membership/account/community", label: "Community", group: "record" },
  { href: "/membership/account/profile", label: "My profile", group: "you" },
  { href: "/membership/account/reports", label: "Reports & transfers", group: "record" },
  { href: "/membership/account", label: "Your year", group: "year" },
  { href: "/membership/account/intake", label: "Intake", requires: "intake", group: "year" },
  { href: "/membership/account/documents", label: "Documents", requires: "documents", group: "year" },
  { href: "/membership/account/ledger", label: "Footprint", requires: "footprint", group: "year" },
  { href: "/membership/account/certificate", label: "Certificate", requires: "certificate", group: "year" },
  { href: "/membership/account/timeline", label: "Timeline", group: "record" },
  { href: "/membership/account/pool", label: "Pool", requires: "footprint", group: "record" },
  { href: "/membership/account/card", label: "Card", group: "you" },
  { href: "/membership/account/contact", label: "Contact", group: "you" },
  { href: "/membership/account/renewal", label: "Renewal", group: "you" },
];

export function DemoBanner() {
  return (
    <div className="border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-center text-[12px] leading-snug text-amber-900">
      <span className="font-medium">{DEMO_NOTICE.title}.</span> {DEMO_NOTICE.body}
    </div>
  );
}

export function AccountShell({
  memberName,
  number,
  stage,
  active,
  children,
  demo,
}: {
  memberName: string;
  number: number;
  stage: Stage;
  active: string;
  children: React.ReactNode;
  demo: boolean;
}) {
  return (
    <div className="min-h-screen bg-pran-cream">
      {demo && <DemoBanner />}
      <header className="border-b border-pran-forest/12 bg-white">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-baseline gap-3">
            <Link href="/membership" className="shrink-0" aria-label="PRAN Membership home">
              <Logo className="h-8 text-pran-forest" />
            </Link>
            <span className="text-[12px] uppercase tracking-[0.18em] text-pran-forest/50">Membership</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[13px] font-medium leading-tight text-pran-forest">{memberName}</p>
              <p className="font-mono text-[11.5px] leading-tight text-pran-forest/55">No. {memberNo(number)}</p>
            </div>
            <ActionForm endpoint="/api/membership/sign-out" label="Sign out" variant="quiet" className="[&_button]:h-9" />
          </div>
        </div>
        <nav aria-label="Your membership" className="mx-auto max-w-content px-2 sm:px-4">
          <ul className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV.map((item) => {
              const locked = item.requires ? stageIndex(item.requires) > stageIndex(stage) : false;
              const isActive = active === item.href;
              const base =
                "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg border-b-2 px-3 py-2.5 text-[13px] transition-colors";
              if (locked) {
                return (
                  <li key={item.href}>
                    <span
                      title="This page opens after PRAN approves the step before it."
                      className={cn(base, "cursor-not-allowed border-transparent text-pran-forest/30")}
                    >
                      <Lock className="h-3 w-3" aria-hidden />
                      {item.label}
                    </span>
                  </li>
                );
              }
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      base,
                      isActive
                        ? "border-pran-forest font-medium text-pran-forest"
                        : "border-transparent text-pran-forest/65 hover:text-pran-forest",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-content px-4 py-8 sm:px-6 sm:py-10">{children}</main>
      <footer className="mx-auto max-w-content px-4 pb-10 text-[12px] text-pran-forest/45 sm:px-6">
        Private member account
      </footer>
    </div>
  );
}
