import { json, readJson, refusal, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/local-store";
import type { Stage } from "@/lib/membership/types";

/**
 * The approval that opens a member's next page.
 *
 * Three checks in order: a staff session, the member exists, and the transition
 * is the immediate next one with a submission behind it. The gate function is
 * the same one the member pages use, so a skip is refused here as well as there.
 */
export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ memberId?: string; toStage?: Stage; note?: string }>(request);
  if (!body?.memberId || !body.toStage) return json({ error: "A member and a step are required." }, 400);
  if (body.toStage === "intake") return json({ error: "The intake is the first step; nothing opens it." }, 400);

  const member = await store.memberById(body.memberId);
  if (!member) return json({ error: "No such member." }, 404);

  const result = await store.approveStage(
    member.id,
    body.toStage as "documents" | "footprint" | "certificate",
    caller.staff.name,
    body.note ?? null,
  );
  if (!result.ok) return refusal(result);
  return json({ ok: true, message: "Approved. The next page is open for the member now." });
}
