import type { Metadata } from "next";
import { Prose, Callout } from "@/components/marketing/page-kit";
import { DocHeader } from "@/components/craft/mode-band";
import { pageImages } from "@/lib/images";
import { ReadingProgress } from "@/components/resources/reading-progress";

export const metadata: Metadata = {
  alternates: { canonical: "/legal/terms" },
  title: "Terms of Service",
  description:
    "Terms for marketplace business verification and personal membership requests.",
};

// Draft for qualified counsel review before production use.
const LAST_UPDATED = "12 December 2026";

export default function TermsPage() {
  return (
    <>
      <ReadingProgress />
      <DocHeader
        image={pageImages.legalHero}
        eyebrow="Legal"
        title="Terms of Service"
        sub="Rules for marketplace business verification and personal membership requests."
        meta={`Last updated ${LAST_UPDATED}`}
      />
      <Prose>
        <Callout>
          <strong>Summary.</strong> These terms cover marketplace business
          verification requests and personal membership requests. Submitting a
          request does not guarantee approval or create an account. If a
          personal membership request is accepted, its price and next steps are
          shared privately by email or phone before you decide whether to
          proceed.
        </Callout>

        <h2>1. Scope and eligibility</h2>
        <p>
          These terms apply when you browse or use PRAN, submit a marketplace
          business verification request, or request personal membership. You
          must be at least 18 years old. If you act for a business, you confirm
          that you are authorised to represent it. Additional written terms may
          apply to a specific service or transaction and will be provided before
          you commit.
        </p>

        <h2>2. Business verification and marketplace access</h2>
        <p>
          A business verification (KYC) submission is a request for review. You
          must provide accurate, current information and documents, have
          authority to submit them, and promptly correct material changes. We
          may request further information, verify details using appropriate
          sources, decline or pause a request, or limit access where information
          is incomplete, cannot be verified, or a legal or security concern
          arises. Submission or approval does not itself complete a purchase,
          guarantee a listing, or create a right to transact. Any transaction
          terms, prices, and charges will be presented separately before you
          commit.
        </p>

        <h2>3. Personal membership</h2>
        <p>
          A membership request may be reviewed and may include an interview or
          follow-up questions. Acceptance is not account activation. After
          acceptance, we will contact you by email or phone with the applicable
          price and next steps. You may decline. An account and personal
          dashboard access are provided only after required checks,
          confirmations, and any agreed payment are complete. Do not submit
          another person&rsquo;s personal information without their permission.
        </p>

        <h2>4. Marketplace information and transactions</h2>
        <p>
          Project, volume, vintage, availability, and pricing information may be
          supplied by sellers, registries, or other sources. It may change and
          should be checked before a transaction. Indicative information is not
          a binding offer. Any purchase, payment, delivery, cancellation, refund,
          tax, and settlement conditions will be set out in the transaction
          documents or payment instructions that apply to that transaction. Do
          not rely on a general website description as a guarantee of credit
          availability or transfer.
        </p>
        <p>
          Carbon credits are issued and tracked by the applicable registry and
          programme. PRAN does not act as an accredited verifier, validator,
          auditor, or registry. A certificate or record supplied through the
          platform describes only the event and information it expressly
          records. You are responsible for substantiating any environmental
          claim you make.
        </p>

        <h2>5. Private estimates</h2>
        <p>
          Any personal footprint or emissions estimate prepared through the
          private membership process is an internal estimate based on the
          information, factors, and assumptions recorded for it. It is not an
          audit, certification, or assurance opinion, and must not be presented
          as one. Estimates can change when inputs, factors, or methodology
          versions change. Please provide complete and accurate inputs and tell
          us about material corrections.
        </p>

        <h2>6. Acceptable use</h2>
        <p>You may not use PRAN to:</p>
        <ul>
          <li>submit false information or documents, or impersonate another person;</li>
          <li>access an account, system, or data without permission;</li>
          <li>scrape, resell, or redistribute platform content without permission;</li>
          <li>interfere with the platform or use it for an unlawful purpose.</li>
        </ul>
        <p>
          We may suspend or restrict access where these terms are breached, a
          request cannot be verified, or continued access creates a legal or
          security concern.
        </p>

        <h2>7. Platform content and availability</h2>
        <p>
          The platform and its software, design, and original content are
          protected by applicable intellectual property laws. You may use them
          only to access the offered services and for your own permitted
          business or membership activity. The platform is provided on an
          availability basis; features, listings, and services may change or be
          unavailable. Nothing here excludes a right or liability that cannot
          lawfully be excluded.
        </p>

        <h2>8. Changes, suspension, and disputes</h2>
        <p>
          We may update these terms and will publish the revised version with a
          new date. Material changes may also be communicated using the contact
          details you provided. You may stop using the platform at any time. We
          may suspend or end access where required by law, for a material breach,
          or to address a legal or security risk.
        </p>
        <p>
          These terms are governed by the laws of India, subject to mandatory
          legal protections and procedures that apply to you. Please contact us
          first so we can try to resolve a concern informally. Nothing in these
          terms limits a right or remedy that cannot lawfully be limited.
        </p>

        <h2>9. Contact</h2>
        <p>
          Questions about these terms: <a href="mailto:contact@pranglobal.com">contact@pranglobal.com</a>.
        </p>
      </Prose>
    </>
  );
}
