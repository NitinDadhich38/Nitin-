import { siteOrigin } from "@/lib/site-url";
import { json, memberCaller, readJson, refusal } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import type { Stage } from "@/lib/membership/types";
import { clean, mailTeam, sendMemberEmail } from "@/lib/membership-mail";

/** Hands a stage to PRAN. The gate is checked here, not in the browser. */
export async function POST(request: Request) {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ stage?: Stage; note?: string; confirmReadback?: boolean | string }>(request);
  if (body?.note != null && (typeof body.note !== "string" || body.note.length > 1500)) return json({ error: "Invalid note." }, 400);
  const stage = body?.stage;
  if (!stage || !["intake", "documents", "footprint"].includes(stage)) {
    return json({ error: "Unknown step." }, 400);
  }
  if (stage === "footprint" && body?.confirmReadback !== true && body?.confirmReadback !== "on") {
    return json({ error: "Please confirm that you reviewed the estimate and its assumptions before sending this step to PRAN." }, 400);
  }

  const result = await store.submitStage(caller.member.id, stage as "intake" | "documents" | "footprint", body?.note ?? null);
  if (!result.ok) return refusal(result);
  const adminUrl = `${siteOrigin}/admin/members/${caller.member.member_no}`;
  const mailSent = await mailTeam({
    subject: `PRAN member step submitted · ${caller.member.full_name} · ${stage}`,
    text: `${caller.member.full_name} (member ${caller.member.member_no}) submitted the ${stage} step. Review it in the admin workspace: ${adminUrl}.\n\nMember note: ${clean(body?.note?.trim() || "No note provided.")}`,
    replyTo: caller.member.email,
  }).catch(() => false);
  const memberMail = await sendMemberEmail(
    caller.member.email,
    "PRAN received your submission",
    `Hello ${caller.member.full_name},\n\nPRAN has received your ${stage} submission. The team will review it and email you when the next step is ready.\n\nPRAN`,
  );
  return json({ ok: true, message: `Sent to PRAN for review. ${mailSent && memberMail ? "Confirmation and team notification emails sent." : "Email is not configured or was suppressed in local preview; the submission is saved."}` });
}
