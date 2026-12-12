import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { json, memberCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import { canOpenStage } from "@/lib/membership/stages";
import { demoMode } from "@/lib/membership/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mailTeam } from "@/lib/membership-mail";

const ALLOWED: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};
const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const caller = await memberCaller();
  if (caller instanceof Response) return caller;
  const gate = canOpenStage("documents", caller.stage);
  if (!gate.ok) return json({ error: gate.reason }, 403);

  const form = await request.formData().catch(() => null);
  const documentId = String(form?.get("documentId") ?? "");
  const file = form?.get("file");
  if (!documentId || !(file instanceof File)) return json({ error: "Choose a document and a file." }, 400);
  if (!ALLOWED[file.type]) return json({ error: "Upload a PDF, JPEG, or PNG document." }, 415);
  if (file.size <= 0 || file.size > MAX_BYTES) return json({ error: "Files must be smaller than 10 MB." }, 413);

  const doc = (await store.documents(caller.member.id)).find((row) => row.id === documentId);
  if (!doc || !["requested", "rejected"].includes(doc.status)) return json({ error: "That document is not open for upload." }, 404);
  const extension = ALLOWED[file.type];
  const filename = `${Date.now()}-${randomUUID()}.${extension}`;
  const relativePath = `member/${caller.member.id}/${documentId}/${filename}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const signatureValid = file.type === "application/pdf"
    ? bytes.subarray(0, 5).toString("ascii") === "%PDF-"
    : file.type === "image/jpeg"
      ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (!signatureValid) return json({ error: "The file contents do not match the selected PDF/JPEG/PNG type." }, 415);

  if (demoMode()) {
    const localPath = path.join(process.cwd(), ".local-membership", "uploads", caller.member.id, documentId, filename);
    await fs.mkdir(path.dirname(localPath), { recursive: true });
    await fs.writeFile(localPath, bytes, { flag: "wx" });
  } else {
    const supabase = createClient();
    const { error } = await supabase.storage.from("membership").upload(relativePath, bytes, { contentType: file.type, upsert: false });
    if (error) return json({ error: `Upload failed: ${error.message}` }, 502);
  }

  const saved = await store.documentReceived(documentId, caller.member.id, relativePath);
  if (!saved.ok) {
    if (demoMode()) {
      await fs.rm(path.join(process.cwd(), ".local-membership", "uploads", caller.member.id, documentId, filename), { force: true });
    } else {
      await createClient().storage.from("membership").remove([relativePath]);
    }
    return json({ error: saved.reason }, 400);
  }
  const oldPathIsScoped = Boolean(doc.storage_path?.startsWith(`member/${caller.member.id}/${documentId}/`) && !doc.storage_path.includes(".."));
  if (oldPathIsScoped && doc.storage_path && doc.storage_path !== relativePath) {
    if (demoMode()) {
      await fs.rm(path.join(process.cwd(), ".local-membership", "uploads", ...doc.storage_path.split("/").slice(1)), { force: true });
    } else {
      await createAdminClient().storage.from("membership").remove([doc.storage_path]);
    }
  }
  await mailTeam({
    subject: `PRAN document received · ${caller.member.full_name}`,
    text: `A member uploaded a requested file.\nMember: ${caller.member.full_name} (${caller.member.member_no})\nDocument: ${doc.label}\nReporting period: ${doc.period}\nReview it in the admin workspace. The file is in private storage; this email does not contain a copy.`,
    replyTo: caller.member.email,
  });
  return json({ ok: true, message: "Uploaded to private storage. PRAN will review the file." });
}
