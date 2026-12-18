import { siteOrigin } from "@/lib/site-url";
import { z } from "zod";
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

  const money = z.union([z.string().trim(), z.number()]).transform(String)
    .pipe(z.string().regex(/^\d{1,12}(\.\d{1,2})?$/)).transform(Number);
  const parsed = z.object({
    requestId: z.string().min(1).max(80), fullName: z.string().trim().min(2).max(120),
    email: z.email(), phone: z.string().max(30), city: z.string().max(120).nullable(),
    plan: z.enum(["one","two"]), confirmed: z.literal(true),
    method: z.enum(["neft","rtgs","upi","cheque"]), reference: z.string().trim().min(1).max(120),
    amount: money, reserve: money, fee: money, receivedOn: z.iso.date(),
  }).safeParse(await readJson(request));
  if (!parsed.success) return json({ error: "Verify the applicant, payment date, reference and all three amounts." }, 400);
  const body = parsed.data;
  const paise = (v: number) => Math.round(v * 100);
  if (!body.amount || paise(body.amount) !== paise(body.fee) + paise(body.reserve) ||
      body.receivedOn > new Date(Date.now() + 19800000).toISOString().slice(0,10))
    return json({ error: "Check the transfer date and ensure fee plus reserve equals the positive payment." }, 400);

  const result = await store.createMember({
    requestId: body.requestId ?? null,
    fullName: String(body.fullName ?? ""),
    email: String(body.email ?? ""),
    phone: String(body.phone ?? ""),
    city: body.city ?? null,
    plan: body.plan === "one" ? "one" : "two",
    staffName: caller.staff.name, staffId: caller.staff.id,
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
  const signInUrl = `${siteOrigin}/membership/sign-in`;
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
