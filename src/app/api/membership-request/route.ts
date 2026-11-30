import { NextResponse } from "next/server";
import { z } from "zod";
import { clean, limited, mailTeam } from "@/lib/membership-mail";

// Membership request: the details needed to reply and to prepare a first call.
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

const TIERS: Record<string, string> = {
  household: "Household plan",
  "household-aviation": "Household plan with private aviation",
  "not-sure": "Not sure yet",
};

export async function POST(request: Request) {
  try {
    if (limited(request, "membership-request", 5, 600)) {
      return NextResponse.json({ ok: false, error: "Too many requests. Please wait a few minutes and try again." }, { status: 429 });
    }
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Please check the details and try again." }, { status: 400 });
    }
    const d = parsed.data;
    if (d.website_hp) return NextResponse.json({ ok: true });
    const name = clean(d.name);
    const email = d.email.toLowerCase();
    const sent = await mailTeam({
      subject: `[PRAN Membership] Request: ${name}`,
      replyTo: email,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${clean(d.phone)}`,
        `City: ${d.city ? clean(d.city) : "-"}`,
        `Plan of interest: ${TIERS[d.tier]}`,
        `Prefers: ${d.contact}`,
        `Invited by / spoken for by: ${d.referrer ? clean(d.referrer) : "-"}`,
        "",
        d.note ? clean(d.note) : "(no note)",
      ].join("\n"),
      confirmTo: email,
      confirmSubject: "Your PRAN Membership request",
      confirmText: [
        `Hello ${name},`,
        "",
        "Thank you. We have your request for PRAN Membership. A person from PRAN will read it and reply personally, on the channel you chose.",
        "Nothing is charged by sending this request.",
        "",
        "PRAN",
        "https://pranglobal.com",
      ].join("\n"),
    });
    if (!sent) {
      return NextResponse.json({ ok: false, error: "We could not send this just now. Please use WhatsApp or write to us instead." }, { status: 503 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[membership-request] error:", error);
    return NextResponse.json({ ok: false, error: "We could not send this just now. Please use WhatsApp or write to us instead." }, { status: 500 });
  }
}
