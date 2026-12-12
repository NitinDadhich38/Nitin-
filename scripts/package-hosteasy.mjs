import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
loadEnvConfig(root);
for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]) {
  if (!process.env[key]) throw new Error(`${key} must be set before building. Configure it in .env.local or the build environment.`);
}
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
if (!siteUrl.startsWith("https://") || /localhost|127\.0\.0\.1/i.test(siteUrl)) {
  throw new Error("A production HTTPS NEXT_PUBLIC_SITE_URL must be set before packaging.");
}
const distDir = process.env.PRAN_BUILD_DIST_DIR || ".next";
const standalone = path.join(root, distDir, "standalone");
if (!fs.existsSync(path.join(standalone, "server.js"))) {
  throw new Error("Standalone output is missing. Run npm run build first.");
}
// The tracer can include the optional local JSON preview database. Never ship
// test/demo member records or their local mailbox state in the production ZIP.
fs.rmSync(path.join(standalone, ".local-membership"), { recursive: true, force: true });
const staticSource = path.join(root, distDir, "static");
if (fs.existsSync(staticSource)) {
  fs.cpSync(staticSource, path.join(standalone, ".next", "static"), { recursive: true });
}
const publicSource = path.join(root, "public");
if (fs.existsSync(publicSource)) {
  fs.cpSync(publicSource, path.join(standalone, "public"), { recursive: true });
}
const release = path.join(root, ".hosteasy-release");
fs.rmSync(release, { recursive: true, force: true });
fs.mkdirSync(path.join(release, distDir), { recursive: true });
fs.cpSync(standalone, path.join(release, distDir, "standalone"), { recursive: true });
fs.copyFileSync(path.join(root, "server.js"), path.join(release, "server.js"));
fs.writeFileSync(path.join(release, "DEPLOY.txt"), [
  "PRAN HostEasy Node deployment bundle",
  "Application startup file: server.js",
  "Set production variables from .env.example in HostEasy's application environment.",
  "Do not upload .env.local or commit real keys.",
  "The app refuses startup if required production configuration is missing.",
  "Restart the application after changing environment variables.",
].join("\n"));
const archive = path.join(root, ".hosteasy-release", "pran-hosteasy.zip");
try {
  execFileSync("zip", ["-qr", archive, "."], { cwd: release });
  console.log(`HostEasy upload bundle created at ${archive}`);
} catch (error) {
  console.error("Could not create ZIP with the system zip utility. Upload the contents of .hosteasy-release instead.");
  if (error?.status) process.exitCode = error.status;
}
