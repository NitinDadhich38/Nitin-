import type { Metadata } from "next";

import { LedgerTabs } from "@/components/membership/ledger-tabs";
import { LockedStage } from "@/components/membership/locked-stage";
import { MemberPage } from "@/components/membership/member-page";
import { ClassChip, Panel, SectionLabel, Td, Th } from "@/components/membership/ui";
import { getMemberContext, guardStage } from "@/lib/membership/access";
import { date, t } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";
import { FACTORS } from "@/lib/membership/seed";

export const metadata: Metadata = { title: "Every input", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LedgerInputsPage() {
  const ctx = await getMemberContext();
  const gate = guardStage(ctx, "footprint");

  if (!gate.ok) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/ledger/inputs" title="Every input">
        <LockedStage ctx={ctx} required="footprint" gateReason={gate.reason} />
      </MemberPage>
    );
  }

  const ledger = await store.ledgerFor(ctx.member.id);
  if (!ledger) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/ledger/inputs" title="Every input">
        <Panel>
          <p className="text-[14px] text-pran-forest/70">Your footprint has not been published yet.</p>
        </Panel>
      </MemberPage>
    );
  }

  const factor = (key: string) => FACTORS.find((f) => f.key === key);

  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/ledger/inputs"
      title="Every input, every factor."
      line="If you are ever asked how a number was reached, this is the answer: an activity, a factor, a source with an edition, a class, and who entered it."
      meta={<span className="font-mono text-[11.5px]">{ledger.factor_set}</span>}
    >
      <LedgerTabs active="/membership/account/ledger/inputs" />

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead>
              <tr>
                <Th>Line</Th>
                <Th>Activity</Th>
                <Th>Factor</Th>
                <Th className="text-right">tCO₂e</Th>
                <Th className="text-center">Class</Th>
                <Th>Source</Th>
              </tr>
            </thead>
            <tbody>
              {ledger.lines.map((line) => {
                const f = factor(line.factor_key);
                return (
                  <tr key={line.id}>
                    <Td>
                      <span className="block font-medium text-pran-forest">{line.label}</span>
                      <span className="text-[12px] text-pran-forest/50">{line.category}</span>
                    </Td>
                    <Td className="whitespace-nowrap tabular-nums text-pran-forest/80">
                      {line.activity_value.toLocaleString("en-IN")} {line.activity_unit}
                    </Td>
                    <Td>
                      <span className="block tabular-nums text-pran-forest/85">
                        {f ? `${f.value} ${f.unit}` : line.factor_key}
                      </span>
                      {f && (
                        <span className="block text-[12px] leading-snug text-pran-forest/50">
                          {f.source}, {f.edition}
                        </span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-right font-medium tabular-nums text-pran-forest">
                      {line.tco2e.toFixed(3)}
                    </Td>
                    <Td className="text-center">
                      <ClassChip value={line.data_class} />
                    </Td>
                    <Td>
                      <span className="block text-[12.5px] text-pran-forest/70">{line.source_label}</span>
                      <span className="block text-[11.5px] text-pran-forest/45">
                        {line.source_kind}, entered by {line.entered_by} on {date(line.entered_on)}
                      </span>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <Td className="border-0 pt-4 font-medium text-pran-forest">Total</Td>
                <Td className="border-0">{null}</Td>
                <Td className="border-0">{null}</Td>
                <Td className="border-0 pt-4 text-right font-medium tabular-nums text-pran-forest">
                  {t(ledger.total_tco2e)}
                </Td>
                <Td className="border-0">{null}</Td>
                <Td className="border-0 pt-4 text-[12px] text-pran-forest/50">
                  Working input allowance +{t(ledger.margin_tco2e)} t, shown separately and not folded into the lines
                </Td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Panel>
          <SectionLabel>Factor sets, named and dated</SectionLabel>
          <p className="mt-2 text-[13px] leading-relaxed text-pran-forest/70">
            {ledger.factor_set}. Factors lock when a version is published: a newer set makes a new version, and it
            never edits an old one.
          </p>
        </Panel>
        <Panel>
          <SectionLabel>Classes</SectionLabel>
          <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-pran-forest/70">
            <li>
              <strong className="font-medium text-pran-forest">A</strong> metered or invoiced, from a document
            </li>
            <li>
              <strong className="font-medium text-pran-forest">B</strong> a bill or statement, checked
            </li>
            <li>
              <strong className="font-medium text-pran-forest">C</strong> estimated from an interview or a worksheet
            </li>
            <li>
              <strong className="font-medium text-pran-forest">D</strong> survey default, replaced by a document when
              one exists
            </li>
          </ul>
        </Panel>
      </div>
    </MemberPage>
  );
}
