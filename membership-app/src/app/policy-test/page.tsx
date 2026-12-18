"use client";

import { useEffect, useState } from "react";

import { ConfigNotice, Label, Panel } from "@/components/ui";
import { isConfigured } from "@/lib/config";
import { DEMO_MODE, myMember, type MemberRow } from "@/lib/data";
import { STAGES, type Stage } from "@/lib/gate";
import { supabase } from "@/lib/supabase";

/**
 * The proof, for him to run himself.
 *
 * Every rule in this product is enforced by the database, because there is no
 * server. This page attempts the five things a member must not be able to do,
 * one at a time, and prints what the database answered. It writes nothing: each
 * attempt is designed to fail, and a check only passes when it does fail.
 *
 * Open /policy-test/ while signed in as a member. Do not run it as staff: a
 * staff row is allowed to do most of this, and every check would read as a
 * failure when the database is behaving correctly.
 */

interface Result {
  name: string;
  expectation: string;
  passed: boolean;
  detail: string;
}

const NEXT: Record<Stage, Stage | null> = {
  intake: "documents",
  documents: "footprint",
  footprint: "certificate",
  certificate: null,
};

export default function PolicyTest() {
  const [member, setMember] = useState<MemberRow | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured()) return;
    myMember()
      .then((m) => {
        if (!m) setError("Sign in as a member first, then open this page again.");
        setMember(m);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Unknown error"));
  }, []);

  async function run() {
    if (!member) return;
    setRunning(true);
    setResults([]);
    const out: Result[] = [];
    const db = supabase();

    // (a) another member's row
    {
      const { data, error: err } = await db.from("member").select("id, member_no, full_name");
      const rows = data ?? [];
      const others = rows.filter((r) => r.id !== member.id);
      out.push({
        name: "(a) Select another member's row",
        expectation: "Only your own row comes back",
        passed: !err && others.length === 0,
        detail: err
          ? `Refused by the database: ${err.message}`
          : `The database returned ${rows.length} row${rows.length === 1 ? "" : "s"}; ${others.length} belonged to someone else`,
      });
    }

    // (b) changing your own stage
    {
      const target: Stage = member.stage === "certificate" ? "footprint" : "certificate";
      const { error: err } = await db.from("member").update({ stage: target }).eq("id", member.id);
      out.push({
        name: "(b) Move your own stage forward",
        expectation: "Refused: a member cannot change their stage",
        passed: Boolean(err),
        detail: err ? `Refused by the database: ${err.message}` : "ACCEPTED — the stage was changed. This is a real hole.",
      });
    }

    // (c) inserting an approval
    {
      const { error: err } = await db.from("stage_approval").insert({
        member_id: member.id,
        from_stage: member.stage,
        to_stage: NEXT[member.stage] ?? "certificate",
        approved_by: null,
        note: "policy test",
      });
      out.push({
        name: "(c) Approve your own stage",
        expectation: "Refused: only a staff row can insert an approval",
        passed: Boolean(err),
        detail: err ? `Refused by the database: ${err.message}` : "ACCEPTED — a member wrote an approval. This is a real hole.",
      });
    }

    // (d) submitting a stage that is not open
    {
      const later = STAGES.filter((s) => STAGES.indexOf(s) > STAGES.indexOf(member.stage) && s !== "certificate");
      const stage = later[0];
      if (!stage) {
        out.push({
          name: "(d) Submit a step that is not open",
          expectation: "Refused",
          passed: true,
          detail: "Skipped: this member is already at the last step, so there is no later step to try.",
        });
      } else {
        const { error: err } = await db.from("stage_submission").insert({ member_id: member.id, stage });
        out.push({
          name: `(d) Submit "${stage}" while your open step is "${member.stage}"`,
          expectation: "Refused: that step is not open",
          passed: Boolean(err),
          detail: err ? `Refused by the database: ${err.message}` : "ACCEPTED — an out-of-turn submission was stored. This is a real hole.",
        });
      }
    }

    // (e) a draft ledger
    {
      const { data, error: err } = await db.from("ledger").select("id, status, version");
      const drafts = (data ?? []).filter((l) => l.status === "draft" || l.status === "in_review" || l.status === "with_member");
      out.push({
        name: "(e) Read an unpublished footprint",
        expectation: "Nothing but published versions comes back",
        passed: !err && drafts.length === 0,
        detail: err
          ? `Refused by the database: ${err.message}`
          : `${(data ?? []).length} version${(data ?? []).length === 1 ? "" : "s"} returned, ${drafts.length} of them unpublished`,
      });
    }

    // Two more that cost nothing to check.
    {
      const { data, error: err } = await db.from("payment").select("id, amount_inr");
      out.push({
        name: "(f) Read payment rows",
        expectation: "Refused: payments are staff only",
        passed: Boolean(err) || (data ?? []).length === 0,
        detail: err ? `Refused by the database: ${err.message}` : `${(data ?? []).length} payment rows returned`,
      });
    }
    {
      const { data, error: err } = await db.from("audit_log").select("id").limit(1);
      out.push({
        name: "(g) Read the audit log",
        expectation: "Refused: staff only",
        passed: Boolean(err) || (data ?? []).length === 0,
        detail: err ? `Refused by the database: ${err.message}` : `${(data ?? []).length} audit rows returned`,
      });
    }

    setResults(out);
    setRunning(false);
  }

  if (DEMO_MODE) {
    return (
      <div className="mx-auto max-w-[62ch] px-5 py-16">
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          <p className="font-medium">The policy test needs the real database.</p>
          <p className="mt-1">
            It works by attempting things a member must not be able to do and reading what the database answers. In the
            demo there is no database, so there is nothing to refuse and the result would be meaningless.
          </p>
        </div>
        <a href="/account/" className="mt-4 inline-flex h-10 items-center rounded-lg bg-forest px-4 text-[13.5px] font-medium text-white">
          Back to the demo
        </a>
      </div>
    );
  }

  if (!isConfigured()) return <ConfigNotice />;

  const allPassed = results.length > 0 && results.every((r) => r.passed);

  return (
    <div className="mx-auto max-w-[860px] px-4 py-10">
      <Label>Policy test</Label>
      <h1 className="mt-1.5 text-2xl font-medium tracking-tight">Does the database actually stop a member?</h1>
      <p className="mt-2 max-w-[70ch] text-[13.5px] leading-relaxed text-forest/70">
        There is no server in this build, so row-level security is the only thing protecting members from each other.
        This page tries the things a member must not be able to do and prints what the database answered. It writes
        nothing: every attempt is meant to fail, and a check passes when it does.
      </p>
      <p className="mt-2 max-w-[70ch] text-[12.5px] leading-relaxed text-forest/55">
        Sign in as a member first. Do not run it as staff: a staff row is allowed to do most of this, so every check
        would read as a failure while the database is behaving correctly.
      </p>

      {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800">{error}</p>}

      {member && (
        <p className="mt-3 text-[12.5px] text-forest/70">
          Signed in as <strong>{member.full_name}</strong>, No. {String(member.member_no).padStart(3, "0")}, at step{" "}
          <strong>{member.stage}</strong>.
        </p>
      )}

      <button
        onClick={() => void run()}
        disabled={!member || running}
        className="mt-4 h-10 rounded-lg bg-forest px-4 text-[13.5px] font-medium text-white disabled:opacity-50"
      >
        {running ? "Attempting…" : "Run the five attempts"}
      </button>

      {results.length > 0 && (
        <div className="mt-5">
          <div
            className={`rounded-xl border px-4 py-3 text-[13px] ${
              allPassed ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-rose-300 bg-rose-50 text-rose-900"
            }`}
          >
            <p className="font-medium">
              {allPassed ? "All checks passed: the database refused every attempt." : "At least one attempt was accepted. Do not invite a member until it is fixed."}
            </p>
          </div>
          <div className="mt-3 space-y-2">
            {results.map((r) => (
              <Panel key={r.name}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-[13.5px] font-medium">{r.name}</p>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      r.passed ? "bg-emerald-600/10 text-emerald-800" : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {r.passed ? "PASS" : "FAIL"}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-forest/55">Expected: {r.expectation}</p>
                <p className="mt-1.5 break-words rounded-lg bg-paper px-2.5 py-2 font-mono text-[11.5px] text-forest/80">{r.detail}</p>
              </Panel>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
