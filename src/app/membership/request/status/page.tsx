import type { Metadata } from "next";
import Link from "next/link";

import { RequestStatusCard, RequestTokenSync } from "@/components/membership/request-status-card";
import * as store from "@/lib/membership/store";

export const metadata: Metadata = {
  title: "Membership request status",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function RequestStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const token = (await searchParams).token?.trim() ?? "";
  const req = token ? await store.requestByToken(token) : null;
  const statusUrl = token ? `/membership/request/status?token=${encodeURIComponent(token)}` : "/membership/request";

  return (
    <section className="min-h-[75vh] bg-pran-cream px-6 pb-28 pt-14 sm:pb-36">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-pran-forest/70">PRAN Membership</p>
        <h1 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.2rem)] font-medium leading-[1.06] tracking-[-0.03em] text-pran-forest">
          Request status.
        </h1>

        {!req ? (
          <div className="mt-8 rounded-[14px] border border-pran-forest/15 bg-white p-7">
            <p className="font-display text-xl font-medium text-pran-forest">Open your status link</p>
            <p className="mt-2 text-[14.5px] leading-relaxed text-pran-forest/70">
              {token
                ? "We could not match that status link. Please open the exact link from your confirmation screen or email."
                : "Use the private status link given when you submitted your request."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/membership/request"
                className="inline-flex h-11 items-center rounded-btn bg-pran-forest px-5 text-sm font-medium text-white hover:bg-pran-forest/90"
              >
                Request membership
              </Link>
              <Link
                href="/membership"
                className="inline-flex h-11 items-center rounded-btn border border-pran-forest/25 px-5 text-sm font-medium text-pran-forest hover:bg-pran-sand/60"
              >
                Back to membership
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            <RequestTokenSync token={token} />
            <RequestStatusCard req={req} statusUrl={statusUrl} variant="light" />
          </div>
        )}
      </div>
    </section>
  );
}
