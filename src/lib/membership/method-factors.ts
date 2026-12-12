import type { Factor } from "./types";

/**
 * Operational subset transcribed from PRAN Method v1 (11 Dec 2026).
 * The source document is explicitly a draft and these entries are not
 * independently verified. Do not add a category until a dated factor and its
 * scope/unit have been checked by a second reviewer.
 */
export const METHOD_FACTORS: Factor[] = [
  { key: "grid_in_2025_26", name: "India grid electricity", value: 0.675, unit: "kgCO2e/kWh", source: "CEA CO₂ Baseline Database", edition: "v22, FY 2025–26 (PRAN Method v1 transcription)" },
  { key: "t_and_d_2023_24", name: "India electricity T&D loss add-on", value: 0.1445, unit: "kgCO2e/kWh", source: "CEA General Review; 17.63% loss grossed to 21.4% of delivered use", edition: "2025 (PRAN Method v1 transcription)" },
  { key: "petrol_combustion", name: "Petrol, tailpipe", value: 2.35372, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "petrol_upstream", name: "Petrol, well-to-tank", value: 0.60664, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "diesel_combustion", name: "Diesel, tailpipe", value: 2.66155, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "diesel_upstream", name: "Diesel, well-to-tank", value: 0.62409, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "lpg_combustion", name: "LPG, combustion", value: 2.93936, unit: "kgCO2e/kg", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "lpg_upstream", name: "LPG, well-to-tank", value: 0.34929, unit: "kgCO2e/kg", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "png_combustion", name: "PNG, combustion", value: 0.18231, unit: "kgCO2e/kWh", source: "DESNZ greenhouse gas conversion factors; gross CV basis", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "png_upstream", name: "PNG, well-to-tank", value: 0.03021, unit: "kgCO2e/kWh", source: "DESNZ greenhouse gas conversion factors; gross CV basis", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "jet_combustion", name: "Jet fuel, combustion", value: 4.30649, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "jet_upstream", name: "Jet fuel, well-to-tank", value: 0.52817, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "flight_fallback", name: "Commercial flight fallback", value: 0.1928, unit: "kgCO2e/passenger-km", source: "DESNZ greenhouse gas conversion factors", edition: "2026; economy long-haul fallback only (PRAN Method v1 transcription)" },
  { key: "hotel_india", name: "Hotel room-night, India", value: 58.9, unit: "kgCO2e/room-night", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "food_survey_default", name: "Household food, survey default", value: 2.4, unit: "tCO2e/person-year", source: "Green et al. placeholder cited by PRAN Method v1", edition: "v1; class D placeholder; do not use where evidence is available" },
  { key: "r410a", name: "Refrigerant leakage, R410A", value: 1924, unit: "kgCO2e/kg", source: "IPCC AR5 GWP cited by PRAN Method v1", edition: "AR5; verify refrigerant mass and edition before use" },
  { key: "r32", name: "Refrigerant leakage, R32", value: 677, unit: "kgCO2e/kg", source: "IPCC AR5 GWP cited by PRAN Method v1", edition: "AR5; verify refrigerant mass and edition before use" },
  { key: "r134a", name: "Refrigerant leakage, R134a", value: 1300, unit: "kgCO2e/kg", source: "IPCC AR5 GWP cited by PRAN Method v1", edition: "AR5; verify refrigerant mass and edition before use" },
];

export const METHOD_UNCERTAINTY_PCT = { A: 5, B: 15, C: 30, D: 50 } as const;

export function methodFactor(key: string): Factor | undefined {
  return METHOD_FACTORS.find((factor) => factor.key === key);
}

export function calculateActivity(activity: number, factor: Factor): number {
  if (!Number.isFinite(activity) || activity < 0) throw new Error("Activity must be a finite non-negative number.");
  const tonnesFactor = factor.unit.startsWith("tCO2e/");
  return Math.round((activity * factor.value / (tonnesFactor ? 1 : 1000)) * 1000) / 1000;
}

export function isCompleteTwelveMonthPeriod(start: string, end: string): boolean {
  const a = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(start);
  const b = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(end);
  if (!a || !b) return false;
  const sy = Number(a[1]), sm = Number(a[2]), sd = Number(a[3]);
  const ey = Number(b[1]), em = Number(b[2]), ed = Number(b[3]);
  if (sy < 1900 || ey > 2200 || sd !== 1 || sm < 1 || sm > 12 || em < 1 || em > 12) return false;
  const endDay = new Date(Date.UTC(ey, em, 0)).getUTCDate();
  return (ey * 12 + em) - (sy * 12 + sm) === 11 && ed === endDay &&
    new Date(Date.UTC(sy, sm - 1, sd)).toISOString().slice(0, 10) === start &&
    new Date(Date.UTC(ey, em - 1, ed)).toISOString().slice(0, 10) === end;
}
