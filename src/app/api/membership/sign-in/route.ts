import { NextResponse } from "next/server";

import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

import { json, readJson } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";
import { demoMode, setSessionCookie } from "@/lib/membership/session";

/**
 * Sign in.
 *
 * Local preview: the email names a row, and the cookie is issued. No email is
 * sent, and the page says so.
 * With Supabase configured: this route sends a magic link instead. Until the
 * adapter is wired it refuses rather than pretending to have sent one.
 */
export async function POST(request: Request) {
  const body = await readJson<{ email?: string; as?: "member" | "staff" }>(request);
  if (!body?.email) return json({ error: "An email address is required." }, 400);

  if (!demoMode()) {
    // Real sign-in: a single-use link to the address, and the same reply whether
    // or not the address belongs to a member.
    const supabase = createSupabaseServerClient();
    const origin = new URL(request.url).origin;
    const { error } = await supabase.auth.signInWithOtp({
      email: body.email.trim(),
      options: { emailRedirectTo: `${origin}/api/auth/callback?next=/membership/account` },
    });
    if (error) {
      return json(
        {
          error: `The sign-in email could not be sent: ${error.message}. Nothing was changed.`,
          code: "mail_failed",
        },
        502,
      );
    }
    return NextResponse.json({
      ok: true,
      message: "If that address belongs to a member, a link is on its way. The reply is the same either way.",
    });
  }

  const email = body.email.trim();
  if (body.as === "staff") {
    const staff = await store.staffByEmail(email);
    if (!staff) return json({ error: "No staff account with that address." }, 401);
    setSessionCookie({ kind: "staff", staffId: staff.id });
    return NextResponse.json({ ok: true, redirect: "/admin/board" });
  }

  const member = await store.memberByEmail(email);
  if (member) {
    setSessionCookie({ kind: "member", memberId: member.id });
    return NextResponse.json({ ok: true, redirect: "/membership/account" });
  }
  const staff = await store.staffByEmail(email);
  if (staff) {
    setSessionCookie({ kind: "staff", staffId: staff.id });
    return NextResponse.json({ ok: true, redirect: "/admin/board" });
  }
  return json({ error: "No account with that address." }, 401);
}
