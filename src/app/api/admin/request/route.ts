import { json, readJson, refusal, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ requestId?: string; decision?: "accepted" | "declined" }>(request);
  if (!body?.requestId || !body.decision) return json({ error: "A request and a decision are required." }, 400);

  const result = await store.decideRequest(body.requestId, body.decision, caller.staff.name);
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Recorded. Nothing is emailed to the person by this action." });
}
