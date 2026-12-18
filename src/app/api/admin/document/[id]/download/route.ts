import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { staffCaller } from "@/lib/membership/api";
import * as store from "@/lib/membership/store";
import { demoMode } from "@/lib/membership/session";
import { createAdminClient } from "@/lib/supabase/admin";

const types: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const caller = await staffCaller();
  if (caller instanceof Response) return caller;
  const { id } = await params;
  const doc = (await store.allDocuments()).find((row) => row.id === id);
  if (!doc?.storage_path || doc.status === "requested" || doc.status === "not_available") {
    return NextResponse.json({ error: "No uploaded file is available." }, { status: 404 });
  }
  const prefix = `member/${doc.member_id}/${doc.id}/`;
  if (!doc.storage_path.startsWith(prefix) || doc.storage_path.includes("..")) {
    return NextResponse.json({ error: "The stored file path is invalid." }, { status: 400 });
  }
  const extension = doc.storage_path.split(".").pop()?.toLowerCase() ?? "";
  const contentType = types[extension];
  if (!contentType) return NextResponse.json({ error: "Unsupported stored file type." }, { status: 415 });

  let bytes: ArrayBuffer | Buffer;
  if (demoMode()) {
    const localFile = path.join(process.cwd(), ".local-membership", "uploads", doc.storage_path.replace(/^member\//, ""));
    try { bytes = await fs.readFile(localFile); }
    catch { return NextResponse.json({ error: "The local preview file is missing." }, { status: 404 }); }
  } else {
    const admin = createAdminClient();
    const { data, error } = await admin.storage.from("membership").download(doc.storage_path);
    if (error || !data) return NextResponse.json({ error: "The private file could not be retrieved." }, { status: 502 });
    bytes = await data.arrayBuffer();
    await admin.from("audit_log").insert({ actor: caller.staff.id, member_id: doc.member_id, action: "Document opened", detail: doc.label });
  }
  const safeName = `${doc.kind}-${doc.id}.${extension}`.replace(/[^a-zA-Z0-9._-]/g, "_");
  const body: ArrayBuffer = bytes instanceof ArrayBuffer
    ? bytes
    : Uint8Array.from(bytes as Uint8Array).buffer as ArrayBuffer;
  return new NextResponse(body, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
