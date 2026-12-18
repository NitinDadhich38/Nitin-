import Link from "next/link";

import { cn } from "@/lib/utils";

const TABS = [
  { href: "/membership/account/ledger", label: "Summary" },
  { href: "/membership/account/ledger/inputs", label: "Every input" },
  { href: "/membership/account/ledger/assumptions", label: "Assumptions and exclusions" },
];

export function LedgerTabs({ active }: { active: string }) {
  return (
    <nav aria-label="Footprint" className="mb-5 flex gap-1 overflow-x-auto border-b border-pran-forest/12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={cn(
            "-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-[13px]",
            active === t.href
              ? "border-pran-forest font-medium text-pran-forest"
              : "border-transparent text-pran-forest/60 hover:text-pran-forest",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
