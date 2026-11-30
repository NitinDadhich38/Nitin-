import { checkRateLimit } from "@/lib/rate-limit";

/** Strip markup-ish characters from free text before it goes into an email. */
export function clean(input: string): string {
  return input
    .replace(/[<>]/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+=/gi, "");
}

export function clientIp(request: Request): string {
  const f = request.headers.get("x-forwarded-for");
  return f ? f.split(",")[0].trim() : "127.0.0.1";
}

export function limited(request: Request, key: string, max: number, windowSec: number) {
  return !checkRateLimit(`${key}:${clientIp(request)}`, max, windowSec).success;
}

/**
 * Sends one plain-text email to the PRAN team. Returns false when email is not
 * configured, so callers can tell the visitor honestly instead of pretending.
 */
export async function mailTeam(opts: {
  subject: string;
  text: string;
  replyTo?: string;
  confirmTo?: string;
  confirmSubject?: string;
  confirmText?: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[membership] RESEND_API_KEY is not configured; message not delivered");
    return false;
  }
  const to = process.env.PRAN_TEAM_EMAIL || "contact@pranapp.in";
  const from = process.env.PRAN_FROM_EMAIL || "PRAN <onboarding@resend.dev>";
  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);
  await resend.emails.send({ from, to, replyTo: opts.replyTo, subject: opts.subject, text: opts.text });
  if (opts.confirmTo && opts.confirmText) {
    await resend.emails
      .send({ from, to: opts.confirmTo, subject: opts.confirmSubject || "PRAN Membership", text: opts.confirmText })
      .catch((err) => console.error("[membership] confirmation error:", err));
  }
  return true;
}
