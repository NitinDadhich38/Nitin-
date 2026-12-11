import { NextResponse } from "next/server";

import { clearSessionCookie } from "@/lib/membership/session";

export async function POST() {
  clearSessionCookie();
  return NextResponse.json({ ok: true, message: "Signed out.", redirect: "/membership/sign-in" });
}
