import { siteOrigin } from "@/lib/site-url";
import { json, readJson, refusal, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import type { Stage } from "@/lib/membership/types";
import { sendMemberEmail } from "@/lib/membership-mail";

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
  if (caller.staff.role !== "owner") return json({ error: "Owner approval required." }, 403);

  const body = await readJson<{ memberId?: string; toStage?: Stage; note?: string }>(request);
  if (!body?.memberId || !body.toStage) return json({ error: "A member and a step are required." }, 400);
  if (body.toStage === "intake") return json({ error: "The intake is the first step; nothing opens it." }, 400);

  const member = await store.memberById(body.memberId);
  if (!member) return json({ error: "No such member." }, 404);

  const result = await store.approveStage(
    member.id,
    body.toStage as "documents" | "footprint" | "certificate",
    caller.staff.name,
    caller.staff.id,
    body.note ?? null,
  );
  if (!result.ok) return refusal(result);
  const memberName = member.full_name;
  const intro = body.toStage === "documents"
    ? "Your pre-interview information was accepted. The document checklist is now open in your account."
    : body.toStage === "footprint"
      ? "Your documents were reviewed. The next step is a PRAN interview to confirm the household and activity details before staff prepare the emissions ledger. The team will contact you to arrange the time."
      : "Your annual footprint report has been published. Open Reports & transfers in your private account to review it.";
  const emailSent = await sendMemberEmail(member.email, "A new PRAN membership step is ready", `Hello ${memberName},\n\n${intro}\n\nSign in at ${siteOrigin}/membership/sign-in\n\nPRAN`);
  return json({ ok: true, message: `Approved. The next page is open for the member. ${emailSent ? "Email sent." : "No email was sent; check mail configuration or local preview mode."}` });
}
