"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * A small form that posts JSON to one of the membership API routes and shows
 * the server's own refusal if there is one. Every route re-checks the session
 * and the stage gate, so this component holds no rule of its own.
 */
export function ActionForm({
  endpoint,
  payload = {},
  label,
  pendingLabel = "Working…",
  variant = "primary",
  note,
  fields,
  className,
  redirectTo,
}: {
  endpoint: string;
  payload?: Record<string, unknown>;
  label: string;
  pendingLabel?: string;
  variant?: "primary" | "quiet" | "danger";
  note?: string;
  fields?: Array<{ name: string; placeholder?: string; type?: string; required?: boolean; defaultValue?: string }>;
  className?: string;
  /** Where to go once the server accepts. Used by sign-out. */
  redirectTo?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const style =
    variant === "primary"
      ? "h-11 rounded-btn bg-pran-forest px-5 text-[14px] font-medium text-white hover:bg-pran-forest/90"
      : variant === "danger"
        ? "h-11 rounded-btn border border-rose-300 bg-white px-5 text-[14px] font-medium text-rose-800 hover:bg-rose-50"
        : "h-11 rounded-btn border border-pran-forest/25 bg-white px-5 text-[14px] font-medium text-pran-forest hover:bg-pran-cream";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { ...payload };
    form.forEach((v, k) => {
      if (k.startsWith("__")) return;
      body[k] = typeof v === "string" ? v.trim() : v;
    });
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || "The server refused that. Nothing was changed.");
        return;
      }
      setDone(data.message || "Done.");
      if (redirectTo) {
        router.push(redirectTo);
      } else {
        router.refresh();
      }
    } catch {
      setError("Could not reach the server. Nothing was changed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={className}>
      {fields?.map((f) => f.type === "checkbox" ? (
        <label key={f.name} className="mb-3 flex items-start gap-2 text-[12.5px] leading-relaxed text-pran-forest/70">
          <input name={f.name} type="checkbox" required={f.required} className="mt-1 accent-pran-forest" />
          {f.placeholder}
        </label>
      ) : (
        <input
          key={f.name}
          name={f.name}
          type={f.type ?? "text"}
          placeholder={f.placeholder}
          defaultValue={f.defaultValue}
          required={f.required}
          className="mb-2 w-full rounded-btn border border-pran-forest/20 bg-white px-3 py-2 text-[13.5px] text-pran-forest placeholder:text-pran-forest/40 focus:border-pran-forest focus:outline-none"
        />
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className={`${style} disabled:opacity-60`}>
          {busy ? pendingLabel : label}
        </button>
        {note && <span className="text-[12.5px] text-pran-forest/55">{note}</span>}
      </div>
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800">
          {error}
        </p>
      )}
      {done && <p className="mt-2 text-[12.5px] text-emerald-800">{done}</p>}
    </form>
  );
}
