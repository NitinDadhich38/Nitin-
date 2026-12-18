import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/admin-page";
import { EmptyState, Panel, RuleList, SectionLabel } from "@/components/membership/ui";
import { getStaffContext } from "@/lib/membership/access";

export const metadata: Metadata = { title: "Certificates", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CertificatesPage() {
  const ctx = await getStaffContext();
  return (
    <AdminPage
      ctx={ctx}
      active="/admin/certificates"
      title="Certificates."
      line="Generated from the match, never from a template by hand. The generator can only print fields that exist in records."
      rail={
        <RuleList
          items={[
            ["May print", "Name (only if public), number, tonnes, serial range, retirement date, registry ID, method version, verifier status."],
            ["May never print", "A date that has not happened, a claim not in the method, a verifier who has not signed."],
            ["Reissue creates a version", "The earlier certificate stays visible so a member can see what changed."],
          ]}
        />
      }
    >
      <EmptyState
        title="No certificates exist"
        body="None can before the March retirement is verified and the three records agree. A certificate issued early would be the single most damaging document this product could produce."
      />
      <Panel className="mt-5">
        <SectionLabel>What has to pass first</SectionLabel>
        <p className="mt-2 text-[13px] leading-relaxed text-pran-forest/75">
          The three-record match: invoice volume equals registry volume, the allocations sum to it, and each serial range
          length equals its tonnes. A mismatch stops the issue and names the two records that disagree.
        </p>
      </Panel>
    </AdminPage>
  );
}
