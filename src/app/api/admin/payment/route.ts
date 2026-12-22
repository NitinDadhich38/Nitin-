import { json, readJson, refusal, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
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

  if (!body?.memberId || !["neft","rtgs"].includes(body.method ?? "") || typeof body.reference!=="string" || !body.reference.trim() || body.reference.length>120 || !body.receivedOn || !/^\d{4}-\d{2}-\d{2}$/.test(body.receivedOn) || body.receivedOn > new Date(Date.now()+19800000).toISOString().slice(0,10) || ![body.amount,body.reserve,body.fee].every(v=>/^\d{1,12}(\.\d{1,2})?$/.test(String(v))) || Number(body.amount)<=0) return json({ error: "Enter a bank transfer, date, reference and valid amounts." }, 400);

  const result = await store.recordPayment({
    memberId: body.memberId,
    amount: Number(body.amount ?? 0),
    receivedOn: body.receivedOn || new Date().toISOString().slice(0, 10),
    reference: String(body.reference ?? ""),
    method: (body.method as Payment["method"]) || "neft",
    reserve: Number(body.reserve ?? 0),
    fee: Number(body.fee ?? 0),
    staffName: caller.staff.name, staffId: caller.staff.id,
  });
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Recorded. Rows are immutable; a correction is a reversing row." });
}
