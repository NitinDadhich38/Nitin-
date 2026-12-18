import type { Factor } from "./types";

/**
 * Operational subset transcribed from PRAN Method v1 (11 Dec 2026).
 * The source document is explicitly a draft and these entries are not
 * independently verified. Do not add a category until a dated factor and its
 * scope/unit have been checked by a second reviewer.
 */
export const METHOD_FACTORS: Factor[] = [
  { key: "grid_in_2025_26", name: "Provisional India grid electricity", value: 0.675, unit: "kgCO2e/kWh", source: "CEA CO₂ Baseline Database", edition: "v22, FY 2025–26 (PRAN Method v1 transcription)" },
  { key: "t_and_d_2023_24", name: "Provisional India electricity T&D loss add-on", value: 0.1445, unit: "kgCO2e/kWh", source: "CEA General Review; 17.63% loss grossed to 21.4% of delivered use", edition: "2025 (PRAN Method v1 transcription)" },
  { key: "petrol_combustion", name: "Mineral petrol, tailpipe", value: 2.35372, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "petrol_upstream", name: "Mineral petrol, well-to-tank", value: 0.60664, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "diesel_combustion", name: "Mineral diesel, tailpipe", value: 2.66155, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "diesel_upstream", name: "Mineral diesel, well-to-tank", value: 0.62409, unit: "kgCO2e/litre", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "lpg_combustion", name: "LPG, combustion", value: 2.93936, unit: "kgCO2e/kg", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "lpg_upstream", name: "LPG, well-to-tank", value: 0.34929, unit: "kgCO2e/kg", source: "DESNZ greenhouse gas conversion factors", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "png_combustion", name: "PNG, combustion", value: 0.18231, unit: "kgCO2e/kWh", source: "DESNZ greenhouse gas conversion factors; gross CV basis", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "png_upstream", name: "PNG, well-to-tank", value: 0.03021, unit: "kgCO2e/kWh", source: "DESNZ greenhouse gas conversion factors; gross CV basis", edition: "2026 (PRAN Method v1 transcription)" },
  { key: "jet_l_2026", name: "Aviation turbine fuel, combustion without RF", value: 2.54269, unit: "kgCO2e/litre", source: "DESNZ Fuels, Aviation turbine fuel", edition: "2026 revised flat file" },
  { key: "jet_upstream", name: "Jet fuel, well-to-tank", value: 0.52817, unit: "kgCO2e/litre", source: "DESNZ WTT fuels", edition: "2026 revised flat file" },
  { key: "hotel_india", name: "Hotel room-night, India", value: 58.9, unit: "kgCO2e/room-night", source: "DESNZ Hotel stay", edition: "2026 row 29_600_4020_13_1" },
  { key: "documented_kg", name: "External calculation with evidence (kg CO2e)", value: 1, unit: "kgCO2e/kgCO2e", source: "Supplier report or attached calculation required", edition: "Record source, factor, quantity and share in evidence" },
  { key: "air_21_316_3161_11_1", name: "Domestic, to/from UK, Average passenger (no RF)", value: 0.13552, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3161_11_1" },
  { key: "air_21_316_3163_11_1", name: "Short-haul, to/from UK, Average passenger (no RF)", value: 0.07559, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3163_11_1" },
  { key: "air_21_316_3165_11_1", name: "Short-haul, to/from UK, Economy class (no RF)", value: 0.07435, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3165_11_1" },
  { key: "air_21_316_3167_11_1", name: "Short-haul, to/from UK, Business class (no RF)", value: 0.11152, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3167_11_1" },
  { key: "air_21_316_3169_11_1", name: "Long-haul, to/from UK, Average passenger (no RF)", value: 0.09043, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3169_11_1" },
  { key: "air_21_316_3171_11_1", name: "Long-haul, to/from UK, Economy class (no RF)", value: 0.06926, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3171_11_1" },
  { key: "air_21_316_3173_11_1", name: "Long-haul, to/from UK, Premium economy class (no RF)", value: 0.11081, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3173_11_1" },
  { key: "air_21_316_3175_11_1", name: "Long-haul, to/from UK, Business class (no RF)", value: 0.20083, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3175_11_1" },
  { key: "air_21_316_3177_11_1", name: "Long-haul, to/from UK, First class (no RF)", value: 0.27701, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3177_11_1" },
  { key: "air_21_316_3179_11_1", name: "International, to/from non-UK, Average passenger (no RF)", value: 0.0842, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3179_11_1" },
  { key: "air_21_316_3181_11_1", name: "International, to/from non-UK, Economy class (no RF)", value: 0.06449, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3181_11_1" },
  { key: "air_21_316_3183_11_1", name: "International, to/from non-UK, Premium economy class (no RF)", value: 0.10318, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3183_11_1" },
  { key: "air_21_316_3185_11_1", name: "International, to/from non-UK, Business class (no RF)", value: 0.18701, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3185_11_1" },
  { key: "air_21_316_3187_11_1", name: "International, to/from non-UK, First class (no RF)", value: 0.25794, unit: "kgCO2e/passenger-km", source: "DESNZ business travel, air", edition: "2026 row 21_316_3187_11_1" },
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
