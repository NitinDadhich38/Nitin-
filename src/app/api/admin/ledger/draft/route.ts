import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;
  const body = await readJson<{ memberId?: string }>(request);
  if (!body?.memberId) return json({ error: "Choose a member first." }, 400);
  try {
    const ledger = await store.createLedgerDraft({ memberId: body.memberId, staffId: caller.staff.id, staffName: caller.staff.name });
    return json({ ok: true, id: ledger.id, version: ledger.version });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Draft could not be created." }, 400);
  }
}
