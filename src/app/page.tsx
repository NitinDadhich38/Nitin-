import { siteOrigin } from "@/lib/site-url";
import { BeliefBand } from "@/components/marketing/belief-band";
import { Hero } from "@/components/marketing/hero";
import { MembershipTeaser } from "@/components/marketing/membership-teaser";
import { ProblemSection } from "@/components/marketing/problem-section";
import { MarketplaceSection } from "@/components/marketing/marketplace-section";
import { WhatWeDo } from "@/components/marketing/what-we-do";
import { TrustSection } from "@/components/marketing/trust-section";
import { ClosingCta } from "@/components/marketing/closing-cta";

/**
 * Section ids double as deep-link anchors and as capture targets for
 * scripts/shot.py, which reviews one section at a time at a real viewport.
 */
export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "PRAN",
        alternateName: "PRAN Global",
        url: siteOrigin + "/",
        publisher: { "@id": siteOrigin + "/#organization" },
      }) }} />
      <Hero />
      <BeliefBand
        scroll
        label="What we believe"
        statement="A market should be readable by the people it asks to trust it."
        line="PRAN is building the carbon market in the open: plain, checkable, and accountable."
      />
      <div id="membership">
        <MembershipTeaser />
      </div>
      <div id="problem">
        <ProblemSection />
      </div>
      <div id="marketplace">
        <MarketplaceSection />
      </div>
      <div id="what-we-do">
        <WhatWeDo />
      </div>
      <div id="trust">
        <TrustSection />
      </div>
      <div id="cta">
        <ClosingCta />
      </div>
    </>
  );
}
