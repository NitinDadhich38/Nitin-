import { json, readJson, refusal, staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import { sendMemberEmail } from "@/lib/membership-mail";

export async function POST(request: Request) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;
  const body = await readJson<{ documentId?: string; status?: "verified" | "rejected"; note?: string }>(request);
  if (!body?.documentId || !["verified", "rejected"].includes(body.status ?? "")) return json({ error: "Choose a received file and a review decision." }, 400);
  const doc = (await store.allDocuments()).find((row) => row.id === body.documentId);
  if (!doc) return json({ error: "Document not found." }, 404);
  const member = await store.memberById(doc.member_id);
  if (!member) return json({ error: "Member not found." }, 404);
  const result = await store.updateDocumentReview({ docId: doc.id, status: body.status!, staffId: caller.staff.id, staffName: caller.staff.name, note: body.note });
  if (!result.ok) return refusal(result);
  const approved = body.status === "verified";
  const emailSent = await sendMemberEmail(
    member.email,
    approved ? "A PRAN document was checked" : "A PRAN document needs an update",
    `Hello ${member.full_name},\n\n${approved ? `PRAN checked and accepted: ${doc.label} (${doc.period}).` : `Please upload a replacement for ${doc.label} (${doc.period}). PRAN’s note: ${body.note?.trim()}`}\n\nSign in at ${(process.env.NEXT_PUBLIC_SITE_URL || "https://pranglobal.com").replace(/\/$/, "")}/membership/account/documents\n\nPRAN`,
  );
  return json({ ok: true, message: `${approved ? "Document verified." : "Document sent back."} ${emailSent ? "Member emailed." : "Email not sent; check mail settings or local preview mode."}` });
}
