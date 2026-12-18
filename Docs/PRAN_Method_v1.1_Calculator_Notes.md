# PRAN personal footprint calculator — v1.1 implementation notes

**Status:** internal working addendum to *PRAN Personal Footprint Method v1* (11 December 2026). The source method identifies itself as a founder-review draft and has not been independently reviewed. This addendum makes the calculator’s arithmetic and known limits explicit; it is not an assurance statement, audit opinion, or claim that the method is complete. This implementation supports internal workflow development and member readback only; the current factor set is not ready to support a reviewed or assurance-grade client result.

## What the private calculator does

The staff-only worksheet stores a draft ledger for one member and reporting year. Each line records activity, unit, selected factor and edition, class, source note, operator and whether it is excluded. For a factor stated in kgCO₂e per activity unit:

`line tCO₂e = activity × factor ÷ 1,000`

For the household-food survey placeholder stated in tCO₂e per person-year, the calculator multiplies directly without a kg-to-tonne conversion. Line results are rounded to 0.001 t before totaling. Excluded lines remain visible but do not enter the central estimate or allowance. The whole-tonne coverage quantity is `ceil(central estimate + allowance)`; it is not a credit issuance or credit purchase.

The member view remains read-only. It can display a published ledger after staff preparation, member readback and human sign-off. It does not infer quantities from the pre-interview questionnaire or publish a number automatically.

## Method corrections and explicit rules

1. **One reporting period:** use the latest complete, continuous 12-month period ending before the interview. Record exact start and end dates, household changes, missing months and any adjustment. Do not mix “January–December” with “latest 12 months” in one ledger. If a complete year cannot be evidenced, label the estimate and disclose the gap rather than implying full-year coverage.
2. **Interview duration:** the module schedule sums to 48 minutes; private aviation and event follow-up add about 12 minutes. Set the normal booking to 50 minutes and reserve 60 minutes for those follow-ups. The earlier 45-minute cover line is not consistent with its own run sheet.
3. **Uncertainty terminology:** the v1 A/B/C/D percentages (5/15/30/50%) are design assumptions, not empirically estimated errors, confidence bounds or validated assurance levels. v1’s half-RSS formula assumed independent errors and its 10% cap could understate shared factor, method and reporting-period errors. New v1.1 drafts therefore show a **working input allowance** equal to the uncapped sum of each included line’s `absolute tCO₂e × class percentage`. This is deliberately transparent and conservative relative to the line allowances, but it still does not quantify omitted categories or systematic factor error. Do not call it a confidence interval or claim it guarantees an upper bound.
4. **Historic ledgers:** a v1 ledger keeps its original half-RSS calculation when read. It is not silently rewritten by v1.1. A correction is a new version with its own method/factor stamp. Whole-tonne coverage is rounded upward as the method requires.
5. **Power and T&D:** the PDF’s 0.675 kgCO₂e/kWh grid value and 0.1445 kgCO₂e/kWh T&D add-on are transcribed separately. The add-on represents the stated gross-up of delivered electricity for losses; include it only once and retain the basis in the evidence note. Do not add another transmission loss factor from a second source without reconciling boundaries.
6. **Flights:** use current itinerary/cabin-specific ICAO calculations where the required itinerary data and current method are available. The founder-review PDF cites ICAO ICEC methodology v13.1 (August 2024); ICAO now describes ICEC as version 2026 and offers an API. The single DESNZ economy long-haul factor in this calculator is an unvalidated coarse fallback, not a universal flight factor; do not use it for a client result without explicit methodological approval. The PDF’s 70% non-CO₂ uplift is shown as a separate optional sensitivity and must not be merged into the core CO₂ result: ICAO currently calculates engine CO₂ only and says it does not apply RFI or another non-CO₂ multiplier because scientific consensus has not been reached.
7. **Geographic fit:** the PDF transcribes UK DESNZ factors for several fuel, hotel and travel activities, then applies them to members in India. DESNZ describes its 2026 factors as for UK activities and says use for other purposes is at the user's risk. This geographic mismatch can materially affect results. The calculator preserves the citation but does not relabel these factors as India-specific; they require a boundary-specific suitability decision or replacement with defensible India-relevant factors before client use. India electricity is attributed separately to CEA, but its grid-average/generation boundary and the T&D gross-up still need confirmation.
8. **Evidence classes:** A/B/C/D communicate input quality only. They do not prove that the selected factor is correct. Every line needs a source note; the reviewer should tie evidence to the reporting period, reconcile subtotals and re-perform the three largest lines. A survey default (D) must be clearly visible and should be replaced when better evidence is available.
9. **Scope gaps:** the calculator does not silently estimate foreign-home electricity, all food groups, general purchases, water/waste, yachts/boats/helicopters, or other categories without an approved factor. These must be listed as limitations or handled through a separately approved, documented factor set. Company-reported activity must not also be counted in a personal ledger.

## Source/factor register currently transcribed

The private draft calculator contains the factors below as transcribed from the founder-review PDF. This list is not a substitute for validating the official source worksheet, factor boundaries, GWP edition, and unit before a ledger is published:

| Activity | Factor | Status/limitation |
| --- | ---: | --- |
| India grid electricity | 0.675 kgCO₂e/kWh | CEA v22 transcription; confirm source page, year and delivered/generation basis |
| India electricity T&D add-on | 0.1445 kgCO₂e/kWh | Gross-up described in PDF; ensure not duplicated |
| Petrol combustion / upstream | 2.35372 / 0.60664 kgCO₂e/L | DESNZ 2026 transcription |
| Diesel combustion / upstream | 2.66155 / 0.62409 kgCO₂e/L | DESNZ 2026 transcription |
| LPG combustion / upstream | 2.93936 / 0.34929 kgCO₂e/kg | DESNZ 2026 transcription |
| PNG combustion / upstream | 0.18231 / 0.03021 kgCO₂e/kWh | Gross CV basis; retain the same basis in activity data |
| Jet fuel combustion / upstream | 4.30649 / 0.52817 kgCO₂e/L | DESNZ 2026 transcription |
| Commercial flight fallback | 0.1928 kgCO₂e/passenger-km | Economy long-haul fallback only; not a substitute for itinerary/cabin calculation |
| Hotel, India | 58.9 kgCO₂e/room-night | Other country factors are not in this operational subset |
| Food survey default | 2.4 tCO₂e/person-year | Placeholder, class D; not a measured food ledger |
| Refrigerants R410A / R32 / R134a | 1,924 / 677 / 1,300 kgCO₂e/kg | AR5 values transcribed from PDF; verify edition and actual leaked mass |

## Release gates before any client result is presented as reviewed

- Independently verify each factor against the cited official source and preserve a dated source copy/hash in the factor register.
- Replace the PDF's 2024 ICEC reference with the applicable current ICAO ICEC 2026 process or a licensed API integration; validate an India-specific factor set for categories currently populated with UK DESNZ values.
- Review the reporting boundary and complete-year coverage with the member; disclose exclusions, missing data and company overlap.
- Re-perform the largest three lines from source evidence, run the method’s sample regression, and retain the evidence references.
- Separate preparer and reviewer; do not describe same-person review as independent.
- Explain central estimate and working allowance separately. Obtain member readback before publication.
- Obtain an external methodological review of the source method and this addendum, including the proposed additive allowance. Until then, results are internal estimates only.

## Known issues that remain open

- The PDF’s worked-example arithmetic and source factors still need an independent line-by-line recalculation from the original factor workbook.
- The factors are draft transcriptions, and the UK DESNZ subset is geographically mismatched for Indian activity unless each use is specifically justified. The calculator records the source edition and warnings but cannot validate the source workbook or factor boundaries by itself.
- ICEC's published 2026 interface/API is newer than the v13.1 (2024) methodology cited by the PDF. An API integration requires applicable ICAO access terms and credentials; this draft calculator does not claim ICAO calculation precision.
- Factor classes are unvalidated and their percentage tolerances have no empirical calibration.
- The additive allowance does not capture missing scope, common factor uncertainty, structural uncertainty, or uncertainty in the boundaries themselves.
- The calculator is an operational draft-line entry tool; it is not yet a factor-governance workflow, evidence-upload/reconciliation tool, uncertainty study, or external assurance process.
- The PDF’s proposed 70% non-CO₂ flight uplift needs a documented basis and jurisdiction/claim policy before use in a published total.

## Official references checked for this addendum

- [UK Government 2026 greenhouse gas reporting conversion factors](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) — official page says the factors are for UK activities and records the July 2026 flat-file correction.
- [Central Electricity Authority CO₂ Baseline Database reports](https://cea.nic.in/cdm-co2-baseline-view?heading=CDM-CO%E2%82%82+Baseline+Database+Reports&headingHi=CDM-CO%E2%82%82+%E0%A4%AC%E0%A5%87%E0%A4%B8%E0%A4%B2%E0%A4%BE%E0%A4%87%E0%A4%A8+%E0%A4%A1%E0%A5%87%E0%A4%9F%E0%A4%BE%E0%A4%AC%E0%A5%87%E0%A4%B8+%E0%A4%B0%E0%A4%BF%E0%A4%AA%E0%A5%8B%E0%A4%B0%E0%A5%8D%E0%A4%9F%E0%A5%8B%E0%A4%82&lang=en&mappingId=234) — lists the baseline database releases, including v22.0; the value transcribed into the app still needs workbook-level confirmation.
- [ICAO ICEC page](https://www.icao.int/environmental-protection/environmental-tools/icec) — describes ICEC (2026 version), airport-pair and cabin-class estimates.
- [ICAO ICEC FAQ](https://icec.icao.int/FAQ) — explains the current CO₂-only boundary and why ICAO does not use a non-CO₂ multiplier.
- [ICAO ICEC API information](https://www.icao.int/environmental-protection/environmental-tools/icec/api) — describes API access, limits and licensing requirements.
