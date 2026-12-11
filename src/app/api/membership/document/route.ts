import { json, memberCaller, readJson, refusal } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";
import { canOpenStage } from "@/lib/membership/stages";

export async function POST(request: Request) {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;

  const gate = canOpenStage("documents", caller.stage);
  if (!gate.ok) return refusal(gate);

  const body = await readJson<{ id?: string }>(request);
  if (!body?.id) return json({ error: "A document is required." }, 400);

  const result = await store.markDocumentUnavailable(body.id, caller.member.id);
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Recorded as unavailable. It becomes a stated limitation, not a guess." });
}
