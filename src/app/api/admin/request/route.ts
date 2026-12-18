import { json, readJson, refusal, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import { sendMemberEmail } from "@/lib/membership-mail";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;

  const body = await readJson<{ requestId?: string; decision?: "accepted" | "declined"; note?: string }>(request);
  if (!body?.requestId || !["accepted", "declined"].includes(body.decision ?? "") || !body.decision || (body.note != null && (typeof body.note !== "string" || body.note.length > 1500))) return json({ error: "A request and a decision are required." }, 400);

  const result = await store.decideRequest(body.requestId, body.decision, caller.staff.name, caller.staff.id, body.note ?? null);
  if (!result.ok) return refusal(result);
  const requestRow = await store.requestById(body.requestId);
  const accepted = body.decision === "accepted";
  const emailSent = requestRow ? await sendMemberEmail(
    requestRow.email,
    accepted ? "Your membership request is approved" : "Update on your PRAN membership request",
    accepted
      ? `Hello ${requestRow.name},\n\nYour membership request is approved. We will confirm your plan and bank transfer instructions privately via WhatsApp or your chosen channel. Verify the beneficiary with your PRAN contact before transferring funds. Once we verify receipt, we will email access to your pre-interview questionnaire.\n\nReference: REQ-${requestRow.id.slice(-6).toUpperCase()}\n\n${body.note?.trim() ? `Message from PRAN: ${body.note.trim()}\n\n` : ""}PRAN`
      : `Hello ${requestRow.name},\n\nThank you for your interest in PRAN. We are unable to progress this membership request at this time.\n\nReference: REQ-${requestRow.id.slice(-6).toUpperCase()}\n\n${body.note?.trim() ? `Message from PRAN: ${body.note.trim()}\n\n` : ""}PRAN`,
  ) : false;
  return json({
    ok: true,
    message:
      `${accepted ? "Selected" : "Declined"}. The request status has been updated. ${emailSent ? "A notice was emailed to the applicant." : "No email was sent (local preview or mail configuration issue); the notice is recorded in their request status."}`,
  });
}
