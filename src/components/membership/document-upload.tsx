"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function DocumentUpload({ documentId, disabled = false }: { documentId: string; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true); setMessage("");
    const form = new FormData();
    form.set("documentId", documentId);
    form.set("file", file);
    try {
      const response = await fetch("/api/membership/document/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The file could not be uploaded.");
      setMessage(result.message || "Uploaded privately.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The file could not be uploaded.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={(event) => upload(event.target.files?.[0])} />
      <button type="button" disabled={disabled || busy} onClick={() => input.current?.click()} className="rounded-lg border border-pran-forest/25 px-3 py-1.5 text-[11.5px] text-pran-forest hover:bg-pran-cream disabled:opacity-40">
        {busy ? "Uploading…" : "Upload file"}
      </button>
      {message && <span role="status" className="max-w-[220px] text-right text-[10.5px] text-pran-forest/65">{message}</span>}
    </div>
  );
}
