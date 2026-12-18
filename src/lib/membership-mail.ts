import { pranEmail, sender, teamAddress } from "./pran-email";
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

export async function sendMemberEmail(to: string, subject: string, text: string, internal = false, replyTo = teamAddress): Promise<boolean> {
  if (outboundDisabled() || !process.env.RESEND_API_KEY) return false;
  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    const result = await resend.emails.send({
      from: sender, to, replyTo, ...pranEmail(subject, text, internal),
    });
    if (result.error) console.error("[PRAN mail] provider rejected message", result.error.name);
    return Boolean(result.data?.id);
  } catch {
    console.error("[PRAN mail] provider unavailable");
    return false;
  }
}

export async function mailTeam(opts: {
  subject: string;
  text: string;
  replyTo?: string;
  confirmTo?: string;
  confirmSubject?: string;
  confirmText?: string;
}): Promise<boolean> {
  const accepted = await sendMemberEmail(teamAddress, opts.subject, opts.text, true, opts.replyTo);
  if (!accepted || !opts.confirmTo || !opts.confirmText) return accepted;
  return sendMemberEmail(opts.confirmTo, opts.confirmSubject || "PRAN Membership", opts.confirmText);
}
