"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Panel, Pill, SectionLabel } from "@/components/membership/ui";
import { planInterestLabel } from "@/lib/membership/requests";
import type { MemberRequest } from "@/lib/membership/types";

const inputClass =
  "mt-1 h-10 w-full rounded-btn border border-pran-forest/20 bg-white px-3 text-[13.5px] text-pran-forest placeholder:text-pran-forest/35 focus:border-pran-forest focus:outline-none focus:ring-1 focus:ring-pran-forest";

function waDigits(phone: string): string {
  const d = phone.replace(/[^\d]/g, "");
  return d.length === 10 ? `91${d}` : d;
}

export function AddMemberForm({
  requests,
  initialRequestId,
}: {
  requests: MemberRequest[];
  initialRequestId?: string | null;
}) {
  const router = useRouter();
  const initial = (initialRequestId && requests.find((r) => r.id === initialRequestId)) || null;

  const [requestId, setRequestId] = useState<string>(initial?.id ?? "");
  const [fullName, setFullName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [plan, setPlan] = useState<"one" | "two">(initial?.plan_interest === "one" ? "one" : "two");

  const [amount, setAmount] = useState("");
  const [reserve, setReserve] = useState("");
  const [fee, setFee] = useState("");
  const [method, setMethod] = useState<"neft" | "rtgs" | "upi" | "cheque">("neft");
  const [reference, setReference] = useState("");
  const [receivedOn, setReceivedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [confirmed, setConfirmed] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    memberNo: number;
    memberName: string;
    memberEmail: string;
    memberPhone: string;
  } | null>(null);

  function selectRequest(r: MemberRequest) {
    setRequestId(r.id);
    setFullName(r.name);
    setEmail(r.email);
    setPhone(r.phone);
    setCity(r.city ?? "");
    setPlan(r.plan_interest === "one" ? "one" : "two");
    setError(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmed) return;
    if (!requestId) {
      setError("Select an accepted membership request first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: requestId || null,
          fullName,
          email,
          phone,
          city: city || null,
          plan,
          amount,
          reserve,
          fee,
          method,
          reference,
          receivedOn, confirmed,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        memberNo?: number;
        memberName?: string;
        memberEmail?: string;
        memberPhone?: string;
      };
      if (!res.ok || !data.memberNo) {
        setError(data.error || "Could not create the member.");
        return;
      }
      setCreated({
        memberNo: data.memberNo,
        memberName: data.memberName ?? fullName,
        memberEmail: data.memberEmail ?? email,
        memberPhone: data.memberPhone ?? phone,
      });
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  const paddedNo = created ? String(created.memberNo).padStart(3, "0") : "";
  const signInOrigin = typeof window !== "undefined" ? window.location.origin : "";
  const welcomeMsg = created
    ? `Hello ${created.memberName}, this is Nitin from PRAN. Your payment is recorded and your membership is open (Number ${paddedNo}). Nothing has been retired yet; your first step is the short pre-interview details form here: ${signInOrigin}/membership/sign-in`
    : "";

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Panel>
        <SectionLabel>Member and payment, in one action</SectionLabel>

        {created ? (
          <div className="mt-4 space-y-4 rounded-xl border border-emerald-300 bg-emerald-50/70 p-5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-emerald-900/70">
              Member {paddedNo} issued
            </p>
            <h2 className="font-display text-2xl font-medium text-pran-forest">{created.memberName}</h2>
            <p className="text-[13.5px] leading-relaxed text-pran-forest/75">
              Payment is recorded and the 5-part pre-interview intake is now open for{" "}
              <span className="font-medium">{created.memberEmail}</span>.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href={`/admin/members/${created.memberNo}`}
                className="inline-flex h-10 items-center rounded-btn bg-pran-forest px-4 text-[13px] font-medium text-white hover:bg-pran-forest/90"
              >
                Open member {paddedNo}
              </Link>
              <a
                href={`https://wa.me/${waDigits(created.memberPhone)}?text=${encodeURIComponent(welcomeMsg)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center rounded-btn border border-pran-forest/25 bg-white px-4 text-[13px] font-medium text-pran-forest hover:bg-pran-cream"
              >
                Send WhatsApp welcome
              </a>
              <button
                type="button"
                onClick={() => {
                  setCreated(null);
                  setRequestId("");
                  setFullName("");
                  setEmail("");
                  setPhone("");
                  setCity("");
                  setAmount("");
                  setReserve("");
                  setFee("");
                  setReference("");
                  setConfirmed(false);
                }}
                className="inline-flex h-10 items-center rounded-btn border border-pran-forest/20 px-4 text-[13px] text-pran-forest/75 hover:bg-white"
              >
                Add another
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            {requestId && (
              <div className="flex items-center justify-between rounded-lg bg-pran-cream px-3 py-2 text-[12.5px] text-pran-forest">
                <span>Linked to request REQ-{requestId.slice(-6).toUpperCase()}</span>
                <span className="font-medium">Accepted</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[12.5px] text-pran-forest/75">
                Full name
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name"
                  className={inputClass}
                />
              </label>
              <label className="text-[12.5px] text-pran-forest/75">
                Email for sign-in
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@example.com"
                  className={inputClass}
                />
              </label>
              <label className="text-[12.5px] text-pran-forest/75">
                WhatsApp / Phone
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91..."
                  className={inputClass}
                />
              </label>
              <label className="text-[12.5px] text-pran-forest/75">
                City
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className={inputClass}
                />
              </label>
              <label className="text-[12.5px] text-pran-forest/75 sm:col-span-2">
                Plan
                <select
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as "one" | "two")}
                  className={inputClass}
                >
                  <option value="one">Plan One — Household &amp; one event</option>
                  <option value="two">Plan Two — Household, one event &amp; private aviation</option>
                </select>
              </label>
            </div>

            <div className="border-t border-pran-forest/10 pt-4">
              <SectionLabel>Bank transfer / payment received</SectionLabel>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-[12.5px] text-pran-forest/75">
                  Method
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as "neft" | "rtgs" | "upi" | "cheque")}
                    className={inputClass}
                  >
                    <option value="neft">NEFT</option>
                    <option value="rtgs">RTGS</option>
                    <option value="upi">UPI</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </label>
                <label className="text-[12.5px] text-pran-forest/75">
                  Date received
                  <input
                    type="date"
                    required
                    value={receivedOn}
                    onChange={(e) => setReceivedOn(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="text-[12.5px] text-pran-forest/75 sm:col-span-2">
                  Bank reference (copied exactly)
                  <input
                    required
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. NEFT/HDFC/20261212/..."
                    className={inputClass}
                  />
                </label>
                <label className="text-[12.5px] text-pran-forest/75">
                  Amount received (₹)
                  <input
                    type="number"
                    required
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 1000000"
                    className={inputClass}
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[12.5px] text-pran-forest/75">
                    Reserve (₹)
                    <input
                      type="number"
                      required
                      min={0}
                      value={reserve}
                      onChange={(e) => setReserve(e.target.value)}
                      placeholder="Reserve"
                      className={inputClass}
                    />
                  </label>
                  <label className="text-[12.5px] text-pran-forest/75">
                    Fee (₹)
                    <input
                      type="number"
                      required
                      min={0}
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      placeholder="Fee"
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-lg bg-pran-cream/70 p-3 text-[13px] text-pran-forest/80">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-pran-forest"
              />
              <span>Payment received and verified against the bank statement (reserve + fee equals amount).</span>
            </label>

            {error && <p className="text-[13px] text-rose-800">{error}</p>}

            <button
              type="submit"
              disabled={!confirmed || busy || !requestId}
              className="h-11 rounded-btn bg-pran-forest px-5 text-[13.5px] font-medium text-white hover:bg-pran-forest/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Creating member…" : "Create member & open intake"}
            </button>
          </form>
        )}
      </Panel>

      <Panel>
        <SectionLabel>Accepted &amp; waiting requests ({requests.length})</SectionLabel>
        <p className="mt-1 text-[12px] text-pran-forest/55">
          Click a request to prefill the member details after payment arrives.
        </p>
        <ul className="mt-3 space-y-2">
          {requests.map((r) => {
            const hasRef = Boolean(r.invited_by && r.invited_by.trim());
            const isSelected = r.id === requestId;
            return (
              <li
                key={r.id}
                className={
                  "rounded-lg border p-3 transition-colors " +
                  (isSelected ? "border-pran-forest bg-pran-cream/70" : "border-pran-forest/10")
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13.5px] font-medium text-pran-forest">{r.name}</p>
                  <Pill tone={r.decision === "accepted" ? "open" : "wait"}>
                    {r.decision === "accepted" ? "Accepted" : "Pending"}
                  </Pill>
                </div>
                <p className="mt-1 text-[12px] text-pran-forest/60">
                  {r.city ?? "No city"} · {planInterestLabel(r.plan_interest)}
                </p>
                {hasRef && (
                  <p className="mt-0.5 text-[11.5px] font-medium text-emerald-900">
                    Referred by {r.invited_by}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => selectRequest(r)}
                    className="text-[12px] font-medium text-pran-forest underline underline-offset-4"
                  >
                    {isSelected ? "Selected" : "Prefill from request"}
                  </button>
                  <Link href="/admin/requests" className="text-[12px] text-pran-forest/55 underline underline-offset-4">
                    Open in Requests
                  </Link>
                </div>
              </li>
            );
          })}
          {requests.length === 0 && <li className="text-[13px] text-pran-forest/50">No requests waiting.</li>}
        </ul>
      </Panel>
    </div>
  );
}
