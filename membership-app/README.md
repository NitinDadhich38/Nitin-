# PRAN membership: the static app

This is a separate, small app for the member and admin area. It builds to plain files with no Node
process behind it, so it can live on HostEasy shared hosting. It does not touch the marketplace, the
existing pages, Razorpay or KYC.

## What it needs

- A Supabase project with both migrations applied, in this order:
  1. `supabase/migrations/20261211000000_membership_system.sql`
  2. `supabase/migrations/20261211000200_membership_static_access.sql`
- The project URL and the **anon** key. Never the `service_role` key: this app is downloaded by browsers.

## Build

```
cd membership-app
npm install
npm run build
```

The output is the `out/` folder. That folder is what you upload.

## Upload

1. In DirectAdmin, open the domain or subdomain you want the member area on.
2. Upload everything inside `out/` into that site's `public_html` (or a subfolder, e.g.
   `public_html/members`).
3. Edit `membership-config.js` in the uploaded folder and paste the two Supabase values:

```js
window.PRAN_CONFIG = {
  supabaseUrl: "https://<project>.supabase.co",
  supabaseAnonKey: "<the anon public key>",
};
```

That file is the only thing to edit on the server. Changing it needs no rebuild.

4. In Supabase → Authentication → URL configuration, set the site URL to the address you uploaded to,
   and add `https://<that address>/account/` to the redirect URLs. The sign-in email will not work
   until both are there.

## Routes

| Path | What it is |
| --- | --- |
| `/` | Sends you to the right place: sign-in, the member year, or admin |
| `/sign-in/` | Email link sign-in. No password |
| `/account/` | The member's year |
| `/account/intake/` | The intake, saved per field |
| `/account/documents/` | Documents, with the chase state |
| `/account/ledger/` | The footprint: summary, every input, assumptions |
| `/admin/approvals/` | The gate, from the staff side |
| `/admin/members/` | The member list and payments |
| `/admin/ledgers/` | Worksheet and review, read-only in this port |
| `/policy-test/` | The proof: attempts the things a member must not be able to do |

## What is enforced where

Nothing in this app protects a member. The database does:

- a member reads only their own rows, and only published versions of them;
- a member cannot change their own number, stage, plan or contact (trigger);
- only a staff row can insert a stage approval (policy and trigger);
- a stage cannot be skipped, and a member cannot submit a stage that is not open (trigger);
- payments are staff-only and append-only.

The app's own gate check only decides whether to show "this page opens later" instead of an empty page.

## Proving the rules, yourself

Sign in as a member, open `/policy-test/`, press the button. It attempts seven things a member must not
be able to do and prints PASS or FAIL with the exact error the database returned. Run it as a member,
not as staff: a staff row is allowed to do most of it, and every check would read as a failure while
the database is behaving correctly. If any check fails, do not invite a member.

## What is not here yet

- Document upload: the button is absent, and the reason is on the page. It needs the storage bucket
  tested with two members first.
- Publishing a footprint, and the pool, quotes, retirement and certificate screens. The worksheet and
  review are ported read-only; the rest is the next block of work.
- The two public forms: they post to a PHP file that sends through Resend, described in `SETUP.md`.
