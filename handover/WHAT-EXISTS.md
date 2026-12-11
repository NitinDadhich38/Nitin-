# PRAN membership: handover

Written 11 December 2026. This is everything someone needs to pick the work up: what exists, what is
proven, what is not, how to open it, and a single prompt for the next person to build the backend.

---

## 1. The branch, and the two apps in it

Everything is on **`pran-membership-app`**, cut from `pran-membership-d2c` (which is itself based on
`static-v2`). Nothing is merged, nothing is deployed, and no key has ever been used.

```
main            ca5519f     untouched
static          6408ea2     untouched
static-v2       fcb4023     untouched
enhancing       81fd200     untouched
pran-membership-d2c  9398444 untouched
pran-membership-app  the work
```

Commits on the branch, oldest first:

| Commit | What it did |
| --- | --- |
| `1b10fea` | The Node app: 13 member screens, 17 admin screens, the stage gate in code |
| `2619eef` | Schema migration v1, the gate fix, README |
| `ff07ebd` | Supabase backend for the Node app |
| `40a6581` | SETUP.md, the runbook for the Node path |
| `d3c7ba2` | **The static app**: separate directory, database as the only guard, PHP mail |
| `d298df4` | Policy test page, worksheet and review, runbook reordered |
| the top commit | Demo mode for the static app: sample data, the member/admin switch, `npm run demo` |

**Which app is the future, stated once:** `membership-app/` is the future. His hosting is DirectAdmin
shared hosting on HostEasy, which runs PHP and not Node (their own FAQ says so), so the member area has
to be a folder of static files. The Node app at the repository root is **historical**: it is where the
design was worked out and where the remaining admin screens are still written in a form that can be
copied, but it cannot run on his hosting and nothing more will be built in it.

The two share the same database design, the same stage model and the same wording. The difference is
where the rules are enforced: in the Node app a server did some of it; in the static app the database
does all of it.

---

## 2. Every route in the static app

Built with `output: "export"`, so each is a folder with an `index.html`.

| Route | What it does |
| --- | --- |
| `/` | Sends you to the right place: the member year, the admin approvals, or sign-in |
| `/sign-in/` | Email link sign-in. No password. Says the same thing whether or not the address is a member |
| `/account/` | The member's year: what needs them, the four steps, the numbers, the contact, the pool |
| `/account/intake/` | The intake, saved per field as they leave it, then sent to PRAN |
| `/account/documents/` | What PRAN asked for, its state, the chase count, and "cannot find it" |
| `/account/ledger/` | The footprint: summary, every input with its class and provenance, assumptions, exclusions |
| `/admin/approvals/` | The gate from the staff side: what is waiting, and the one action that opens the next page |
| `/admin/members/` | The member list, their stage, the next action, payments received, and requests waiting |
| `/admin/ledgers/` | Worksheet and review: every line, the margin, the three checks |
| `/policy-test/` | **The proof.** Attempts seven things a member must not be able to do and prints PASS or FAIL with the database's own error |

The member routes are gated three times: the nav hides what is not open, the page renders "this page
opens later" if it is not open, and the database refuses the read or the write regardless.

---

## 3. Every file that matters

| File | What it is |
| --- | --- |
| `supabase/migrations/20261211000000_membership_system.sql` | The 25 tables, the member number sequence, the append-only payment trigger, the first set of policies |
| `supabase/migrations/20261211000200_membership_static_access.sql` | **The security.** Every policy a browser-only app needs, the self-update guard, the approval guard, the submission guard, `approve_stage()`, the private storage bucket and its path rule |
| `membership-app/public/membership-config.js` | The only file edited on the server: Supabase URL and anon key. No service role key, ever |
| `membership-app/php/membership-mail.php` | One file for both public forms: posts to Resend, refuses unknown origins, honest 502 when it cannot send |
| `membership-app/php/mail-config.example.php` | The shape of the secret file that must sit beside it |
| `membership-app/README.md` | Which folder to upload, where the config file is, the routes, what the database enforces |
| `membership-app/src/demo/data.ts` | **The demo data**: member 003, the composite, 214.7 tonnes, a February wedding, two homes |
| `membership-app/src/demo/store.ts` | The demo backend: same functions as the real one, answered from the browser |
| `membership-app/scripts/demo.mjs` | `npm run demo`: builds the demo, puts it in `demo-out/`, serves it on port 3300 |
| `SETUP.md` | The runbook: Supabase first, then local run, then upload, then email, then tests |
| `Docs/Membership-App-README.md` | The Node app's README, historical |

The demo build and the uploadable build are separate by construction: the demo flag changes the build
output directory and compiles the sample data in; the normal `npm run build` contains none of it. A
demo folder can never be uploaded by mistake because `npm run build` never produces one.

---

## 4. Three lists

**Real, and working today**
- The static build itself: ten pages, plain files, no server.
- The stage model and the approval gate, in code and in SQL.
- Sign-in by email link, when a database exists.
- The intake saving per field, the documents list, the footprint with every input and its assumptions.
- The admin approvals screen, the member list, the worksheet and review (read-only).
- The demo mode, which needs nothing and shows both sides.

**Stubbed, or deliberately not wired**
- Publishing a footprint: the review checks exist, the publish action does not.
- The pool, quotes, purchase, retirement and certificate screens: only the empty states and the rules.
- Document upload: no button, and the reason is on the page. It needs the storage policy tested with
  two members first.
- Creating a member from the admin side, and recording a payment: the tables and policies exist, the
  screens do not.
- The two public forms: they post to the PHP file, but the form pages themselves are still the ones in
  the Node app, not in the static app.

**Demo only, never in the uploadable build**
- The composite member and every figure attached to them.
- The two other members, the requests, the payment row.
- The demo banner, the member/admin switch and the reset button.
- The demo's local storage of answers and approvals.

---

## 5. What is proven, and what has never run

**Proven by running it**
- The static app builds to a folder of plain files (1.4 MB) with ten routes.
- The demo opens both sides: the member year renders with 214.7 tonnes, the four steps and the pool;
  the admin approvals page lists the waiting steps; the switch moves between them.
- In the Node app, the gate was proven by calling it: a member at the footprint step opening the
  certificate address gets the locked page; a member calling an admin route is refused; an approval
  for a member who has not submitted is refused; a stage cannot be skipped.
- Type-checking passes on both apps, and the Node app's production build passes.

**Never executed, because there is no database**
- Both migrations. They have never been applied to a Postgres instance.
- Every policy and trigger: the seven attempts on `/policy-test/` are written, not passed.
- The email link: never sent.
- The PHP mail file: never called.
- The storage bucket and its path rule.

Nothing above should be described as working until `/policy-test/` has been run against a real project
and every check says PASS.

---

## 6. How to open it

**The demo, no accounts and no keys (three commands):**

```
git checkout pran-membership-app
cd membership-app
npm install
npm run demo
```

Then open `http://localhost:3300`. It opens on the member's year; the buttons at the top switch to the
admin view, and Reset puts the sample data back. Everything on screen is labelled as sample data.

**The real path, in order:**

1. Create a Supabase project (Mumbai region). Note the Project URL and the anon public key.
2. Run the two migrations in the SQL editor, in the order listed in section 3, and check the four
   things in `SETUP.md` step 2.
3. Create the admin auth user, then insert the staff row (the exact SQL is in `SETUP.md`). Without it
   the admin side returns nothing, by design.
4. Create a test member and its intake (SQL in `SETUP.md`), so there is something to look at.
5. Put the URL and anon key in `membership-app/public/membership-config.js`; run `npm run dev` and sign
   in as the test member.
6. Set the site URL and redirect URL in Supabase → Authentication → URL configuration.
7. `npm run build`, upload the contents of `out/` to `public_html` (or a subfolder), edit
   `membership-config.js` in the uploaded folder, and add the real address to the redirect URLs.
8. Upload `php/membership-mail.php` with its `mail-config.php`, and verify the sending domain.
9. Sign in as the test member and run `/policy-test/`. Every check must say PASS before a real member
   is invited.
