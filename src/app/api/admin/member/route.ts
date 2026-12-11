import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";
import type { Payment } from "@/lib/membership/types";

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
  return json({
    ok: true,
    message: `Member ${String(result.member.member_no).padStart(3, "0")} created. An invitation goes out; no invoice is sent.`,
    memberNo: result.member.member_no,
  });
}
