import { json, memberCaller, readJson, refusal } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";

export async function POST(request: Request) {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ id?: string; action?: "confirmed" | "corrected" }>(request);
  if (!body?.id || !body.action) return json({ error: "An assumption and an action are required." }, 400);
  if (caller.stage === "intake" || caller.stage === "documents") {
    return json({ error: "Your footprint is not open yet." }, 403);
  }

  const result = await store.confirmAssumption(body.id, caller.member.id, body.action);
  if (!result.ok) return refusal(result);
  return json({
    ok: true,
    message:
      body.action === "confirmed"
        ? "Recorded against this version of your footprint."
        : "Recorded. PRAN will correct it and reissue if the change is above five percent.",
  });
}
