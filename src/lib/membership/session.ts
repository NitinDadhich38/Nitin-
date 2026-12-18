/**
 * Who is looking at the page.
 *
 * Two kinds of session: a member (or their PA, which is a member session with
 * fewer permissions) and a staff member. Both are a signed cookie; the payload
 * names a row, and every page re-reads that row before rendering anything.
 *
 * In the local preview there is no Supabase, so the cookie is the credential.
 * With Supabase configured, the cookie is replaced by the Supabase session and
 * this module reads that instead. Nothing else changes.
 */

import crypto from "node:crypto";
import { cookies } from "next/headers";

export type Session =
  | { kind: "member"; memberId: string }
  | { kind: "staff"; staffId: string };

const COOKIE = "pran_ms_session";

export function demoMode(): boolean {
  // Never fall back to the demo identity/database in production. Missing live
  // configuration must fail closed instead of exposing seeded admin accounts.
  if (process.env.NODE_ENV === "production") return false;
  return process.env.PRAN_MEMBERSHIP_BACKEND === "local" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

function secret(): string {
  const value = process.env.MEMBERSHIP_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("A strong MEMBERSHIP_SESSION_SECRET is required.");
  return value;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encodeSession(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(raw: string | undefined): Session | null {
  if (!raw) return null;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return null;
  let expected: string;
  try { expected = sign(payload); } catch { return null; }
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (parsed.kind === "member" && parsed.memberId) return parsed;
    if (parsed.kind === "staff" && parsed.staffId) return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  return decodeSession((await cookies()).get(COOKIE)?.value);
}

export async function setSessionCookie(session: Session): Promise<void> {
  (await cookies()).set(COOKIE, encodeSession(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}
