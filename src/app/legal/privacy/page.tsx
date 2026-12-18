import type { Metadata } from "next";
import { Prose, Callout } from "@/components/marketing/page-kit";
import { DocHeader } from "@/components/craft/mode-band";
import { pageImages } from "@/lib/images";
import { ReadingProgress } from "@/components/resources/reading-progress";

export const metadata: Metadata = {
  alternates: { canonical: "/legal/privacy" },
  title: "Privacy Policy",
  description:
    "How PRAN collects and uses information for internal platform, marketplace, and membership operations.",
};

// Draft for qualified privacy counsel review before production use.
const LAST_UPDATED = "12 December 2026";

export default function PrivacyPage() {
  return (
    <>
      <ReadingProgress />
      <DocHeader
        image={pageImages.legalHero}
        eyebrow="Legal"
        title="Privacy Policy"
        sub="What information is collected, why it is used, and how to contact us about it."
        meta={`Last updated ${LAST_UPDATED}`}
      />
      <Prose>
        <Callout>
          <strong>Summary.</strong> Information you provide is used for PRAN&rsquo;s
          internal operations: reviewing business verification and membership
          requests, administering accounts, preparing private estimates,
          supporting transactions, and protecting the service. We do not sell
          personal information or use it to build advertising profiles.
        </Callout>

        <h2>Information collected</h2>
        <p>Depending on how you use PRAN, information may include:</p>
        <ul>
          <li>
            <strong>Enquiries and requests:</strong> name, contact details,
            preferences, messages, and information you choose to provide.
          </li>
          <li>
            <strong>Business verification:</strong> business and representative
            details, ownership or authority information, and documents submitted
            for review.
          </li>
          <li>
            <strong>Personal membership:</strong> membership request answers,
            interview and follow-up information, account details, and any
            personal inputs or supporting material you choose to provide for an
            internal estimate.
          </li>
          <li>
            <strong>Transactions and accounts:</strong> relevant order,
            registry, payment-status, support, and account records.
          </li>
          <li>
            <strong>Technical and security data:</strong> basic device, log, and
            activity information needed to operate, troubleshoot, and protect
            the service.
          </li>
        </ul>

        <h2>How information is used</h2>
        <p>
          Information is used for PRAN&rsquo;s internal business operations,
          including to respond to enquiries; review and verify requests; conduct
          membership interviews and administer member accounts; prepare and
          maintain internal estimates; facilitate requested marketplace
          activity; provide support; keep necessary records; and detect fraud,
          abuse, or security incidents. Access is limited to people and systems
          that need the information for those purposes.
        </p>

        <h2>Service providers and required disclosures</h2>
        <p>
          The service relies on hosting, database, file storage, email, and other
          technical providers. They may process information needed to provide
          their services to PRAN, under their applicable terms and safeguards.
          Information may also be disclosed when required by law, to respond to
          valid legal process, or to protect people, accounts, and the service.
          PRAN does not sell personal information, use it for third-party
          advertising, or publish private request materials as public content.
        </p>

        <h2>Storage and retention</h2>
        <p>
          Information is stored using the systems needed to operate the service.
          It is kept only for as long as reasonably needed for the purposes
          described here, to maintain requested accounts and records, resolve
          disputes, enforce applicable terms, and meet legal obligations. The
          period depends on the type of information and why it was collected.
          When it is no longer needed, it is deleted or otherwise disposed of
          using reasonable procedures, subject to backups and legal holds.
        </p>

        <h2>Security</h2>
        <p>
          Reasonable technical and organisational safeguards are used to protect
          information. No online service or transmission can be guaranteed
          completely secure. Please contact us promptly if you believe your
          account or information has been exposed.
        </p>

        <h2>Your choices and requests</h2>
        <p>
          You may contact us to ask about, correct, or request deletion of
          personal information, or to withdraw a permission where processing is
          based on that permission. Some records may need to be retained or
          processed to operate an account, complete a requested service, address
          security, or meet legal obligations. We will review and respond to
          requests under applicable law.
        </p>

        <h2>Children</h2>
        <p>
          Personal membership is intended for adults. Please do not submit
          information about a child unless it is necessary and you are legally
          authorised to do so. Contact us if you believe information was
          submitted improperly.
        </p>

        <h2>Contact</h2>
        <p>
          For privacy questions or requests, email <a href="mailto:contact@pranglobal.com">contact@pranglobal.com</a>.
        </p>
      </Prose>
    </>
  );
}
