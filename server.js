"use strict";

// HostEasy Node app manager entry. The Next standalone server respects the
// port assigned by the hosting platform; do not bind to a hard-coded port.
process.env.NODE_ENV = process.env.NODE_ENV || "production";
const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "RESEND_API_KEY",
  "PRAN_TEAM_EMAIL",
  "PRAN_FROM_EMAIL",
  "NEXT_PUBLIC_SITE_URL",
  "MEMBERSHIP_SESSION_SECRET",
];
const missing = required.filter((name) => !process.env[name] || !process.env[name].trim());
if (missing.length) {
  console.error(`[PRAN] Refusing production startup. Missing environment variables: ${missing.join(", ")}`);
  process.exit(1);
}
if (process.env.MEMBERSHIP_SESSION_SECRET.length < 32) {
  console.error("[PRAN] Refusing production startup. MEMBERSHIP_SESSION_SECRET must be at least 32 characters.");
  process.exit(1);
}
if (process.env.PRAN_MEMBERSHIP_BACKEND === "local") {
  console.error("[PRAN] Refusing production startup with the local membership backend.");
  process.exit(1);
}
const fs = require("node:fs");
const candidates = [".next-hosteasy/standalone/server.js", ".next/standalone/server.js"];
const entry = candidates.find((candidate) => fs.existsSync(candidate));
if (!entry) {
  console.error("[PRAN] Standalone server build is missing. Run npm run build:hosteasy before deployment.");
  process.exit(1);
}
require(`./${entry}`);
