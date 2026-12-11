import { json, readJson, refusal, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";
import type { Payment } from "@/lib/membership/types";

/** Records money that arrived. Append-only: a mistake is a reversing row. */
export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{
    memberId?: string;
    amount?: number | string;
    receivedOn?: string;
    reference?: string;
    method?: Payment["method"];
    reserve?: number | string;
    fee?: number | string;
  }>(request);

  if (!body?.memberId) return json({ error: "A member is required." }, 400);

  const result = await store.recordPayment({
    memberId: body.memberId,
    amount: Number(body.amount ?? 0),
    receivedOn: body.receivedOn || new Date().toISOString().slice(0, 10),
    reference: String(body.reference ?? ""),
    method: (body.method as Payment["method"]) || "neft",
    reserve: Number(body.reserve ?? 0),
    fee: Number(body.fee ?? 0),
    staffName: caller.staff.name,
  });
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Recorded. Rows are immutable; a correction is a reversing row." });
}
