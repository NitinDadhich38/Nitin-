import { json, memberCaller, readJson, refusal } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";

/** Saves one answer. The draft is on the server, so it survives a closed laptop. */
export async function POST(request: Request) {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ code?: string; value?: string }>(request);
  if (caller.stage !== "intake" || typeof body?.code !== "string" || body.code.length > 80 || typeof body.value !== "string" || body.value.length > 2000) return json({ error: "A question code is required." }, 400);

  const result = await store.saveIntakeAnswer(caller.member.id, body.code, body.value ?? "");
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Saved." });
}
