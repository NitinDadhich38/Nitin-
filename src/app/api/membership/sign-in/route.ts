import { siteOrigin } from "@/lib/site-url";
import { NextResponse } from "next/server";

import { json, readJson } from "@/lib/membership/api";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

const GENERIC_REPLY = "If this email is eligible, a sign-in link has been sent. Check your inbox.";

/**
 * Sign in.
 *
 * Email eligibility is checked before requesting a non-enumerating Supabase OTP.
 * No local or email-only session is ever issued.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "development" && process.env.PRAN_MEMBERSHIP_BACKEND === "local") return json({ error: "Email delivery is disabled in this local preview." }, 503);
  const body = await readJson<{ email?: string; as?: "member" | "staff" }>(request);
  if (!body?.email || typeof body.email !== "string" || body.email.length > 254) return json({ error: "Enter a valid email address." }, 400);
  const email = body.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
  const wantsStaff = body.as === "staff";
  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipLimit = checkRateLimit(`membership-signin-ip:${clientIp}`, 10, 10 * 60);
  if (!ipLimit.success) return NextResponse.json({ ok: true, message: GENERIC_REPLY });
  const requestLimit = checkRateLimit(`membership-signin-email:${email}`, 3, 10 * 60);
  if (!requestLimit.success) return NextResponse.json({ ok: true, message: GENERIC_REPLY });

  try {
    const admin = createAdminClient();
    let eligible = false;
    if (wantsStaff) {
      const { data } = await admin.from("staff").select("id").eq("email", email).eq("active", true).not("user_id", "is", null).maybeSingle();
      eligible = Boolean(data);
    } else {
      const { data } = await admin.from("member").select("id").eq("email", email).maybeSingle();
      eligible = Boolean(data);
    }

    if (eligible) {
      const origin = siteOrigin;
      const next = wantsStaff ? "/admin/board" : "/membership/account/intake";
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: !wantsStaff,
          emailRedirectTo: `${origin.replace(/\/$/, "")}/api/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      // Keep ineligible and provider response states indistinguishable to visitors.
      if (error) console.warn("[membership-sign-in] email delivery request failed:", error.message);
    }
    return NextResponse.json({ ok: true, message: GENERIC_REPLY });
  } catch (error) {
    console.error("[membership-sign-in] request failed:", error);
    // Avoid exposing whether a row exists or provider/configuration details.
    return NextResponse.json({ ok: true, message: GENERIC_REPLY });
  }
}
