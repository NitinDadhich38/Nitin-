import Link from "next/link";

export const metadata = {
  title: "How to Measure a Household Carbon Footprint in India",
  description: "Learn how PRAN estimates a year of household emissions from energy, vehicles, flights and events, checks assumptions and records carbon credit retirement.",
  alternates: { canonical: "/membership/method" },
};

const steps = [
  ["Agree on the year and who it covers", "We choose twelve complete months and agree whether to cover you alone or your household. We separate company activity and investment portfolios. For shared homes and journeys, we agree on your share and record how it was chosen."],
  ["Start with a short conversation", "Which homes did you use? What changed this year? We discuss electricity, cooking, cooling, vehicles, flights, hotel stays, food and celebrations. Where relevant, we include charter flights, yachts and second homes. Rough answers are enough to begin."],
  ["Check the records", "A bill or travel statement usually tells us more than spending alone. We ask for relevant totals, with account numbers and unrelated details removed. We check for overlaps such as a car charged at home or a hotel stay already included in a wedding package."],
  ["Calculate and review", "We multiply each quantity by a factor for its unit, location and year, then apply your share. For example, 10 room nights in India at 58.9 kg CO₂e per room night give 589 kg CO₂e before allocation, using the UK government’s 2026 hotel factor. We show gaps, estimates and any planning allowance separately. You can challenge the assumptions."],
  ["Decide what to change", "We compare the largest sources and discuss practical reductions. For remaining emissions, PRAN can coordinate pooled carbon credit retirement. The gross estimate stays visible. We only report retirement after registry evidence and your allocation have been checked."],
];

export default function MethodPage() {
  return <main className="bg-pran-cream px-6 py-24 text-pran-forest">
    <article className="mx-auto max-w-3xl">
      <Link href="/membership" className="text-sm underline underline-offset-4">PRAN Membership</Link>
      <h1 className="my-8 font-display text-5xl tracking-tight">How we estimate your household carbon footprint</h1>
      <p className="mb-12 text-lg">A footprint is an estimate in tonnes of carbon dioxide equivalent (CO₂e). Its usefulness depends on knowing what went into it.</p>
      {steps.map(([title, body], i) => <section key={title} className="border-t border-pran-forest/20 py-7">
        <h2 className="mb-3 text-2xl font-medium">{i + 1}. {title}</h2>
        <p className="leading-7">{body}</p>
      </section>)}
      <p className="text-sm leading-6">We consult the <a className="underline" href="https://cea.nic.in/cdm-co2-baseline-database/?lang=en">Central Electricity Authority</a> for Indian electricity and the <a className="underline" href="https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026">UK government conversion factors</a> for selected fuels and travel. Where local data is missing, we explain any proxy used.</p>
      <Link className="mt-10 inline-block rounded-btn bg-pran-forest px-6 py-4 text-white" href="/membership/request">Request membership</Link>
    </article>
  </main>;
}
