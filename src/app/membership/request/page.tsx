import type { Metadata } from "next";
import Link from "next/link";
import { LightForm } from "@/components/membership/light-form";
import { lf } from "@/components/membership/light-styles";

export const metadata: Metadata = {
  title: "Request membership",
  description: "Tell PRAN a little about yourself. A person will reply personally.",
};

export default function RequestMembershipPage() {
  return (
    <section className="bg-pran-cream px-6 pb-28 pt-12 sm:pb-36">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-pran-forest/70">PRAN Membership</p>
        <h1 className="mt-5 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-medium leading-[1.05] tracking-[-0.03em] text-pran-forest">
          Request membership.
        </h1>
        <p className="mt-5 max-w-[52ch] text-pran-forest/75">
          Membership is by invitation and stays small. Tell us a little about yourself and a person
          will reply personally. Sending this does not charge you or commit you to anything.
        </p>
        <div className="mt-10 rounded-[14px] border border-pran-forest/15 bg-pran-sand/60 p-6 sm:p-8">
          <LightForm
            endpoint="/api/membership-request"
            submitLabel="Send my request"
            done={{
              title: "Thank you.",
              body: "We have your request. A person from PRAN will read it and reply on the channel you chose. Nothing has been charged.",
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <label className={lf.label}>
                Name
                <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={lf.input} />
              </label>
              <label className={lf.label}>
                Email
                <input name="email" type="email" required maxLength={255} autoComplete="email" className={lf.input} />
              </label>
              <label className={lf.label}>
                Phone, with country code
                <input name="phone" type="tel" required minLength={6} maxLength={30} autoComplete="tel" className={lf.input} />
              </label>
              <label className={lf.label}>
                City (optional)
                <input name="city" maxLength={100} autoComplete="address-level2" className={lf.input} />
              </label>
              <label className={lf.label}>
                Plan you are considering
                <select name="tier" required defaultValue="" className={lf.input}>
                  <option value="" disabled>Choose one</option>
                  <option value="household">Household plan</option>
                  <option value="household-aviation">Household plan with private aviation</option>
                  <option value="not-sure">Not sure yet</option>
                </select>
              </label>
              <label className={lf.label}>
                Best way to reach you
                <select name="contact" required defaultValue="" className={lf.input}>
                  <option value="" disabled>Choose one</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="call">A phone call</option>
                </select>
              </label>
            </div>
            <label className={lf.label}>
              Who invited you, or spoke for you (optional)
              <input name="referrer" maxLength={200} className={lf.input} />
            </label>
            <label className={lf.label}>
              Anything you would like us to know (optional)
              <textarea name="note" rows={3} maxLength={1000} className={lf.input} />
            </label>
          </LightForm>
        </div>
        <p className="mt-8 text-sm text-pran-forest/60">
          Already invited and paid?{" "}
          <Link href="/membership/sign-in" className="underline underline-offset-2">Sign in to your member account</Link>.
          {" "}Already sent a request? Open the private status link from your confirmation email.{" "}
          <Link href="/membership" className="underline underline-offset-2">Back to membership</Link>
        </p>
      </div>
    </section>
  );
}
