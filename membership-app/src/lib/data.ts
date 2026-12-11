"use client";

/**
 * The screens import their data from here. Which backend answers is decided at
 * build time: the demo build has the sample dataset compiled in, the uploadable
 * build has only the Supabase client. The demo code cannot reach the uploaded
 * site, because it is not in that bundle at all.
 */

import * as demo from "@/demo/store";
import * as live from "./data-live";

export const DEMO_MODE = process.env.NEXT_PUBLIC_PRAN_DEMO === "1";

const impl = (DEMO_MODE ? demo : live) as unknown as typeof live;

export const {
  adminLedgers,
  allMembers,
  approve,
  confirmAssumption,
  documents,
  intake,
  ledger,
  markUnavailable,
  myMember,
  myStaff,
  payments,
  pendingApprovals,
  poolNote,
  poolTotal,
  requests,
  saveAnswer,
  sendMagicLink,
  setRecognition,
  signOut,
  signedInEmail,
  stageState,
  submitStage,
} = impl;

export type {
  AdminLedger,
  Answer,
  AssumptionRow,
  DocumentRow,
  LedgerRow,
  Line,
  MemberRow,
  StaffRow,
} from "./data-live";
