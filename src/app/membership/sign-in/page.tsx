import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SignInForm } from "@/components/membership/sign-in-form";
import { SectionLabel } from "@/components/membership/ui";
import * as store from "@/lib/membership/local-store";
import { demoMode, getSession } from "@/lib/membership/session";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** M-01. One credential, no password, and the same reply whether or not the address is a member. */
export default async function SignInPage() {
  const session = getSession();
  if (session) {
    redirect(session.kind === "staff" ? "/admin/board" : "/membership/account");
  }
  const demo = demoMode();
  const member = demo ? await store.memberByNo(3) : null;
  const staff = demo ? (await store.staffList())[0] : null;

  return (
    <div className="min-h-screen bg-pran-cream">
      <div className="mx-auto flex max-w-[980px] flex-col gap-10 px-5 py-14 sm:px-8 lg:flex-row lg:gap-16 lg:py-24">
        <div className="lg:w-[46%]">
          <Link href="/membership" className="font-display text-lg font-semibold tracking-tight text-pran-forest">
            PRAN
          </Link>
          <SectionLabel className="mt-10">Membership</SectionLabel>
          <h1 className="mt-3 font-display text-[clamp(2rem,6vw,2.9rem)] font-medium leading-[1.05] tracking-tight text-pran-forest">
            Sign in.
          </h1>
          <p className="mt-5 max-w-[38ch] text-[15px] leading-relaxed text-pran-forest/75">
            No password anywhere. A single-use link goes to your email and expires in twenty minutes. Opening it on
            your phone signs that phone in, and does not sign out your laptop.
          </p>
          <dl className="mt-8 space-y-4 text-[13.5px] leading-relaxed text-pran-forest/65">
            <div>
              <dt className="font-medium text-pran-forest">Lost access</dt>
              <dd className="mt-1">
                Write to your named contact. They reissue an invitation after checking who you are, and every reissue
                is recorded.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-pran-forest">A PA or family office</dt>
              <dd className="mt-1">
                The same page. Their own email opens the member&apos;s account with only the permissions the member
                gave them.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-pran-forest">This page reveals nothing</dt>
              <dd className="mt-1">
                It never says whether an address belongs to a member, so it cannot be used to find out who is in the
                cohort.
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:w-[54%]">
          <div className="rounded-panel border border-pran-forest/12 bg-white p-6 shadow-[0_2px_4px_rgba(10,42,32,0.03),0_24px_48px_-32px_rgba(10,42,32,0.35)] sm:p-8">
            <SignInForm
              demo={demo}
              demoMemberEmail={member?.email ?? "member@example.com"}
              demoStaffEmail={staff?.email ?? "staff@example.com"}
            />
          </div>
          <p className="mt-4 text-center text-[12px] leading-relaxed text-pran-forest/45">
            Membership is by invitation. Nothing here is public, and no certificate exists before the March
            retirement is verified.
          </p>
        </div>
      </div>
    </div>
  );
}
