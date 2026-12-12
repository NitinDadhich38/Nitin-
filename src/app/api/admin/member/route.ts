import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import type { Payment } from "@/lib/membership/types";
import { sendMemberEmail } from "@/lib/membership-mail";

/**
 * Creates a member. The payment is part of the same action, so there is no code
 * path that creates a member without money behind it.
 */
export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{
    requestId?: string | null;
    fullName?: string;
    email?: string;
    phone?: string;
    city?: string;
    plan?: "one" | "two";
    amount?: number | string;
    receivedOn?: string;
    reference?: string;
    method?: Payment["method"];
    reserve?: number | string;
    fee?: number | string;
  }>(request);

  if (!body) return json({ error: "Nothing to create." }, 400);

  const result = await store.createMember({
    requestId: body.requestId ?? null,
    fullName: String(body.fullName ?? ""),
    email: String(body.email ?? ""),
    phone: String(body.phone ?? ""),
    city: body.city ?? null,
    plan: body.plan === "one" ? "one" : "two",
    staffName: caller.staff.name,
    payment: {
      amount: Number(body.amount ?? 0),
      receivedOn: body.receivedOn || new Date().toISOString().slice(0, 10),
      reference: String(body.reference ?? ""),
      method: (body.method as Payment["method"]) || "neft",
      reserve: Number(body.reserve ?? 0),
      fee: Number(body.fee ?? 0),
    },
  });

  if (!result.ok) return json({ error: result.reason }, 400);
  const signInUrl = `${(process.env.NEXT_PUBLIC_SITE_URL || "https://pranglobal.com").replace(/\/$/, "")}/membership/sign-in`;
  const welcomeSent = await sendMemberEmail(
    result.member.email,
    "Your PRAN member access is ready",
    `Hello ${result.member.full_name},\n\nYour membership record is ready. To open your private account and complete the pre-interview information, visit:\n${signInUrl}\n\nEnter this email address to receive a secure sign-in link. Your interview and next steps will be arranged by the PRAN team.\n\nPRAN`,
  );
  return json({
    ok: true,
    memberNo: result.member.member_no,
    memberName: result.member.full_name,
    memberEmail: result.member.email,
    memberPhone: result.member.phone,
    welcomeEmailSent: welcomeSent,
    message: `Member ${String(result.member.member_no).padStart(3, "0")} created. ${welcomeSent ? "Welcome email sent with the sign-in link." : "Welcome email was not sent; check production mail configuration."}`,
  });
}
