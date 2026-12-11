import { AccountShell } from "@/components/membership/account-shell";
import { SectionLabel } from "@/components/membership/ui";
import type { MemberContext } from "@/lib/membership/access";
import { demoMode } from "@/lib/membership/session";

/** The frame every member page sits in: header, gated nav, and a page title. */
export function MemberPage({
  ctx,
  active,
  title,
  line,
  meta,
  children,
}: {
  ctx: MemberContext;
  active: string;
  title: string;
  line?: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <AccountShell
      memberName={ctx.member.full_name}
      number={ctx.member.member_no}
      stage={ctx.stage}
      active={active}
      demo={demoMode()}
    >
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-pran-forest/12 pb-5">
        <div className="min-w-0">
          <SectionLabel>PRAN Membership</SectionLabel>
          <h1 className="mt-2 font-display text-[clamp(1.6rem,4vw,2.2rem)] font-medium leading-tight tracking-tight text-pran-forest">
            {title}
          </h1>
          {line && <p className="mt-2 max-w-[64ch] text-[14px] leading-relaxed text-pran-forest/70">{line}</p>}
        </div>
        {meta && <div className="shrink-0 text-[12.5px] text-pran-forest/60">{meta}</div>}
      </header>
      {children}
    </AccountShell>
  );
}
