import { json, memberCaller, readJson, refusal } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";
import type { Stage } from "@/lib/membership/types";

/** Hands a stage to PRAN. The gate is checked here, not in the browser. */
export async function POST(request: Request) {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ stage?: Stage; note?: string }>(request);
  const stage = body?.stage;
  if (!stage || !["intake", "documents", "footprint"].includes(stage)) {
    return json({ error: "Unknown step." }, 400);
  }

  const result = await store.submitStage(caller.member.id, stage as "intake" | "documents" | "footprint", body?.note ?? null);
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Sent to PRAN for approval. The next step opens when it is approved." });
}
