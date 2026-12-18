"use client";

import Link from "next/link";
import { useEffect } from "react";

import { pranSocial } from "@/lib/config";
import { dateTime } from "@/lib/membership/format";
import { contactPrefLabel, planInterestLabel } from "@/lib/membership/requests";
import type { PublicRequestStatus } from "@/lib/membership/types";

export const REQUEST_TOKEN_KEY = "pran_membership_request_token";

export function saveRequestToken(token: string) {
  try {
    localStorage.setItem(REQUEST_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota / private mode issues.
  }
}

export function readRequestToken(): string | null {
  try {
    return localStorage.getItem(REQUEST_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearRequestToken() {
  try {
    localStorage.removeItem(REQUEST_TOKEN_KEY);
  } catch {
    // Ignore storage issues.
  }
}

export function RequestTokenSync({ token }: { token: string }) {
  useEffect(() => {
    if (token) saveRequestToken(token);
  }, [token]);
  return null;
}

export function RequestStatusCard({
  req,
  statusUrl,
  variant = "light",
  onReset,
}: {
  req: PublicRequestStatus;
  statusUrl: string;
  variant?: "light" | "dark";
  onReset?: () => void;
}) {
  const refCode = `REQ-${req.id.slice(-6).toUpperCase()}`;
  const waMessage = `Hi PRAN — my membership request (${req.name}, Ref ${refCode}) has been accepted. I would like to coordinate next steps.`;
  const waHref = `https://wa.me/${pranSocial.whatsapp}?text=${encodeURIComponent(waMessage)}`;

  const isDark = variant === "dark";
  const shell = isDark
    ? "rounded-[14px] border border-white/25 bg-white/10 p-4 sm:p-7 [overflow-wrap:anywhere] text-left text-white backdrop-blur-sm"
    : "rounded-[14px] border border-pran-forest/15 bg-white p-4 sm:p-7 [overflow-wrap:anywhere] text-left shadow-[0_2px_4px_rgba(10,42,32,0.03)]";

  const pillClass =
    req.member_opened
      ? "bg-emerald-900 text-white"
      : req.decision === "accepted"
        ? isDark
          ? "bg-emerald-300/25 text-emerald-100"
          : "bg-emerald-900/10 text-emerald-900"
        : req.decision === "declined"
          ? isDark
            ? "bg-rose-400/25 text-rose-100"
            : "bg-rose-900/10 text-rose-900"
          : isDark
            ? "bg-amber-300/25 text-amber-100"
            : "bg-amber-500/15 text-amber-900";

  const statusLabel = req.member_opened
    ? "Payment confirmed · Account open"
    : req.decision === "accepted"
      ? "Accepted"
      : req.decision === "declined"
        ? "Rejected"
        : "Under review";

  return (
    <div className={shell} role="status">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={"font-mono text-xs uppercase tracking-[0.16em] " + (isDark ? "text-white/65" : "text-pran-forest/50")}>
            {refCode}
          </p>
          <p className={"mt-1 font-display text-2xl font-medium " + (isDark ? "text-white" : "text-pran-forest")}>
            {req.name}
          </p>
        </div>
        <span className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-medium ${pillClass}`}>
          {statusLabel}
        </span>
      </div>

      <dl
        className={
          "mt-5 grid gap-3 border-t pt-5 text-[13.5px] sm:grid-cols-3 " +
          (isDark ? "border-white/15" : "border-pran-forest/10")
        }
      >
        <div>
          <dt className={isDark ? "text-white/60" : "text-pran-forest/50"}>Submitted</dt>
          <dd className="mt-0.5 font-medium">{dateTime(req.created_at)}</dd>
        </div>
        <div>
          <dt className={isDark ? "text-white/60" : "text-pran-forest/50"}>Plan considered</dt>
          <dd className="mt-0.5 font-medium">{planInterestLabel(req.plan_interest)}</dd>
        </div>
        <div>
          <dt className={isDark ? "text-white/60" : "text-pran-forest/50"}>Preferred channel</dt>
          <dd className="mt-0.5 font-medium">{contactPrefLabel(req.contact_pref)}</dd>
        </div>
      </dl>

      {req.member_opened ? (
        <div
          className={
            "mt-6 space-y-3 rounded-xl border p-5 " +
            (isDark ? "border-emerald-300/35 bg-emerald-950/40" : "border-emerald-300 bg-emerald-50/70")
          }
        >
          <p className={"font-medium " + (isDark ? "text-emerald-100" : "text-emerald-950")}>
            Payment confirmed — your member account is open.
          </p>
          <p className={"text-[13.5px] leading-relaxed " + (isDark ? "text-white/80" : "text-pran-forest/75")}>
            Sign in with your email link to open your membership account and fill in your pre-interview details.
          </p>
          <Link
            href="/membership/sign-in"
            className={
              "inline-flex h-11 items-center rounded-btn px-5 text-sm font-medium " +
              (isDark ? "bg-white text-pran-forest hover:bg-pran-cream" : "bg-pran-forest text-white hover:bg-pran-forest/90")
            }
          >
            Sign in to start pre-interview details →
          </Link>
        </div>
      ) : req.decision === "pending" ? (
        <div
          className={
            "mt-6 rounded-xl border p-5 " +
            (isDark ? "border-amber-200/30 bg-amber-950/30" : "border-amber-300/60 bg-amber-50/80")
          }
        >
          <p className={"font-medium " + (isDark ? "text-amber-100" : "text-amber-950")}>
            Your request is under review.
          </p>
          <p className={"mt-1.5 text-[13.5px] leading-relaxed " + (isDark ? "text-white/80" : "text-amber-900/85")}>
            A person at PRAN reads every request personally. When accepted, this page updates with coordination details
            to start your membership. Nothing has been charged.
          </p>
        </div>
      ) : req.decision === "accepted" ? (
        <div
          className={
            "mt-6 space-y-4 rounded-xl border p-5 " +
            (isDark ? "border-white/25 bg-white/10" : "border-pran-forest/20 bg-pran-sand/60")
          }
        >
          <div>
            <p className={"text-xs font-medium uppercase tracking-[0.16em] " + (isDark ? "text-white/70" : "text-pran-forest/60")}>
              Next step · Details shared privately
            </p>
            <p className={"mt-2 font-display text-xl font-medium " + (isDark ? "text-white" : "text-pran-forest")}>
              Accepted — our team will coordinate with you.
            </p>
            <p className={"mt-2 text-[14px] leading-relaxed " + (isDark ? "text-white/85" : "text-pran-forest/75")}>
              We will contact you by email or phone with the applicable price and next steps. You can decide whether
              to proceed after reviewing those details. Nothing is due from you now.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className={
                "inline-flex h-11 items-center rounded-btn px-5 text-sm font-medium " +
                (isDark ? "bg-white text-pran-forest hover:bg-pran-cream" : "bg-pran-forest text-white hover:bg-pran-forest/90")
              }
            >
              Message on WhatsApp
            </a>
            <a
              href={`mailto:${pranSocial.email}?subject=${encodeURIComponent(`PRAN Membership Fee (${refCode})`)}`}
              className={
                "inline-flex h-11 items-center rounded-btn border px-5 text-sm font-medium " +
                (isDark ? "border-white/40 text-white hover:bg-white/10" : "border-pran-forest/25 bg-white text-pran-forest hover:bg-pran-cream")
              }
            >
              Email PRAN
            </a>
          </div>
          <p className={"text-xs leading-relaxed " + (isDark ? "text-white/70" : "text-pran-forest/60")}>
            Once your payment is confirmed, PRAN will open your member account so you can fill in your pre-interview
            details.
          </p>
        </div>
      ) : (
        <div
          className={
            "mt-6 rounded-xl border p-5 " +
            (isDark ? "border-rose-300/35 bg-rose-950/35" : "border-rose-300/70 bg-rose-50/70")
          }
        >
          <p className={"font-medium " + (isDark ? "text-rose-100" : "text-rose-950")}>
            Your request was rejected.
          </p>
          <p className={"mt-1.5 text-[13.5px] leading-relaxed " + (isDark ? "text-white/80" : "text-rose-900/80")}>
            We are keeping this cohort to five households and could not include your request right now.
          </p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <Link
          href={statusUrl}
          className={"underline underline-offset-2 " + (isDark ? "text-white/80 hover:text-white" : "text-pran-forest/70 hover:text-pran-forest")}
        >
          Open dedicated status page
        </Link>
        {onReset && (
          <button
            type="button"
            onClick={() => {
              clearRequestToken();
              onReset();
            }}
            className={"underline underline-offset-2 " + (isDark ? "text-white/60 hover:text-white" : "text-pran-forest/50 hover:text-pran-forest")}
          >
            Submit a different request
          </button>
        )}
      </div>
    </div>
  );
}
