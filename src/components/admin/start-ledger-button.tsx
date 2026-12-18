"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function StartLedgerButton({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function start() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/ledger/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ memberId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create a draft.");
      router.push(`/admin/ledgers/${result.id}/worksheet`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create a draft.");
      setBusy(false);
    }
  }
  return <div className="mt-3"><button type="button" onClick={start} disabled={busy} className="rounded-lg bg-pran-forest px-3.5 py-2 text-[12px] font-medium text-white disabled:opacity-50">{busy ? "Opening worksheet…" : "Start a new emissions ledger"}</button>{error && <p role="alert" className="mt-2 text-[12px] text-red-700">{error}</p>}</div>;
}
