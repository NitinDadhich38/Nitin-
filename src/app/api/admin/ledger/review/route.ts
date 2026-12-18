import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;
  const body = await readJson<{ ledgerId?: string }>(request);
  if (!body?.ledgerId) return json({ error: "Choose a ledger draft." }, 400);
  try {
    await store.reviewLedgerDraft({ ledgerId: body.ledgerId, reviewerId: caller.staff.id, reviewerName: caller.staff.name });
    return json({ ok: true, message: "Second-person review recorded for this draft." });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Review could not be recorded." }, 400);
  }
}
