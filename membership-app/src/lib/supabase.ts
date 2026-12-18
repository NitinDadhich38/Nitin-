"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { readConfig } from "./config";

let client: SupabaseClient | null = null;

/**
 * One browser client, using the public anon key. Row-level security is the only
 * thing protecting one member from another, which is why every policy in
 * supabase/migrations/20261211000200_membership_static_access.sql exists.
 */
export function supabase(): SupabaseClient {
  if (client) return client;
  const { supabaseUrl, supabaseAnonKey } = readConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Not configured: put the Supabase URL and anon key in /membership-config.js.");
  }
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
