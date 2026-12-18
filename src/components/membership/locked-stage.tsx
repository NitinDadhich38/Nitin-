import Link from "next/link";
import { Lock } from "lucide-react";

import { Panel } from "@/components/membership/ui";
import type { MemberContext } from "@/lib/membership/access";
import { GATE_COPY } from "@/lib/membership/copy";
import { STAGE_META, isSubmitted, stageStatus, type Stage } from "@/lib/membership/stages";

/**
 * What a member sees when they open a page the gate has not opened yet,
 * including by typing the address. It says what is true and nothing about the
 * data behind the gate.
 */
export function LockedStage({
  ctx,
  required,
  gateReason,
}: {
  ctx: MemberContext;
  required: Stage;
  gateReason: string;
}) {
  const current = STAGE_META[ctx.stage];
  const status = stageStatus(ctx.stage, ctx.stage, ctx.submissions, ctx.approvals);
  const waiting = isSubmitted(ctx.stage, ctx.submissions) || status === "submitted";

  return (
    <Panel className="mx-auto max-w-[62ch]">
      <div className="flex items-start gap-4">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pran-forest/8">
          <Lock className="h-4 w-4 text-pran-forest" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-medium text-pran-forest">{GATE_COPY.lockedTitle}</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-pran-forest/75">{GATE_COPY.lockedBody}</p>
          <p className="mt-3 rounded-lg bg-pran-cream px-3 py-2 text-[13px] leading-relaxed text-pran-forest/70">
            {gateReason}
          </p>
          <dl className="mt-5 space-y-3 text-[13.5px]">
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-pran-forest/55">Open now:</dt>
              <dd className="font-medium text-pran-forest">{current.title}</dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-pran-forest/55">Waiting on:</dt>
              <dd className="text-pran-forest">
                {waiting ? GATE_COPY.awaitingApproval : "you, on the step that is open"}
              </dd>
            </div>
          </dl>
          <Link
            href="/membership/account"
            className="mt-6 inline-flex h-11 items-center rounded-btn bg-pran-forest px-5 text-[14px] font-medium text-white hover:bg-pran-forest/90"
          >
            {GATE_COPY.backToYear}
          </Link>
        </div>
      </div>
    </Panel>
  );
}
