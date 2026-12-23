import { InstallAdmin } from "@/components/admin/admin-dock";
import type { Metadata } from "next";
import Link from "next/link";

import { AdminSignInForm } from "@/components/admin/admin-sign-in-form";
import { SectionLabel } from "@/components/membership/ui";
import { Logo } from "@/components/shared/logo";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="min-h-screen bg-pran-paper">
      <div className="mx-auto flex max-w-[920px] flex-col gap-10 px-5 py-14 sm:px-8 lg:flex-row lg:gap-16 lg:py-24">
        <div className="lg:w-[46%]">
          <Link href="/" className="inline-block" aria-label="PRAN home">
            <Logo className="h-8 text-pran-forest" />
          </Link>
          <SectionLabel className="mt-10">Restricted area</SectionLabel>
          <h1 className="mt-3 font-display text-[clamp(2rem,5vw,2.75rem)] font-medium leading-[1.05] tracking-tight text-pran-forest">
            Staff sign in.
          </h1>
          <p className="mt-5 max-w-[38ch] text-[14.5px] leading-relaxed text-pran-forest/75">
            Enter the email linked to your active staff account. We&rsquo;ll send a single-use sign-in link if it is eligible.
          </p>
        </div>

        <div className="lg:w-[54%]">
          <div className="rounded-panel border border-pran-forest/12 bg-white p-6 shadow-[0_2px_4px_rgba(10,42,32,0.03),0_24px_48px_-32px_rgba(10,42,32,0.35)] sm:p-8">
            {(await searchParams).error === "verification_failed" && (
              <p className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-800">
                That sign-in link expired or was already used. Request a new one.
              </p>
            )}
            <AdminSignInForm />
            <InstallAdmin />
          </div>
        </div>
      </div>
    </div>
  );
}
