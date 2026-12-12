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

function outboundDisabled(): boolean {
  return process.env.NODE_ENV !== "production" &&
    (process.env.PRAN_MEMBERSHIP_BACKEND === "local" || !process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export async function sendMemberEmail(to: string, subject: string, text: string): Promise<boolean> {
  if (outboundDisabled()) {
    console.info("[membership] local preview: outbound email suppressed");
    return false;
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: process.env.PRAN_FROM_EMAIL || "PRAN <onboarding@resend.dev>",
      to, subject, text,
    });
    if (result.error) {
      console.error("[membership] member email rejected:", result.error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[membership] member email failed:", error);
    return false;
  }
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
  if (outboundDisabled()) {
    console.info("[membership] local preview: outbound email suppressed");
    return false;
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[membership] RESEND_API_KEY is not configured; message not delivered");
    return false;
  }
  const to = process.env.PRAN_TEAM_EMAIL || "contact@pranglobal.com";
  const from = process.env.PRAN_FROM_EMAIL || "PRAN <onboarding@resend.dev>";
  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);
  const teamResult = await resend.emails.send({ from, to, replyTo: opts.replyTo, subject: opts.subject, text: opts.text });
  if (teamResult.error) {
    console.error("[membership] team email rejected:", teamResult.error.message);
    return false;
  }
  if (opts.confirmTo && opts.confirmText) {
    const confirmation = await resend.emails.send({
      from,
      to: opts.confirmTo,
      subject: opts.confirmSubject || "PRAN Membership",
      text: opts.confirmText,
    });
    if (confirmation.error) {
      console.error("[membership] confirmation email rejected:", confirmation.error.message);
      return false;
    }
  }
  return true;
}
