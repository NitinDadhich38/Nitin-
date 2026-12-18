import { NextResponse } from "next/server";
import { z } from "zod";
import { limited } from "@/lib/membership-mail";
import { validateE164Phone } from "@/lib/membership/phone";
import { submitMembershipRequest } from "@/lib/membership/request-submission";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(6).max(30),
  city: z.string().trim().max(100).optional().nullable(),
  tier: z.enum(["household", "household-aviation", "not-sure"]),
  contact: z.enum(["whatsapp", "email", "call"]),
  referrer: z.string().trim().max(200).optional().nullable(),
  note: z.string().trim().max(1000).optional().nullable(),
  consent: z.literal(true),
  website_hp: z.string().optional(),
});

const TIER_TO_PLAN = {
  household: "one",
  "household-aviation": "two",
  "not-sure": "undecided",
} as const;

export async function POST(request: Request) {
  try {
    if (limited(request, "membership-request", 10, 600)) {
      return NextResponse.json({ ok: false, error: "Too many requests. Please wait a few minutes and try again." }, { status: 429 });
    }
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Please check the details and try again." }, { status: 400 });
    }
    const d = parsed.data;
    if (d.website_hp) return NextResponse.json({ ok: true });

    const phoneCheck = validateE164Phone(d.phone);
    if (!phoneCheck.ok) {
      return NextResponse.json({ ok: false, error: phoneCheck.error }, { status: 400 });
    }

    const origin = new URL(request.url).origin;
    const result = await submitMembershipRequest({
      origin,
      name: d.name,
      email: d.email,
      phone: phoneCheck.e164,
      city: d.city ?? null,
      planInterest: TIER_TO_PLAN[d.tier],
      contactPref: d.contact,
      invitedBy: d.referrer ?? null,
      note: d.note ?? null,
    });

    return NextResponse.json({
      ok: true,
      refCode: result.refCode,
      statusToken: result.request.status_token,
      statusUrl: `/membership/request/status?token=${encodeURIComponent(result.request.status_token)}`,
      mailState: result.mailState,
    });
  } catch (error) {
    console.error("[membership-request] error:", error);
    return NextResponse.json({ ok: false, error: "Could not save this request right now. Please try again." }, { status: 500 });
  }
}
