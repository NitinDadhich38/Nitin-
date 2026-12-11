/**
 * One place the screens import their data from.
 *
 * With no Supabase keys the local JSON file answers (the preview). With keys it
 * is the Supabase backend, using the schema in supabase/migrations. The screens
 * are identical either way, and the gate rules are the same functions in both,
 * so switching backends cannot change who may see what.
 */

import * as local from "./local-store";
import { demoMode } from "./session";
import * as supa from "./supabase-store";

export type StoreMode = "local" | "supabase";

export function storeMode(): StoreMode {
  return demoMode() ? "local" : "supabase";
}

export function isSupabaseConfigured(): boolean {
  return !demoMode();
}

/** Selected once per process: the environment does not change while it runs. */
const impl: typeof local = demoMode() ? local : (supa as unknown as typeof local);

export const {
  activity,
  allDocuments,
  allLedgers,
  approveStage,
  askForRenewal,
  certificates,
  confirmAssumption,
  createMember,
  decideRequest,
  deriveStatus,
  documents,
  intake,
  ledgerById,
  ledgerFor,
  listMembers,
  markDocumentUnavailable,
  memberByEmail,
  memberById,
  memberByNo,
  memberByUserId,
  payments,
  pendingApprovals,
  pool,
  poolNote,
  readiness,
  recordPayment,
  requests,
  resetLocalData,
  saveIntakeAnswer,
  setRecognition,
  staffByEmail,
  staffById,
  staffByUserId,
  staffList,
  stageState,
  submitStage,
  themeFor,
  timeline,
} = impl;

export type { Db } from "./local-store";
export type PoolView = Awaited<ReturnType<typeof pool>>;
