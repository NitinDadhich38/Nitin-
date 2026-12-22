import type { Metadata } from "next";

import { LockedStage } from "@/components/membership/locked-stage";
import { MemberPage } from "@/components/membership/member-page";
import { Panel, Pill, SectionLabel } from "@/components/membership/ui";
import { getMemberContext, guardStage } from "@/lib/membership/access";
import { STATE_COPY } from "@/lib/membership/copy";
import { memberNo } from "@/lib/membership/format";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = { title: "Certificate", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const PRECONDITIONS = [
  ["The pool is locked", "Every member's published footprint is in it, and no one can join after the cut-off."],
  ["The credits are bought once", "One purchase for the cohort, with the invoice kept as the record."],
  ["The registry retires them", "A retirement record with a registry ID, a date and a serial range."],
  ["The allocation adds up", "Each member's share sums to the registry volume, checked before anything is issued."],
  ["The three records agree", "Invoice, registry and allocation. A mismatch stops the issue and names the two that disagree."],
];

export default async function CertificatePage() {
  const ctx = await getMemberContext();
  const gate = guardStage(ctx, "certificate");
  if (!gate.ok) {
    return (
      <MemberPage ctx={ctx} active="/membership/account/certificate" title="Certificate">
        <LockedStage ctx={ctx} required="certificate" gateReason={gate.reason} />
      </MemberPage>
    );
  }

  const certs = await store.certificates();
  const issued = certs.find((c) => c.member_id === ctx.member.id && ["issued","reissued"].includes(c.status));

  if(issued)return <MemberPage ctx={ctx} active="/membership/account/certificate" title="Retirement certificate"><Panel><SectionLabel>PRAN · {issued.fy}</SectionLabel><h2 className="my-4 font-display text-2xl">{ctx.member.full_name}</h2><p>Member {memberNo(ctx.member.member_no)} · {issued.tco2e} tCO₂e retired</p><p>Registry record {issued.registry_id}</p><p>Serial range {issued.serial_start} – {issued.serial_end}</p><p>Issued {issued.issued_at?.slice(0,10)} · Version {issued.version}</p><p className="break-all">ID {issued.id}</p><p className="break-all text-xs">{issued.content_hash}</p><a className="mt-4 inline-block underline" href={"/api/membership/certificate?id="+issued.id}>Download certificate PDF</a></Panel></MemberPage>;
  return (
    <MemberPage
      ctx={ctx}
      active="/membership/account/certificate"
      title="Your certificate."
      line={STATE_COPY.certificateNotIssued.body}
      meta={<Pill tone="wait">Not issued</Pill>}
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel className="border-dashed">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionLabel>Layout specimen</SectionLabel>
            <Pill tone="neutral">Specimen, not a certificate</Pill>
          </div>
          <div className="mt-6 rounded-card border border-pran-forest/15 bg-pran-cream p-6">
            <p className="text-[10.5px] uppercase tracking-[0.22em] text-pran-forest/45">
              Specimen. No certificate exists. Specimen.
            </p>
            <p className="mt-6 font-display text-xl font-medium text-pran-forest">
              PRAN Membership No. {memberNo(ctx.member.member_no)}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-pran-forest/70">
              Footprint for FY2026-27, measured under PRAN Personal Footprint Method v1; credits pooled and retired
              once, on a date that has not happened; serial range shown only from the registry record.
            </p>
            <p className="mt-6 text-[10.5px] uppercase tracking-[0.22em] text-pran-forest/35">
              Specimen. This is a drawing of a layout. Specimen.
            </p>
          </div>
          <p className="mt-4 text-[12px] leading-relaxed text-pran-forest/50">
            A convincing certificate that does not exist is the most dangerous artefact this product could produce,
            so the specimen is marked as one four times over.
          </p>
        </Panel>

        <div className="space-y-5">
          <Panel>
            <SectionLabel>What has to be true</SectionLabel>
            <ol className="mt-3 space-y-3">
              {PRECONDITIONS.map(([title, detail], i) => (
                <li key={title} className="flex gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pran-forest/10 text-[11px] font-medium text-pran-forest">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-medium text-pran-forest">{title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-pran-forest/60">{detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel>
            <SectionLabel>After issue</SectionLabel>
            <p className="mt-2 text-[13px] leading-relaxed text-pran-forest/70">
              The page becomes a document with a stable ID and a hash of its contents, plus an evidence pack: the
              invoice line, the registry record, the allocation table and the method version, in one file you can
              forward.
            </p>
          </Panel>
        </div>
      </div>
    </MemberPage>
  );
}
