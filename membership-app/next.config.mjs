import fs from "node:fs";

/** The demo build is separate on purpose: it can never be uploaded by mistake. */
const demo = fs.existsSync(new URL("./.demo-build-flag", import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  distDir: demo ? ".next-demo" : ".next",
  env: { NEXT_PUBLIC_PRAN_DEMO: demo ? "1" : "0" },
};
export default nextConfig;
