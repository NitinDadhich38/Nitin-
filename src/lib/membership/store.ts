/**
 * One place the screens import their data from.
 *
 * Today there is one backend: the local file. When the Supabase project exists,
 * this module picks that backend instead and the screens do not change. Until
 * then, if Supabase keys are present but no adapter is wired, the app must say
 * so rather than half-work: see isSupabaseConfigured() and the notice on the
 * member and admin pages.
 */

import * as local from "./local-store";
import { demoMode } from "./session";

export type StoreMode = "local" | "supabase";

export function storeMode(): StoreMode {
  return demoMode() ? "local" : "supabase";
}

export function isSupabaseConfigured(): boolean {
  return !demoMode();
}

export const store = local;
export * from "./local-store";
