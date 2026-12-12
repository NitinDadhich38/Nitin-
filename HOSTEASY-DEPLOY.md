# HostEasy deployment

This repository is a Next.js server application, not a static PHP site. Keep the existing Node.js app path: it includes the website, membership APIs, admin console, private member area and server-side email integration. A PHP-only upload of the repository will not run these server routes.

HostEasy currently lists managed Node.js plans, while its sales FAQ also says ordinary shared hosting does not support Node.js. The account’s Silver label does not tell us which panel/runtime is enabled. Because you have run Node code on this account before, this repo is packaged for the Node application manager. If that manager is present on your account, use it; otherwise the HostEasy plan/account needs its Node feature enabled before this app can start. Do not copy the repo into `public_html` as a static website.

## Build the upload bundle

1. On a machine with Node.js 20 or newer and npm, install the locked dependencies with `npm ci`.
2. Put the **public Supabase URL and anon key** in `.env.local` or in the build environment. Those are the only credentials read at build time and are intended to be public browser configuration. Do not put the service-role key, Resend key or session secret in any `NEXT_PUBLIC_` variable. The deployment build embeds PRAN's current canonical site URL, `https://pranglobal.com`; update the `build:hosteasy` script if the production domain is different.
3. Run `npm run build:hosteasy`. This runs the production build and creates `.hosteasy-release/pran-hosteasy.zip`. The archive contains the standalone Next server and static assets, not `.env.local`.
4. In HostEasy’s Node app manager, create the app with startup file `server.js` and use the upload directory as its application root. Upload/extract the bundle into that application root, outside public web root if the panel permits. Choose an available supported Node LTS (20 or 22). Restart the app after upload.
5. Enter production variables in the app manager’s environment settings. The server refuses to start if any required value is missing.

Required production values (copy the actual values from your service dashboards; never commit them):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key; server only |
| `RESEND_API_KEY` | Resend API key; server only |
| `PRAN_TEAM_EMAIL` | Inbox for membership and intake notifications |
| `PRAN_FROM_EMAIL` | Verified sender on your email domain |
| `NEXT_PUBLIC_SITE_URL` | Public HTTPS site URL, e.g. `https://pranglobal.com` |
| `MEMBERSHIP_SESSION_SECRET` | Random secret of at least 32 characters |
| `NODE_ENV` | `production` |

Set `NEXT_PUBLIC_SITE_URL=https://pranglobal.com` in the runtime environment. Next.js embeds `NEXT_PUBLIC_*` variables into browser code at build time. The build script sets the canonical domain, while the Supabase URL and anon key come from the build environment and must match the production project used by this bundle.

## Database and mail readiness

Apply all SQL migrations to the intended production Supabase project in order, including:

1. `supabase/migrations/20261211000000_membership_system.sql`
2. `supabase/migrations/20261211000200_membership_static_access.sql`
3. `supabase/migrations/20261212000000_request_status_and_intake.sql`
4. `supabase/migrations/20261212000100_pran_method_calculator.sql`
5. `supabase/migrations/20261212000200_lock_down_staff_reads.sql`

The production Supabase project must have one active PRAN staff record tied to your confirmed Supabase Auth user. Configure Supabase email-link redirect URLs for the deployed HTTPS domain and set the email-link expiry to 20 minutes in Supabase Auth. Disable email-based account creation for this sign-in flow; the endpoint requests OTPs with `shouldCreateUser: false` and only for pre-existing member or active, linked staff records. Verify the sender domain with Resend and publish the sender’s DNS records before accepting public requests. The app suppresses all transactional email in local preview; production does not use the local sample database.

## Local preview and production guard

- Local preview: `PRAN_MEMBERSHIP_BACKEND=local npm run dev`. Synthetic seed data is local only, sign-in is disabled without Supabase, and outbound email is suppressed.
- Production server: HostEasy starts `server.js`, which requires all live service variables and a strong session secret. It refuses the local backend.
- Keep `.env.local`, Supabase service-role credentials, Resend credentials and database credentials out of GitHub and out of the upload bundle.
- Never use the seed members as real members. Production starts with your Supabase database, not `.local-membership/db.json`.

## Account-dependent check

HostEasy’s public pages do not settle whether every Silver account has a Node app manager. If the control panel has no Node application option, this Node bundle cannot run on that account until HostEasy enables Node for it or the hosting plan is changed. The root app cannot be deployed by pasting its source into PHP `public_html`.
