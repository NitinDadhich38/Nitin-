import { json, readJson, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import { currentStage } from "@/lib/membership/stages";
import { sendMemberEmail } from "@/lib/membership-mail";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;
  const body = await readJson<{ memberId?: string; scheduledAt?: string; duration?: number; mode?: string; details?: string }>(request);
  if (!body?.memberId || !body.scheduledAt || !body.duration || !body.mode || !body.details?.trim()) return json({ error: "Set a date, time, duration, format and meeting details." }, 400);
  const member = await store.memberById(body.memberId);
  if (!member) return json({ error: "Member not found." }, 404);
  const state = await store.stageState(member.id);
  if (currentStage(state.approvals) !== "footprint") return json({ error: "Schedule the lifestyle interview after PRAN approves the documents step." }, 409);
  const scheduledAt = `${body.scheduledAt}:00+05:30`;
  try {
    await store.scheduleInterview({ memberId: member.id, scheduledAt, duration: Number(body.duration), mode: body.mode, details: body.details, staffId: caller.staff.id, staffName: caller.staff.name });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Interview could not be scheduled." }, 400);
  }
  const dateText = new Date(scheduledAt).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const emailSent = await sendMemberEmail(member.email, "Your PRAN lifestyle interview is scheduled", `Hello ${member.full_name},\n\nYour PRAN lifestyle interview is scheduled for ${dateText} India time (${body.duration} minutes, ${body.mode}).\n\n${body.details.trim()}\n\nPlease bring the activity details and documents for the reporting period you and PRAN agreed. The interview confirms scope and inputs; it does not itself verify or approve the final footprint.\n\nPRAN`);
  return json({ ok: true, message: `Interview scheduled in the member account. ${emailSent ? "Confirmation email sent." : "Email was not delivered (local preview or mail configuration issue); the appointment is visible in the member timeline."}` });
}
