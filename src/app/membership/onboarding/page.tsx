import type { Metadata } from "next";
import { LightForm } from "@/components/membership/light-form";
import { lf } from "@/components/membership/light-styles";

export const metadata: Metadata = {
  title: "Your details",
  description: "Private details form for PRAN Members.",
  robots: { index: false, follow: false },
};

export default function MembershipOnboardingPage() {
  return (
    <section className="bg-pran-cream px-6 pb-28 pt-12 sm:pb-36">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-pran-forest/70">PRAN Membership</p>
        <h1 className="mt-5 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-medium leading-[1.05] tracking-[-0.03em] text-pran-forest">
          Your details.
        </h1>
        <p className="mt-5 max-w-[52ch] text-pran-forest/75">
          Give us what you can, in your own words. Rough answers are fine and anything can be left
          blank. We read it before we speak, so the conversation starts with context. A person from
          PRAN will then contact you on WhatsApp to set a time.
        </p>
        <div className="mt-10 rounded-[14px] border border-pran-forest/15 bg-pran-sand/60 p-6 sm:p-8">
          <LightForm
            endpoint="/api/membership-intake"
            submitLabel="Send my details"
            consentText="I agree that PRAN may use these details to prepare for our conversation and to estimate my footprint, as described in the"
            done={{
              title: "Thank you.",
              body: "We have your details and will read them before we speak. A person from PRAN will contact you on WhatsApp to set a time.",
            }}
          >
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">You</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={lf.label}>
                  Access code
                  <input name="code" required minLength={4} maxLength={64} autoComplete="off" className={lf.input} />
                  <span className="mt-1 block text-xs text-pran-forest/55">From the message we sent you.</span>
                </label>
                <label className={lf.label}>
                  Name
                  <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={lf.input} />
                </label>
                <label className={lf.label}>
                  Email
                  <input name="email" type="email" required maxLength={255} autoComplete="email" className={lf.input} />
                </label>
                <label className={lf.label}>
                  WhatsApp number, with country code
                  <input name="phone" type="tel" required maxLength={30} autoComplete="tel" className={lf.input} />
                </label>
              </div>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">About you</legend>
            <label className={lf.label}>
              Who is in your household, and who should the footprint cover?
              <textarea name="household" rows={3} maxLength={1500} placeholder="Number of adults and children, and anyone else you support" className={lf.input} />
            </label>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">Homes and energy</legend>
            <label className={lf.label}>
              Your homes
              <textarea name="homes" rows={3} maxLength={1500} placeholder="City, rough size, and how many months a year you use each" className={lf.input} />
            </label>
            <label className={lf.label}>
              Electricity, generators and cooling
              <textarea name="power" rows={3} maxLength={1500} placeholder="Generators, diesel use, air conditioning, solar if any" className={lf.input} />
            </label>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">Travel</legend>
            <label className={lf.label}>
              Vehicles
              <textarea name="vehicles" rows={3} maxLength={1500} placeholder="Type, fuel, and roughly how far each goes in a year" className={lf.input} />
            </label>
            <label className={lf.label}>
              Commercial flights, last 12 months
              <textarea name="commercialAir" rows={3} maxLength={1500} placeholder="Routes and class, as best you remember" className={lf.input} />
            </label>
            <label className={lf.label}>
              Private or chartered flying, last 12 months
              <textarea name="privateAir" rows={3} maxLength={1500} placeholder="Aircraft, hours or routes, owned or chartered. Leave blank if none" className={lf.input} />
            </label>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">Daily life</legend>
            <label className={lf.label}>
              Food and daily habits
              <textarea name="food" rows={3} maxLength={1500} placeholder="Diet, eating out, anything you would like counted" className={lf.input} />
            </label>
            <label className={lf.label}>
              Household staff
              <textarea name="staff" rows={3} maxLength={1500} placeholder="How many, and how they travel to work" className={lf.input} />
            </label>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">Business and events</legend>
            <label className={lf.label}>
              Business travel, and any business share to include
              <textarea name="business" rows={3} maxLength={1500} placeholder="" className={lf.input} />
            </label>
            <label className={lf.label}>
              Events planned or held
              <textarea name="events" rows={3} maxLength={1500} placeholder="Type, number of guests, days, place. For example a wedding in Udaipur, 400 guests, 3 days" className={lf.input} />
            </label>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">Records and preferences</legend>
            <label className={lf.label}>
              Anything you already do for the environment or give to
              <textarea name="donations" rows={2} maxLength={1500} placeholder="" className={lf.input} />
            </label>
            <label className={lf.label}>
              Records you could share if asked
              <textarea name="documents" rows={2} maxLength={1500} placeholder="Electricity bills, travel history, charter invoices" className={lf.input} />
            </label>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="font-display text-xl font-medium text-pran-forest">How you would like it handled</legend>
              <label className={lf.label}>
                If PRAN ever acknowledges your year, how should it appear?
                <select name="recognition" required defaultValue="" className={lf.input}>
                  <option value="" disabled>Choose one</option>
                  <option value="private">Private, only to me</option>
                  <option value="public">Public, with my name</option>
                  <option value="ask-me-later">Decide later, ask me first</option>
                </select>
              </label>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={lf.label}>
                  Best time for WhatsApp or a call
                  <input name="whatsappTime" maxLength={200} className={lf.input} />
                </label>
                <label className={lf.label}>
                  Language
                  <input name="language" maxLength={100} className={lf.input} />
                </label>
              </div>
              <label className={lf.label}>
                Anything else we should know
                <textarea name="anything" rows={3} maxLength={1500} className={lf.input} />
              </label>
            </fieldset>
          </LightForm>
        </div>
      </div>
    </section>
  );
}
