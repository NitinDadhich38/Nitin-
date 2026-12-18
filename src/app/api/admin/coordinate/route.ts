import { sendMemberEmail } from "@/lib/membership-mail";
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

  if (req.decision !== "accepted") return json({ error: "Approve the request first." }, 409);
  const text = body.message.trim();
  const subject = body.subject?.trim() || `PRAN Membership — next step (Ref REQ-${req.id.slice(-6).toUpperCase()})`;

  if (body.channel === "email" && !await sendMemberEmail(req.email, subject, text)) {
    return json({ error: "Email unavailable. Please check mail configuration or coordinate through WhatsApp." }, 502);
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
