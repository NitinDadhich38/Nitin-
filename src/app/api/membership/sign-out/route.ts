import { NextResponse } from "next/server";

import { readJson } from "@/lib/membership/api";
import { clearSessionCookie, demoMode } from "@/lib/membership/session";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await readJson<{ to?: string }>(request);
  const redirectTo = body?.to === "/admin/sign-in" ? "/admin/sign-in" : "/membership/sign-in";
  await clearSessionCookie();
  if (!demoMode()) {
    await (await createSupabaseServerClient()).auth.signOut().catch(() => undefined);
  }
  return NextResponse.json({ ok: true, message: "Signed out.", redirect: redirectTo });
}
