import { siteOrigin } from "@/lib/site-url";
import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const SITE_ORIGIN = siteOrigin;
const ALLOWED_DESTINATIONS = new Set([
  "/admin/board",
  "/membership/account",
  "/membership/account/intake",
  "/onboarding/kyc",
  "/reset-password",
]);

/** Exchange email link codes, then authorize the verified identity for its exact area. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const requested = searchParams.get("next") || "/membership/account";
  const next = ALLOWED_DESTINATIONS.has(requested) ? requested : "/membership/account";
  const adminArea = next.startsWith("/admin/");
  const memberArea = next.startsWith("/membership/");
  const failPath = adminArea ? "/admin/sign-in?error=verification_failed" : "/membership/sign-in?error=verification_failed";

  if (!code) return NextResponse.redirect(`${SITE_ORIGIN}${failPath}`);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email || !data.user.email_confirmed_at) return NextResponse.redirect(`${SITE_ORIGIN}${failPath}`);

  // Password reset and existing marketplace onboarding retain their existing callback use.
  if (!adminArea && !memberArea) return NextResponse.redirect(`${SITE_ORIGIN}${next}`);

  const adminDb = createAdminClient();
  if (adminArea) {
    const { data: staff } = await adminDb.from("staff").select("id").eq("user_id", data.user.id).eq("active", true).maybeSingle();
    if (!staff) {
      await supabase.auth.signOut();
      return NextResponse.redirect(`${SITE_ORIGIN}${failPath}`);
    }
    return NextResponse.redirect(`${SITE_ORIGIN}/admin/board`);
  }

  let { data: member } = await adminDb.from("member").select("id").eq("user_id", data.user.id).maybeSingle();
  if (!member) {
    const { data: unlinked } = await adminDb
      .from("member").select("id").eq("email", data.user.email.trim().toLowerCase()).is("user_id", null).maybeSingle();
    if (unlinked) {
      const { data: linked } = await adminDb.from("member").update({ user_id: data.user.id }).eq("id", unlinked.id).is("user_id", null).select("id").maybeSingle();
      member = linked;
    }
  }
  if (!member) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${SITE_ORIGIN}${failPath}`);
  }
  return NextResponse.redirect(`${SITE_ORIGIN}${next}`);
}
