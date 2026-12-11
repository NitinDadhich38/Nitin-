import { NextResponse } from "next/server";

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
    return json(
      {
        error:
          "Email sign-in is not connected yet in this build. The Supabase project, its keys and the magic-link template arrive on 20 December; until then the app runs in local preview.",
        code: "supabase_not_wired",
      },
      503,
    );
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
