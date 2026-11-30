import { NextResponse } from "next/server";
import { z } from "zod";
import { clean, limited, mailTeam } from "@/lib/membership-mail";

const t = (max: number) => z.string().trim().max(max).optional().nullable();

// Pre-interview intake. Sent after payment, with an access code PRAN shares.
const schema = z.object({
  code: z.string().trim().min(4).max(64),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30),
  household: t(600),
  homes: t(1200),
  power: t(800),
  vehicles: t(1200),
  commercialAir: t(1200),
  privateAir: t(1200),
  food: t(800),
  staff: t(800),
  business: t(1200),
  events: t(1200),
  donations: t(600),
  documents: t(600),
  recognition: z.enum(["public", "private", "ask-me-later"]),
  whatsappTime: t(200),
  language: t(100),
  anything: t(1500),
  consent: z.literal(true),
  website_hp: z.string().optional(),
});

const LABELS: [keyof z.infer<typeof schema>, string][] = [
  ["household", "Household (people, ages, who is covered)"],
  ["homes", "Homes (location, size, how long used each year)"],
  ["power", "Electricity, generators, fuel, cooling"],
  ["vehicles", "Vehicles (type, fuel, rough distance)"],
  ["commercialAir", "Commercial flights in the last 12 months"],
  ["privateAir", "Private or chartered flying in the last 12 months"],
  ["food", "Food and daily habits"],
  ["staff", "Household staff and their commute"],
  ["business", "Business travel and any business share to include"],
  ["events", "Events planned or held (type, guests, days, place)"],
  ["donations", "Existing sustainability or giving"],
  ["documents", "Records they can share (bills, travel history)"],
  ["whatsappTime", "Best time for WhatsApp / call"],
  ["language", "Language"],
  ["anything", "Anything else"],
];

export async function POST(request: Request) {
  try {
    if (limited(request, "membership-intake", 6, 900)) {
      return NextResponse.json({ ok: false, error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
    }
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Please check the details and try again." }, { status: 400 });
    }
    const d = parsed.data;
    if (d.website_hp) return NextResponse.json({ ok: true });
    const expected = process.env.MEMBERSHIP_ACCESS_CODE;
    if (!expected) {
      return NextResponse.json({ ok: false, error: "This form is not open yet. Please write to us on WhatsApp." }, { status: 503 });
    }
    if (d.code !== expected) {
      return NextResponse.json({ ok: false, error: "That access code was not recognised. Please check the message we sent you." }, { status: 403 });
    }
    const name = clean(d.name);
    const email = d.email.toLowerCase();
    const body = LABELS.map(([k, label]) => `${label}:\n${d[k] ? clean(String(d[k])) : "-"}`).join("\n\n");
    const sent = await mailTeam({
      subject: `[PRAN Membership] Intake: ${name}`,
      replyTo: email,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${clean(d.phone)}`,
        `Recognition choice: ${d.recognition}`,
        "",
        body,
      ].join("\n"),
      confirmTo: email,
      confirmSubject: "PRAN Membership: we have your details",
      confirmText: [
        `Hello ${name},`,
        "",
        "Thank you. We have your details and will read them before we speak, so the call starts with context. A person from PRAN will contact you on WhatsApp to set a time.",
        "",
        "PRAN",
      ].join("\n"),
    });
    if (!sent) {
      return NextResponse.json({ ok: false, error: "We could not send this just now. Please write to us on WhatsApp." }, { status: 503 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[membership-intake] error:", error);
    return NextResponse.json({ ok: false, error: "We could not send this just now. Please write to us on WhatsApp." }, { status: 500 });
  }
}
