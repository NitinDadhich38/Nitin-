import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{
    requestId?: string;
    channel?: "whatsapp" | "email";
    subject?: string;
    message?: string;
  }>(request);

  if (!body?.requestId || !body.channel || !body.message?.trim()) {
    return json({ error: "A request, channel, and message are required." }, 400);
  }

  const req = await store.requestById(body.requestId);
  if (!req) return json({ error: "No such request." }, 404);

  const text = body.message.trim();
  const subject = body.subject?.trim() || `PRAN Membership — next step (Ref REQ-${req.id.slice(-6).toUpperCase()})`;

  if (body.channel === "email") {
    if (process.env.NODE_ENV !== "production" &&
      (process.env.PRAN_MEMBERSHIP_BACKEND === "local" || !process.env.NEXT_PUBLIC_SUPABASE_URL)) {
      return json({ error: "Outbound email is disabled in the local membership preview." }, 503);
    }
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return json(
        { error: "RESEND_API_KEY is not configured, so the email was not sent. Use Open in WhatsApp instead." },
        503,
      );
    }
    const from = process.env.PRAN_FROM_EMAIL || "PRAN <onboarding@resend.dev>";
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(apiKey);
      const res = await resend.emails.send({
        from,
        to: req.email,
        subject,
        text,
      });
      if (res.error) {
        return json({ error: `Email could not be sent: ${res.error.message}` }, 502);
      }
    } catch (err) {
      return json(
        { error: err instanceof Error ? err.message : "Email could not be sent right now." },
        502,
      );
    }
  }

  const entry = await store.logMessage({
    requestId: req.id,
    channel: body.channel,
    subject: body.channel === "email" ? subject : null,
    body: text,
    staffName: caller.staff.name,
  });

  return json({
    ok: true,
    entry,
    message:
      body.channel === "whatsapp"
        ? "Logged WhatsApp coordination. Nothing sends automatically until you press Send in WhatsApp."
        : `Coordination email sent to ${req.email} and logged.`,
  });
}
