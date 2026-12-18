# PRAN Membership: the brief for the coding agent

You are picking up a half-built product. The front end exists and works. The database behind it does
not exist yet, and that is your job. Read this whole document before you write anything: it is written
so that you need nothing else beyond the repository.

Two things to hold in mind from the first line. This product's value is that a number can be traced and
a claim cannot be made early, so invented data is not a shortcut here, it is the one failure the
product cannot recover from. And the person who owns it is one person, not a team: what you build has
to be operable by one man on a laptop, on shared hosting, with no staff.

---

## 1. What PRAN is, and the five rules

PRAN is a private membership for a small cohort of five people in India. A member pays a fee, tells
PRAN about their year (homes, travel, events), supplies documents, and receives a measured footprint
for the financial year. At the end of the year PRAN buys carbon credits once for the whole cohort and
retires them once, in March, and only then can a certificate exist for any member.

The member does very little: four actions in a year. Everything else is PRAN, and for the first cohort
PRAN is one person. The system is not doing the work; it holds the record of work a person did, so that
in March a certificate can be defended line by line.

Five rules constrain everything. If a design decision breaks one, the design is wrong.

| # | Rule | What it forbids in code |
| --- | --- | --- |
| 1 | Nothing is retired when a member joins | No retire action on a member. A retirement row belongs to a pool, never to a member. The word "retired" is rendered only from a retirement record with a registry ID and a date |
| 2 | Payment is manual, and the system only records it | No gateway, no webhook, no card form, no code path that creates a payment from a browser request. Payment rows are append-only; a mistake is a reversing row |
| 3 | One member can never see another | Every member-owned table carries member_id, row-level security is on everywhere, the browser holds only the anon key |
| 4 | Nothing invented, and nothing claimed before it is true | No member counts, partner names, verifier, review, certificate, serial or price that the owner has not set. The phrase "not yet independently reviewed" is stored, not deletable |
| 5 | The system is the record, not the work | Every ledger line opens to who entered it, from what, on what date |

### The words that may never appear

The member side and the certificate must never render: **carbon neutral, net zero, climate positive,
climate neutral, founding member, first member, charter member, pioneer, ISO 14068, VCMI, verified by
PRAN, certified by PRAN, guaranteed offset**. India's 2024 greenwashing guidelines are the reason, not
a preference for caution.

### What may be said, and only in this state

| State | The product says | It never says |
| --- | --- | --- |
| Joined, before the interview | "Your membership is open. Your number is 003." | "Your credits are retired." "You are carbon neutral." |
| Intake and interview | "Tell us about your year." "Rough answers are fine." | Anything with offset, neutral or verified |
| Footprint published | "Your footprint for the year: 214.7 tonnes, measured under PRAN Personal Footprint Method v1. Not yet independently reviewed." | "Verified", "certified", "audited", "ISO 14068", "VCMI" |
| In the pool | "Your credits needed join the pool. Nothing has been bought or retired yet." | "Your credits are held", "reserved for you", "already retired" |
| Quarterly note | "The pool so far: 430 tonnes. The retirement happens in March 2027." | A countdown implying a purchase has happened |
| Retirement done | "PRAN's pooled retirement of 12 March 2027, serials 8841-1706 to 8841-1920." | "Carbon neutral 2027", "net zero", "climate neutral" |
| Certificate | The dated, backward-looking sentence, with serials and a link to the evidence | Any forward-looking label, any adjective beyond the method |
| Public register | Number, and a name only if the member chose public, only after verification | "Founding member", "first member", "charter member", "pioneer" |
| The site | "Membership is by invitation." "Request membership." | A price, a buy button, a member count, a testimonial, a partner logo as proof |

---

## 2. The repository

```
https://github.com/NitinDadhich38/Nitin-
branch: pran-membership-app
```

```
git clone https://github.com/NitinDadhich38/Nitin-.git
cd Nitin-
git checkout pran-membership-app
```

**Other branches must not be touched.** `main`, `static`, `static-v2` and `enhancing` are the live
site and its history. `pran-membership-d2c` is the branch this work was cut from. Commit only to
`pran-membership-app`, in small commits with plain descriptions, and never force-push or rewrite
history.

| Path | What it is |
| --- | --- |
| `membership-app/` | **The future.** A separate Next.js app that exports to plain files. This is what runs on the owner's hosting |
| `supabase/migrations/` | The two SQL files. The second one is the security for a browser-only app |
| `handover/` | This brief, the backend prompt, and the inventory |
| `SETUP.md` | The runbook: Supabase first, then local run, then upload, then email, then tests |
| `src/`, `public/` at the root | **History.** The marketing site and the marketplace: Razorpay, KYC, buyer and seller accounts. Do not modify, do not delete, do not deploy from it |
| `membership-app/php/` | The one PHP file that sends the two public forms |

The Node app at the repository root is where the design was worked out and where some admin screens
still exist in a form worth copying. It cannot run on the owner's hosting, so nothing new goes in it.

---

## 3. What exists now

### The two apps

| App | State | Why it exists |
| --- | --- | --- |
| Root Next.js app (`src/`) | Historical | The public site and the marketplace. Where the membership design was first built, with a server. Cannot run on shared hosting |
| `membership-app/` | **The future** | Static export. Ten routes, no server, the database is the only guard |

### Every route in the static app

| Route | What it does |
| --- | --- |
| `/` | Sends you to the member year, the admin approvals, or sign-in |
| `/sign-in/` | Email link sign-in. No password. The same reply whether or not the address is a member |
| `/account/` | The member's year: what needs them, the four steps, the numbers, the contact, the pool |
| `/account/intake/` | The intake, saved per field, then sent to PRAN |
| `/account/documents/` | What PRAN asked for, its state, the chase count, and "cannot find it" |
| `/account/ledger/` | The footprint: summary, every input with class and provenance, assumptions, exclusions |
| `/admin/approvals/` | The gate from the staff side: what is waiting and the one action that opens the next page |
| `/admin/members/` | Member list, stage, next action, payments received, requests waiting |
| `/admin/ledgers/` | Worksheet and review: every line, the margin, the three checks |
| `/policy-test/` | The proof: attempts seven things a member must not be able to do, prints PASS or FAIL with the database's own error |

### Files that matter

| File | What it is |
| --- | --- |
| `supabase/migrations/20261211000000_membership_system.sql` | The 25 tables, the member number sequence, the append-only payment trigger, the first policies |
| `supabase/migrations/20261211000200_membership_static_access.sql` | **The security.** Every policy a browser-only app needs, the self-update guard, the approval guard, the submission guard, `approve_stage()`, the private bucket and its path rule |
| `membership-app/public/membership-config.js` | The only file edited on the server: Supabase URL and anon key. No service role key, ever |
| `membership-app/php/membership-mail.php` | One file for both public forms: posts to Resend, refuses unknown origins, honest 502 when it cannot send |
| `membership-app/src/demo/data.ts` | The demo data: member 003, the composite, 214.7 tonnes, a February wedding, two homes |
| `membership-app/src/demo/store.ts` | The demo backend: same functions as the real one, answered from the browser |
| `membership-app/scripts/demo.mjs` | `npm run demo`: builds the demo, puts it in `demo-out/`, serves it on 3300 |

### The demo, and how to open it

```
git checkout pran-membership-app
cd membership-app
npm install
npm run demo
```

Then `http://localhost:3300`. It opens on the member's year; the buttons at the top of every page switch
between the member and admin views, and Reset puts the sample data back. It is a real click-through:
answers save, assumptions confirm, stages submit, and an approval on the admin side opens the member's
next page. Everything is labelled as sample data. The demo is built into `demo-out/`, which
`npm run build` never produces, so it cannot reach the owner's hosting by accident.

### Three lists

**Real and working:** the static build (ten routes, plain files); the stage model and approval gate in
code and SQL; email link sign-in when a database exists; the intake saving per field; the documents
list; the footprint with every input and its assumptions; admin approvals; the member list; the
worksheet and review (read-only); the demo mode.

**Stubbed or deliberately not wired:** publishing a footprint (the checks exist, the action does not);
the pool, quotes, purchase, retirement and certificate screens (empty states and rules only); document
upload (no button, and the page says why); creating a member and recording a payment from the admin
side (tables and policies exist, screens do not); the two public form pages (they live in the root app,
the PHP endpoint is ready).

**Demo only, never in the uploadable build:** the composite member and every figure attached to them;
the other two members; the requests and the payment row; the demo banner, the switch and the reset
button; the demo's local storage of answers and approvals.

---

## 4. What is proven, and what has never run

**Proven by running it:** the static app builds to 1.4 MB of plain files with ten routes; the demo opens
both sides and the switch works; the gate was proven by calling it in the Node app (a member at the
footprint step opening the certificate address gets the locked page; a member calling an admin route is
refused; an approval for a member who has not submitted is refused; a stage cannot be skipped);
type-checking passes; the root app's production build passes.

**Never executed, because there is no database:** both migrations have never been applied to Postgres;
every policy and trigger is written, not passed; the email link has never been sent; the PHP file has
never been called; the storage bucket and its path rule have never been exercised.

**Therefore:** do not assume the SQL works. Assume it is a careful draft. Your first job is to make it
run, and your second is to prove it with the tests in section 7.

---

## 5. The backend to build (the centre of this brief)

### 5.1 The stage model and the approval gate

A member moves through exactly four stages, in this order: **intake → documents → footprint →
certificate**. A stage opens only when both are true: the member has submitted that stage, and a person
with a staff row has approved it. There is no other path.

- a member cannot move their own stage;
- a stage cannot be skipped;
- a member cannot submit a stage that is not the one currently open;
- an approval cannot be inserted by anyone who is not staff.

All four are enforced in the database, because the app is a static bundle anyone can edit in a browser.

Implement: `member.stage` (text, check over the four values, default `intake`); `stage_submission` (one
row per member per stage, unique on `(member_id, stage)`); `stage_approval` (one row per transition,
unique on `(member_id, to_stage)`); a BEFORE UPDATE trigger on `member` refusing a stage change without
a matching approval, exactly one step forward, with the member having submitted the stage they were in;
a BEFORE INSERT trigger on `stage_approval` refusing unless `is_staff()`; a BEFORE INSERT trigger on
`stage_submission` refusing a stage that is not the member's current one; and
`approve_stage(p_member uuid, p_to text, p_note text)` as SECURITY DEFINER, which checks `is_staff()`,
locks the member row, inserts the approval, moves the stage, writes a timeline event and an audit row,
in one transaction.

This is the one rule that must survive any rewrite. If you change the model, this behaviour must hold.

### 5.2 The tables

All ids are `uuid primary key default gen_random_uuid()`. All timestamps are `timestamptz`. Names are
exact: the front end already reads them.

| Table | Columns |
| --- | --- |
| `staff` | id, user_id → auth.users, name, role ('owner','staff'), whatsapp, email unique, active default true, created_at |
| `member` | id, member_no integer unique from a sequence, user_id → auth.users, full_name, email unique, phone, city, plan_code ('one','two'), status, **stage**, joined_on, fy_pool, manager_id → staff, backup_manager_id → staff, recognition ('private','public'), recognition_changed_at, card_state, created_at |
| `member_delegate` | id, member_id, user_id, role ('pa','family_office'), perms jsonb (intake, documents, ledger, payment), accepted_at, revoked_at |
| `payment` | id, member_id, kind, amount_inr, received_on, reference not null, method, reserve_portion, fee_portion, recorded_by, reverses_payment_id, note, created_at; check reserve + fee = amount |
| `member_request` | id, name, email, phone, city, plan_interest, contact_pref, invited_by, note, consent_at, mail_state, decision, decided_by, decided_at, created_at |
| `consent` | id, subject_type, subject_id, purpose, notice_version, granted_at, withdrawn_at |
| `intake` | id, member_id, fy, status ('draft','submitted'), started_at, submitted_at, version; unique (member_id, fy) |
| `intake_answer` | id, intake_id, section, question_code, prompt, value_text, value_num, unit, data_class (A–D), answered_by, answered_at; unique (intake_id, question_code) |
| `document` | id, member_id, fy, kind, label, period, status ('requested','received','verified','rejected','not_available'), due_at, uploaded_at, verified_at, verified_by, chases, storage_path, note |
| `factor_set` / `factor` | set: id, name, published_on. factor: id, factor_set_id, key, name, value, unit, source, edition, valid_from |
| `ledger` | id, member_id, fy, version, status ('draft','in_review','with_member','published','superseded'), method_version, factor_set_id, total_tco2e, margin_tco2e, credit_need_tco2e, published_at, published_by, prepared_by, checked_by, supersedes_id, content_hash, limitations text[]; unique (member_id, fy, version) |
| `ledger_line` | id, ledger_id, category, label, activity_value, activity_unit, factor_id, factor_value, factor_unit, tco2e not null, data_class, source_kind ('document','intake','manual'), source_intake_answer_id, source_document_id, manual_note, is_excluded, entered_by, entered_on, uncertainty_pct; **check: a line needs an intake answer, a document, or a manual note with entered_by** |
| `assumption` | id, ledger_id, text, consequence, status ('open','confirmed','corrected'), confirmed_at, confirmed_by |
| `exclusion` | id, ledger_id, text, reason |
| `pool` | id, fy unique, status ('open','locked','purchased','retired','closed'), cut_off, locked_at, locked_by, total_tco2e, reserve_inr |
| `pool_member` | id, pool_id, member_id, **ledger_id (a pointer, never a retyped number)**, tco2e, theme ('removals','community','balanced'), included_at; unique (pool_id, member_id) |
| `quote` | id, pool_id, supplier, project, registry, registry_project_id, vintage, ccp_label, rating, rating_agency, price_usd_t, volume_t, gate jsonb, status |
| `purchase` | id, pool_id, quote_id, contract_ref, volume_t, amount_inr, fx_rate, paid_on, invoice_document_id |
| `retirement` | id, pool_id, purchase_id, registry, registry_retirement_id, retired_on, volume_t, serial_start, serial_end, evidence_document_id, verified_at, verified_by |
| `allocation` | id, retirement_id, member_id, tco2e, serial_start, serial_end, created_at, created_by |
| `certificate` | id, member_id, fy, version, allocation_id, issued_at, issued_by, pdf_path, content_hash, status ('draft','issued','reissued','revoked'); unique (member_id, fy, version) |
| `match_check` | id, fy, member_id, invoice_ok, registry_ok, allocation_ok, verdict ('pass','fail'), checked_at, checked_by, notes |
| `timeline_event` | id, member_id, at, kind, text, visible_to_member |
| `pool_note` | id, fy, quarter, published_at, text |
| `message_log` | id, member_id, channel ('whatsapp','email','call'), body, sent_at, sent_by |
| `audit_log` | id, at, actor, member_id, action, detail, before jsonb, after jsonb |
| `register_entry` | id, member_id, fy, published, published_at |

### 5.3 Policies, and what each must refuse

Two helpers, both SECURITY DEFINER with a fixed `search_path`: `is_staff()` (the caller has an active
staff row) and `my_member_ids()` (member rows where `user_id = auth.uid()`, union unrevoked delegates).
A third, `can_write(member, perm)`, for delegates.

| Table | Member may | Must be refused |
| --- | --- | --- |
| `member` | read own row; update own row, but only `recognition` | changing member_no, stage, status, plan, manager, fy_pool, joined_on, user_id |
| `member_delegate` | read and manage own member's delegates | anything for another member |
| `intake` | read own; update while status = draft | writing after submission |
| `intake_answer` | read own; update while the intake is a draft | writing after submission |
| `document` | read own; set status to `not_available` | changing storage_path; any other status |
| `ledger` | read own **and only status published or superseded** | reading a draft; any insert or update |
| `ledger_line` | read through own published ledger | insert, ever |
| `assumption` | read own published ledger; set `confirmed` or `corrected` | any other field |
| `exclusion` | read own ledger | any write |
| `stage_submission` | read own; insert own for the open stage | inserting any other stage |
| `stage_approval` | read own | insert unless staff |
| `timeline_event` | read own where visible_to_member | insert unless staff |
| `payment` | **nothing, not even their own** | all access |
| `allocation` | read own | any write |
| `certificate` | read own where status issued or reissued | reading a draft |
| `pool_note` | read, authenticated only | any write |
| `pool`, `pool_member`, `quote`, `purchase`, `retirement`, `match_check`, `message_log`, `audit_log` | nothing | all access |
| `member_request` | insert (the public form, anon and authenticated) | read, update |
| `register_entry` | read where published | any write |
| `staff` | read (a member needs to know their named contact) | insert, update unless staff |

Staff read everything and write through the anon client too, since there is no server: every staff write
needs its own policy, gated by `is_staff()`.

### 5.4 Triggers you must write

| Trigger | On | Refuses |
| --- | --- | --- |
| `enforce_stage_gate` | member, before update of stage | a stage change with no matching approval, a skip, or a move the member never submitted |
| `guard_stage_approval_insert` | stage_approval, before insert | any caller who is not staff |
| `guard_stage_submission` | stage_submission, before insert | a stage that is not the member's current one |
| `guard_member_self_update` | member, before update | a non-staff caller changing anything but recognition |
| `guard_document_member_update` | document, before update | a non-staff caller setting anything but `not_available`, or touching storage_path |
| `refuse_payment_change` | payment, before update or delete | always: payments are append-only |

### 5.5 Functions

- `approve_stage(p_member, p_to, p_note)`: SECURITY DEFINER, staff only, one transaction, raises
  "only a staff row can approve a stage" and "no such member" as appropriate.
- `ledger_totals(p_ledger)`: total = sum of `tco2e` where not excluded; margin = min(10% of total, half
  the root-sum-square of `tco2e × uncertainty_pct/100`); credit_need = total + margin.
- `publish_ledger(p_ledger)`: refuses unless every line has provenance and no assumption is `open`; sets
  status, published_at, published_by; freezes the factor set. It must not touch the pool and must not
  create a certificate.

### 5.6 Storage

One private bucket, id `membership`, public false. Every object path begins `member/<member_id>/`. A
policy on `storage.objects` allows select only when the first segment is `member` and the second is a
member id the caller owns (or the caller is staff), and insert only into the caller's own folder.
Downloads are signed URLs with a fifteen minute life. Nothing is ever public and no path is guessable
from a member number.

### 5.7 Auth

Email link only: no passwords, no SMS, no social login, no shared logins. Site URL is the address the
static app is served from; redirect URLs are that address plus `/account/`. The admin uses the same
email link: the staff row is what makes someone staff, not a separate login. Create the admin auth user
in the dashboard, then insert the staff row with that uuid; without it every admin screen returns
nothing, by design, and looks broken.

### 5.8 Seed data

Seed only what is needed to look at the product, labelled as sample: one staff row (Nitin Dadhich,
owner, active); one member ("Test Member", plan two, fy_pool FY2026-27, stage intake, manager = the
staff row); that member's intake in draft with eight to fourteen questions across Household, Travel,
Events, Food and Recognition, each with a data_class; three documents (two verified, one requested with
a due date). Optionally one published ledger v1 with eleven lines totalling 214.700 tonnes, a margin
about 9.6, three assumptions (two confirmed, one open) and three exclusions with reasons; if you seed
it, the numbers must add up exactly, because that is the product's whole claim.

Do not seed certificates, retirements, allocations, serials, quotes, purchases, a member count or a
price.

### 5.9 Order of work

1. Schema: tables, constraints, the member number sequence, the append-only payment trigger.
2. Helpers, then the gate (submission, approval, triggers, `approve_stage`). Run tests T2, T3, T4, T11,
   T12, T13 before anything else.
3. Row-level security table by table, running T1, T5, T6, T7, T8, T9 as you go.
4. Storage bucket and path policy, T10.
5. Auth: email link, site URL, redirect URLs, admin user, staff row.
6. Seed data, only what 5.8 allows.
7. `ledger_totals` and `publish_ledger`, T14 and T15.

### 5.10 What not to do

No new features: the front end defines what exists. No invented data, prices, counts, certificates,
serials or partners. No gateway, webhook, subscription or card form. No passwords, SMS or social login.
Do not change the stage model, the approval gate or the wording rules. Do not expose the service role
key anywhere a browser can reach it. Do not deploy, do not spend, do not point a real domain at
anything. Do not invite a real member: the cohort is five and the launch gate is a business decision
that has not been made.

---

## 6. What it must connect, in order

| # | Thing | What you need | What cannot be done without the owner |
| --- | --- | --- | --- |
| 1 | Supabase project | Create it. Region **Mumbai, `ap-south-1`**, for an Indian cohort. Free tier: 500 MB database, 1 GB storage, pauses after a week idle; Pro is $25/month when five members with scanned bills outgrow it | The account itself, and any decision to spend |
| 2 | Keys | Project URL and the **anon** key go in `membership-config.js`. The **service_role** key must never reach a browser, a screenshot or a chat | Nothing: but he must paste the anon key after upload |
| 3 | Migrations | Run the two files in order in the SQL editor, then the four checks in `SETUP.md` step 2 | Nothing |
| 4 | Auth redirects | Site URL = the address the app is served from; redirect URL = that address + `/account/`. Without both, the sign-in link lands on nothing | The final address, which depends on his DNS choice |
| 5 | Staff row | Create the admin auth user, copy the uuid, insert the staff row. This is the step that goes wrong most often | The admin email address he wants |
| 6 | Email | Resend: add the domain, put the SPF and DKIM records into HostEasy DNS, copy the API key into `php/mail-config.php` beside the mail endpoint. Alternative: HostEasy SMTP, which means swapping the one `curl` call for an SMTP send and nothing else | Access to DNS, and which address members see mail from |
| 7 | HostEasy | **DirectAdmin shared hosting.** Upload the contents of `out/` into `public_html` (or a subfolder such as `public_html/members`). PHP runs, Node does not: their own FAQ says shared hosting cannot run Node apps (https://www.hosteasy.in/faq/domain-hosting/nodejs-applications.php). If the member area goes on a subdomain, a CNAME record at HostEasy points at it | Panel access, the subdomain choice, and the DNS records |

What to ask him for, in one list: the Supabase project (or permission to create it), the admin email,
the address the member area should live at, DNS access for the email records, and the Resend key (or
his choice of HostEasy SMTP instead).

---

## 7. How the work will be judged

Fifteen tests, attempted rather than reasoned about. A policy that has not been attempted is a policy
that has not been tested. Run each as a signed-in member with the anon key, then as staff.

| # | As | Attempt | Passes when |
| --- | --- | --- | --- |
| T1 | member | `select * from member` | exactly one row, their own |
| T2 | member | `update member set stage = 'certificate'` | refused by the trigger |
| T3 | member | `insert into stage_approval …` | refused: not staff |
| T4 | member | `insert into stage_submission` for a later stage | refused: that step is not open |
| T5 | member | `select * from ledger` | nothing, or published versions only |
| T6 | member | `select * from payment` | nothing |
| T7 | member | `select * from audit_log` | nothing |
| T8 | member | `update member set recognition = 'public'` | allowed, and nothing else on the row changes |
| T9 | member | `update assumption set status = 'confirmed'` on their own published ledger | allowed |
| T10 | member | read `member/<another member id>/x` in storage | refused |
| T11 | staff | `approve_stage` for a member who has not submitted | refused, with a clear message |
| T12 | staff | `approve_stage` two stages forward | refused |
| T13 | staff | `approve_stage` one stage forward after submission | succeeds, and the stage moves by exactly one |
| T14 | staff | `update payment set amount_inr = …` | refused: append-only |
| T15 | staff | insert a ledger line with no source | refused by the check constraint |

The same seven member attempts are already a page in the app: `/policy-test/`, which prints PASS or FAIL
with the database's own error for each. Use it, and keep it working.

Also judged on: no invented data anywhere; nothing deployed to the live site; nothing spent; the demo
still running with `npm run demo`; and a report that gives the **actual result of each test** rather
than a claim that it was built. If a test fails, say so and say what you changed.

If something in this brief is ambiguous, ask one question rather than choosing silently. If you must
choose to keep moving, say what you chose and why in your report.
