# Membership app: what is on this branch

Branch `pran-membership-app`, cut from `pran-membership-d2c`. Nothing here is deployed,
nothing is merged, and no key exists yet.

## Run it

```
npm install
npm run dev
```

No `.env.local` needed. With no Supabase keys the app runs against a local JSON file at
`.local-membership/db.json` (gitignored, seeded on first run) and says so on every screen.
Sign in at `/membership/sign-in`: pick "Member 003" or "PRAN admin".

## The gate

A member moves through four stages: intake, documents, footprint, certificate.
A stage opens only when **both** are true: the member submitted it, and a person at PRAN
approved it. There is no other path.

- `src/lib/membership/stages.ts` is the only statement of the rule.
- Every member page calls `guardStage()` before it renders a row; a page above the member's
  stage renders the "this page opens later" screen and nothing else, including when the
  address is typed in.
- Every write route re-checks on the server (`/api/membership/*`, `/api/admin/*`). A member
  cannot call the admin approve route: it refuses without a staff session.
- `supabase/migrations/20261211000000_membership_system.sql` enforces the same rule in the
  database: `enforce_stage_gate()` refuses a stage change with no approval row behind it,
  refuses a skipped stage, and refuses a move the member never submitted. RLS keeps every
  member-owned table scoped to `member_id`.

## What is real, what is preview, what needs keys

| Piece | State |
| --- | --- |
| Member pages (13) | Built, rendering, gated |
| Admin pages (17) | Built, rendering; approvals write to the record |
| Stage gate | Enforced in app and in SQL |
| Local backend | Working (JSON file) |
| Supabase adapter | **Not written.** Keys present without it means an honest refusal, not fake data |
| Email sign-in (magic link) | Not connected: needs the project |
| Document upload | Disabled with the reason on screen: needs the private storage bucket |
| Pool, quotes, retirement, certificates | Screens and rules built; they show the true empty state because nothing is bought before March |
| Payments | Recorded by hand; amounts in the preview are illustrative and not a published fee |

## Preview data

Member 003 is a composite, as the design document's specimen member was: 214.7 tonnes,
a February wedding at 75 tonnes, two homes. Every screen that shows it says it is
illustrative.
