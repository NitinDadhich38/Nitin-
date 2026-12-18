# PRAN membership: current deployment path

> **Current app:** use the root Next.js/Node application and follow [HOSTEASY-DEPLOY.md](HOSTEASY-DEPLOY.md). The static app instructions below describe an earlier prototype and are retained as historical setup notes; they do not deploy the current member/admin journey.

The current app requires a Node.js application runtime. It is packaged with `npm run build:hosteasy` as a standalone Node bundle. Do not follow the old static upload steps below for a live deployment.

---

# Historical static membership prototype setup

The member area is a small static app in `membership-app/`. It has no server: it talks to Supabase
directly from the browser, and the database is what protects one member from another. That is why
**the database comes first**: until it exists, the app has nothing to read and shows only a notice
saying it is not configured.

Order, in one line: **Supabase project → migrations → admin user and staff row → keys in the config
file → run it locally against that project → build → upload → email → run the tests.**

The free Supabase project is also the test environment. What you click through locally is the same
database the uploaded site uses, which is the point: there is no second thing to set up. The
consequence is that deleting the project later deletes the test data with it, and that a mistake made
while testing is a mistake in the real record. Keep the test member clearly named.

---

## 1. Create the Supabase project (step one, about five minutes)

1. Sign up at supabase.com and create a project. Choose the Mumbai region (`ap-south-1`).
2. Save the database password it gives you somewhere safe; it is not needed by the app, only for
   direct database access.
3. Free plan limits: 500 MB database, 1 GB file storage, two projects, and the project **pauses after
   a week with no activity**. Five members fit easily. A hundred with scanned bills will not, and the
   paid plan is 25 dollars a month.
4. Project settings → API. You need two values now and one later:
   - **Project URL** — goes in the config file.
   - **anon public key** — goes in the config file.
   - `service_role` key — **never** put this in the app. It bypasses every rule. Nothing in the static
     app uses it.

---

## 2. Apply the migrations, then create the admin (the step that goes wrong)

In Supabase → SQL editor, run these two files **in this order**, each in full:

1. `supabase/migrations/20261211000000_membership_system.sql` — the tables.
2. `supabase/migrations/20261211000200_membership_static_access.sql` — the rules, which in a static
   app are the only protection there is.

**How to tell it worked.** Run these four and compare:

```sql
select count(*) from member;                                   -- 0
select count(*) from stage_approval;                           -- 0
select proname from pg_proc where proname = 'approve_stage';   -- one row
select id from storage.buckets where id = 'membership';        -- one row
```

Any "relation does not exist" means the file did not run in this project.

**Create the admin.** Authentication → Users → Add user. Use the email you want as admin, confirm it
if Supabase asks. Then copy that user's UUID and run:

```sql
insert into staff (user_id, name, role, email, whatsapp, active)
values ('<paste the uuid>', 'Nitin Dadhich', 'owner', 'you@pranglobal.com', '917296815012', true);

select name, email, active from staff;   -- one row, active = true
```

Without that staff row, the admin side is refused by the database. It will not "sort of work": it will
return nothing, which is the correct behaviour and looks like a bug.

**Create a test member** so there is something to look at. In Authentication → Users, add a second
user (your own second email is fine), copy its UUID, then:

```sql
insert into member (user_id, full_name, email, phone, city, plan_code, fy_pool, manager_id, stage)
values ('<test user uuid>', 'Test Member', 'test@yourdomain.com', '+910000000000', 'Jodhpur',
        'two', 'FY2026-27', (select id from staff limit 1), 'intake');

insert into intake (member_id, fy, status)
values ((select id from member where email = 'test@yourdomain.com'), 'FY2026-27', 'draft');
```

---

## 3. Put the keys in the config file and run it locally

The app reads one file, `membership-config.js`, at runtime. Editing it needs no rebuild, which is why
it is the only thing you touch on the server.

For local running, edit `membership-app/public/membership-config.js`:

```js
window.PRAN_CONFIG = {
  supabaseUrl: "https://<your-project>.supabase.co",
  supabaseAnonKey: "<the anon public key>",
};
```

Then:

```
cd membership-app
npm install
npm run dev
```

Open `http://localhost:3200`. Sign in at `/sign-in/` with the test member's email; the link arrives by
email from Supabase. Open the account, fill a little of the intake, leave a field and come back to it:
it is saved on the server, not in the tab.

**Also set the redirect URL now**, or the link will land on nothing: Supabase → Authentication → URL
configuration → Site URL `http://localhost:3200`, and add `http://localhost:3200/account/` to the
redirect URLs. When you upload, add the real address there too.

---

## 4. Build it and upload it

```
cd membership-app
npm run build
```

The output is `membership-app/out/`. That folder is the whole site: plain files, no Node, nothing to
start.

1. In DirectAdmin, open the domain or subdomain the member area will live on.
2. Upload **the contents of `out/`** into that site's `public_html` (or a subfolder such as
   `public_html/members`, in which case the member area is `pranglobal.com/members/`).
3. Edit `membership-config.js` **in the uploaded folder** and paste the same two values.
4. In Supabase → Authentication → URL configuration, set the site URL to the uploaded address and add
   `https://<that address>/account/` to the redirect URLs.
5. Visit the address. If it says "Not configured yet", the config file did not upload or the values are
   empty. If it says "The record could not be reached", the keys are wrong for this project.

Do not point pranglobal.com at it yet. Use a subdomain, and leave the existing site serving.

---

## 5. Email: the two public forms

The forms post to one PHP file, because DirectAdmin runs PHP and this needs no extra service.

1. Upload `membership-app/php/membership-mail.php` to the site, for example at
   `public_html/mail/membership-mail.php`.
2. Copy `php/mail-config.example.php` to `mail-config.php` **beside it**, and fill in the Resend key,
   the from-address on your domain, and the inbox that should receive requests. That file is the only
   secret on the server; it is not in the repository and must not be.
3. In `membership-mail.php`, set `$allowed` to the addresses that may call it. Anything else is
   refused with a 403.
4. In Resend, add your domain and put the SPF and DKIM records it gives you into HostEasy DNS. Until
   the domain is verified, sends are rejected.
5. If you would rather use HostEasy's own SMTP, ask them for host, port (587 or 465), user, password and
   the daily limit. That replaces the one `curl` call in the PHP file with an SMTP send; nothing else
   in the app changes, because the browser never sends mail itself.

The form fails loudly: a missing config file returns 503 "mail is not configured yet", and a refused
send returns 502 with a message to try again. It never pretends to have sent.

---

## 6. The tests

**A. The policy test, which is the one that matters.** Sign in as the test member, then open
`https://<your address>/policy-test/` and press the button. It attempts the things a member must not be
able to do and prints PASS or FAIL with the exact error the database returned:

| Attempt | Passes when |
| --- | --- |
| (a) Select another member's row | only your own row comes back |
| (b) Move your own stage forward | refused, by the trigger |
| (c) Approve your own stage | refused, because you are not a staff row |
| (d) Submit a step that is not open | refused, by the trigger |
| (e) Read an unpublished footprint | nothing unpublished comes back |
| (f) Read payment rows | refused, or nothing comes back |
| (g) Read the audit log | refused, or nothing comes back |

Run it as a **member**, not as staff: a staff row is allowed to do most of this, and every check would
read as a failure while the database is behaving correctly. If any check fails, do not invite a member.

**B. The product checks, by hand.**

1. Sign in with the test member's email. Expected: the link arrives, opening it lands on the account.
2. Type in one intake answer and leave the field. Expected: "Saved". Reload: still there.
3. Send the intake. Expected: "With PRAN for approval".
4. Open `/account/ledger/` directly. Expected: "This page opens later", with nothing from the footprint.
5. Sign in as the admin. Expected: the approvals page, with the test member waiting.
6. Approve it. Expected: the member's documents step is now open, and their timeline shows it opened.
7. As the admin, try to approve a member two steps forward (or approve someone who has not submitted).
   Expected: refused, "only the approvable step can be opened" or "the member has not submitted".
8. As the member, open `/admin/members/`. Expected: no member list, and the "staff only" notice.
9. Fill the public request form. Expected: the thank-you panel, and an email to the inbox in
   `mail-config.php` within a minute.
10. Break the config on purpose (empty the anon key). Expected: "The record could not be reached", not
    an empty account.

---

## 7. Troubleshooting

**1. "Not configured yet" on the uploaded site.** `membership-config.js` did not upload, or both values
are empty. It must sit beside `index.html`, not inside `_next`.

**2. "The record could not be reached: Invalid API key".** The anon key belongs to a different project,
or has been copied with a line break. Copy it again from Project settings → API.

**3. The admin side shows "Staff only".** There is no `staff` row for that auth user, or `active` is
false, or the `user_id` does not match. Compare `select id, email from auth.users;` with
`select user_id, email, active from staff;`.

**4. The sign-in email never arrives, or the link lands on a blank page.** Two causes, both needed:
the sending domain is not verified in Supabase's mail settings or Resend, and the address you are on is
not in Supabase → Authentication → URL configuration (site URL and redirect URLs).

**5. The request form says "Origin not allowed" or the browser blocks it.** The `$allowed` list in
`membership-mail.php` does not contain the exact address the form is served from, including `https`
and no trailing slash. Add it and re-upload the one file.

---

## 8. What must not be done yet

- **Do not point pranglobal.com at this.** Subdomain only, until the launch gate opens.
- **Do not merge the branch** into main, static, static-v2 or enhancing.
- **Do not invite a real member** before the 100 pre-invite gate, and not before the policy test passes.
- **Do not publish a price, a member count, a certificate or a retirement claim.** None of them exist.
- **Do not put the `service_role` key in `membership-config.js`.** It would give every visitor the keys
  to every member's record.
- **Do not turn on document upload** until the storage policy has been tested with two members, to
  confirm one cannot open the other's file.
