# PRAN membership: how to run it, then how to take it live

Branch `pran-membership-app`. Nothing here is deployed. This is the order that works; do not skip
ahead, because each step depends on the one before it.

**The one thing to settle first.** pranglobal.com is on HostEasy. HostEasy's own FAQ says their
shared hosting does not run Node.js applications: no command line to install dependencies, shared
CPU and memory, and restricted ports (https://www.hosteasy.in/faq/domain-hosting/nodejs-applications.php).
Their Plesk hosting does list Node.js among supported technologies. So whether this can live on your
current plan depends on which plan you are on, and that decides the whole hosting section below.
Nothing else in the build changes either way.

---

## 1. Run it on your laptop first (about 15 minutes)

You need Node.js 18 or newer. Check with `node -v` in a terminal. If it prints nothing, install the
LTS build from nodejs.org.

```
cd <the folder you cloned>
git checkout pran-membership-app
npm install
npm run dev
```

Open `http://localhost:3000`. No keys are needed for this: with no `.env.local`, the app runs against
a local file at `.local-membership/db.json` and every screen carries a yellow "Local preview" banner.

Sign in at `http://localhost:3000/membership/sign-in`:

- **Member 003 (composite)** opens the member side. This member is illustrative: 214.7 tonnes, a
  February wedding at 75 tonnes, two homes. No such member exists.
- **PRAN admin** opens the admin side.

To start again from clean data, stop the server, delete `.local-membership/db.json`, start it again.

What to look at, in this order: your year, the footprint and its inputs, the assumptions, the
certificate page (it is locked, on purpose), then admin → Approvals and admin → Board.

---

## 2. Accounts to create, and what they really cost

| What | Free tier | When it stops being enough | Cost |
| --- | --- | --- | --- |
| Supabase (database, auth, file storage) | 500 MB database, 1 GB file storage, 2 projects, pauses after a week with no activity | Five members with scanned bills fit easily. A hundred with documents will not. | Pro, $25/month |
| Resend (email) | 3,000 emails a month, 100 a day | Plenty for this. Needs a verified sending domain. | Free until it is not |
| HostEasy | already paid | see section 3 | already paid, or a second small Node host |
| Domain and DNS | already paid at HostEasy | — | already paid |

Honest arithmetic: there is no version of this that costs nothing and is also reachable by a member.
A database and somewhere to run are the two things that cannot be faked. Expect roughly $25 a month
from the first real member, plus whatever hosting path you take in section 3.

---

## 3. Hosting: HostEasy, honestly

**Path A: your plan is Plesk and Node.js is available on it.**
Then the app can live on your existing account. I have not used HostEasy's Plesk panel, so I am not
going to invent click paths. Ask support these four things, in these words:

1. "On my plan, is the Node.js extension enabled in Plesk, and which Node versions can I select?"
2. "Can I run a Next.js app that needs `npm install` and `npm run build`, and is there a terminal or
   a git deploy in the panel?"
3. "How is the app's port exposed, and is there a reverse proxy in front of it?"
4. "What is the memory limit for a Node process on my plan?" (Next.js needs roughly 512 MB to build.)

If the answer to all four is yes, the shape is: upload the repo, select the Node version, set the
application root to the repo folder, set the startup command to `npm run start` after
`npm run build`, add the environment variables from section 6 in the panel, and point the subdomain
at the app. The exact buttons are theirs to confirm, not mine to guess.

**Path B: your plan is shared hosting.**
Then the member area cannot run there, and pranglobal.com should stay exactly where it is. Put the
app on a small Node host (Render, Railway and Fly all have a free or near-free tier) and point a
subdomain at it:

1. Deploy the branch to the Node host, with the environment variables from section 6.
2. In HostEasy DNS, add a CNAME for `members` pointing at the host's address.
3. In Supabase → Authentication → URL configuration, set the site URL to `https://members.pranglobal.com`
   and add it to the allowed redirect URLs.
4. Leave the existing site and email records untouched.

What to ask HostEasy support for Path B: "Can I add a CNAME record for a subdomain, and can I add
TXT and CNAME records for email domain verification?" If the answer to the second is no, use Path A
or move DNS.

---

## 4. Email: keeping it on your domain

The from-address stays yours either way: something like `membership@pranglobal.com`. What changes is
who sends it.

**My recommendation: Resend, with the domain verified at HostEasy DNS.** Reasons: the app already
uses it, every send is logged and searchable, and the SMTP password never sits in the app. It needs
three DNS records added where your domain's DNS lives (HostEasy): an SPF TXT record, a DKIM record,
and a return-path CNAME. Resend gives you the exact values.

**If you would rather everything sat with HostEasy: their SMTP.** Ask them: "Do you provide SMTP
relay for my domain, on which host and port (587 or 465), with what daily sending limit, and does it
require SPF and DKIM on my domain?" If they do, the app needs one file changed:
`src/lib/membership-mail.ts` currently calls Resend; it becomes an SMTP client (nodemailer) with
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` in place of `RESEND_API_KEY`. That is a small,
contained change, but it is a change, and it needs testing before a member ever sees it.

Pick Resend for the first member. Move to SMTP only if HostEasy's limits or deliverability force it.

---

## 5. The database step (the one most likely to go wrong)

1. Create a Supabase project. Choose the Mumbai region (`ap-south-1`) for an Indian cohort.
2. Project settings → API. Copy three values: the project URL, the `anon` public key, and the
   `service_role` key. The service role key is a master key: server-side only, never in a browser,
   never in a screenshot.
3. Open the SQL editor, paste the whole of
   `supabase/migrations/20261211000000_membership_system.sql`, and run it once. It is written to be
   safe to re-run.
4. **How to tell it worked.** Run these four checks in the SQL editor and compare:
   - `select count(*) from member;` → `0`
   - `select count(*) from stage_approval;` → `0`
   - `select proname from pg_proc where proname = 'approve_stage';` → one row
   - `select id from storage.buckets where id = 'membership';` → one row
   If any of those errors with "relation does not exist", the migration did not run in this project.
5. **Create the admin auth user.** Authentication → Users → Add user. Use the email you want as the
   admin, and either set a password or send an invite. Confirm the email if Supabase asks you to.
6. **Insert the staff row.** This is the step people skip, and without it the admin side signs you
   out in a loop. Copy the new user's UUID from the Users list, then:

   ```sql
   insert into staff (user_id, name, role, email, whatsapp, active)
   values ('<paste the uuid here>', 'Nitin Dadhich', 'owner', 'you@pranglobal.com', '917296815012', true);
   ```

   Then check: `select name, email, active from staff;` → one row, `active = true`.
7. A member is not a staff row and a staff row is not a member. The admin account has no member year
   of its own, which is deliberate: a mistake in one cannot leak the other.

---

## 6. Environment variables, exact names

Copy `.env.example` to `.env.local` for local use, or paste these into the host's panel. Names are
exact; a typo means the variable silently does nothing.

| Name | Where the value comes from | What breaks without it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL | The app stays in local preview and never touches the database |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → `anon` public key | Same |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page → `service_role` key | Admin screens cannot read or write anything (server-side only) |
| `RESEND_API_KEY` | Resend → API keys | The two public forms fail politely; nothing is sent |
| `PRAN_TEAM_EMAIL` | Your inbox | Request notifications have nowhere to go |
| `PRAN_FROM_EMAIL` | A verified sender on your domain | Sends are rejected by the mail provider |
| `NEXT_PUBLIC_SITE_URL` | `https://members.pranglobal.com` | Links inside emails point at localhost |
| `MEMBERSHIP_ACCESS_CODE` | Any long random string you choose | The private pre-interview page stays shut |
| `MEMBERSHIP_SESSION_SECRET` | Any long random string | Preview sessions cannot be signed; production uses Supabase auth instead |

After changing any variable, restart the app. Next.js reads them at start, not on every request.

---

## 7. The first member, end to end, and what is still by hand

1. They send the request form at `/membership/request`. It emails you. **It does not yet write to the
   database**; that is one of the remaining build steps, and until then the request lives in your inbox.
2. You decide. If yes, you record the payment and create the member in admin → Add a member. The
   number is issued by the database and cannot be typed.
3. **By hand today:** you send the introduction on WhatsApp from the contact screen (the button fills
   the words in; you press send), and you tell them to sign in at `/membership/sign-in` with their
   email. There is no automatic invitation email yet.
4. They sign in. Supabase emails them a single-use link. Opening it signs that device in.
5. They fill the intake, which saves on every field. They send it to you.
6. **You approve it** in admin → Approvals. Only then does their documents page open. This is enforced
   in the database, not by hiding a button: a member typing the address gets a locked page, and a
   member calling the admin route is refused.
7. Documents, then the footprint, then the certificate: each stage the same way, you approving before
   the next page opens.

---

## 8. Test script: twelve checks with expected results

Run these in order after the database is connected. Each one either passes or tells you which step
above was missed.

1. **Request form.** Fill `/membership/request` and send. Expected: the thank-you panel, and an email
   to `PRAN_TEAM_EMAIL` within a minute. If it says it could not send, `RESEND_API_KEY` or the
   verified domain is missing.
2. **Intake saves as you type.** As a member, type in one intake answer, click elsewhere. Expected:
   "Saved" beside the question. Reload the page: the answer is still there.
3. **Sign-in.** Enter a member's email at `/membership/sign-in`. Expected: "if that address belongs to
   a member, a link is on its way", and an email arrives. The same message appears for an address that
   is not a member: that is deliberate.
4. **The gate holds on a URL.** While the member is at the footprint step, open
   `/membership/account/certificate` directly. Expected: "This page opens later", with no certificate
   data anywhere on the page.
5. **Submitting an incomplete stage.** With one assumption still open, press send on the footprint.
   Expected: refused, "1 assumption still to confirm".
6. **A stage approval.** As admin, admin → Approvals, approve the waiting stage. Expected: the member's
   next page opens immediately, and their timeline shows that the step opened.
7. **A refused skip.** As admin, try to approve a member two stages forward (for example intake to
   footprint). Expected: refused, "Stages cannot be skipped".
8. **A member reaching for the admin side.** While signed in as a member, open `/admin/members`.
   Expected: no member list. The member sees a sign-in page or the honest refusal, never data.
9. **A member calling the admin API.** `curl -X POST https://<host>/api/admin/approve -d '{}'` with the
   member's cookies. Expected: 401 "Staff sign-in required."
10. **The record unreachable.** Stop the database (or use a wrong key). Expected: "The record could not
    be reached", with the reason, and no empty account that looks real.
11. **Money cannot be edited.** Record a payment, then try to change it. Expected: no edit path; a
    correction is a reversing row.
12. **Nothing claims a result.** Open the certificate page as a member who has finished everything.
    Expected: "Not issued", with the five preconditions listed. No certificate exists before March.

---

## 9. Troubleshooting: the five most likely failures

**1. `relation "member" does not exist`**
The migration was not run, or it was run in a different Supabase project than the one in your
environment variables. Re-run the migration in the project whose URL is in `NEXT_PUBLIC_SUPABASE_URL`,
then repeat the four checks in section 5.4.

**2. The admin side keeps sending you back to sign-in**
There is no `staff` row for your auth user, or `active` is false, or the `user_id` does not match.
Run `select id, email from auth.users;` and `select user_id, email, active from staff;` and compare the
UUIDs. Fix with the insert in section 5.6.

**3. "The record could not be reached: Invalid API key"**
The `anon` or `service_role` key is wrong, or belongs to another project, or the app was not restarted
after the change. Copy both keys again from Settings → API and restart.

**4. The sign-in email never arrives, or the link lands on the wrong page**
Two causes. Either the sending domain is not verified at Resend (check Resend → Domains, and the SPF
and DKIM records at HostEasy), or `https://members.pranglobal.com` is not in Supabase → Authentication
→ URL configuration → Redirect URLs. Both have to be right.

**5. `new row violates row-level security policy` when a member submits a stage**
The member's row has no `user_id`, so the database does not know that this signed-in person is that
member. Run `select member_no, email, user_id from member;`. The member you are testing must have the
UUID of the auth user who signed in. Until the invitation flow is built, set it by hand:

```sql
update member set user_id = '<the auth user uuid>' where member_no = 3;
```

---

## 10. What must not be done yet

- **Do not point pranglobal.com at this.** Use a subdomain, and leave the existing site serving.
- **Do not merge the branch** into main, static, static-v2 or enhancing until the launch gate opens.
- **Do not invite a real member** before the 100 pre-invite gate. The system is built to hold five; the
  gate is a business decision, not a technical one.
- **Do not publish a price**, a member count, a certificate or a retirement claim. None of them exist.
- **Do not put the service role key anywhere a browser can see it**, including a screenshot or a chat.
- **Do not turn on document upload** until the storage bucket policy has been tested with two members,
  to confirm one cannot open the other's file.
