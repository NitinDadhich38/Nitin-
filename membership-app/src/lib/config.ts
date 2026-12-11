"use client";

/** Reads the file he edits: /membership-config.js, loaded before the app. */
export interface PranConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

declare global {
  interface Window {
    PRAN_CONFIG?: PranConfig;
  }
}

export function readConfig(): PranConfig {
  if (typeof window === "undefined") return { supabaseUrl: "", supabaseAnonKey: "" };
  const c = window.PRAN_CONFIG;
  return { supabaseUrl: c?.supabaseUrl?.trim() ?? "", supabaseAnonKey: c?.supabaseAnonKey?.trim() ?? "" };
}

export function isConfigured(): boolean {
  const { supabaseUrl, supabaseAnonKey } = readConfig();
  return Boolean(supabaseUrl && supabaseAnonKey);
}
