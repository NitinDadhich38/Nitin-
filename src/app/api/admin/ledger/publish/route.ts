import { siteOrigin } from "@/lib/site-url";
import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import { sendMemberEmail } from "@/lib/membership-mail";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;
  if (caller.staff.role !== "owner") return json({ error: "Owner approval required." }, 403);
  const body = await readJson<{ ledgerId?: string }>(request);
  if (!body?.ledgerId) return json({ error: "Choose a ledger." }, 400);
  const ledger = await store.ledgerById(body.ledgerId);
  if (!ledger) return json({ error: "Ledger not found." }, 404);
  try {
    await store.publishLedger({ ledgerId: ledger.id, staffId: caller.staff.id, staffName: caller.staff.name });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Ledger could not be published." }, 400);
  }
  const member = await store.memberById(ledger.member_id);
  const emailSent = member ? await sendMemberEmail(
    member.email,
    "Your PRAN footprint estimate is ready for member review",
    `Hello ${member.full_name},\n\nYour PRAN footprint estimate for ${ledger.period_start ?? "the reporting period"} to ${ledger.period_end ?? ""} is ready in your private account for review. It includes its activity lines, factors, sources, working allowance and stated limitations. It remains a provisional internal estimate based on a method that has not yet had independent review; it is not an audit or verification opinion. Please confirm or correct the stated assumptions before sending the step back to PRAN.\n\nSign in at ${siteOrigin}/membership/sign-in\n\nPRAN`,
  ) : false;
  return json({ ok: true, message: `Estimate shared with the member for review. ${emailSent ? "Member emailed." : "Member email was not sent; check mail configuration or local preview mode."}` });
}
