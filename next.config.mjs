/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: { useTypeScriptCli: false, cpus: 2, workerThreads: true, webpackBuildWorker: false },
  // Build a self-contained runtime bundle for HostEasy's Node application entry.
  output: "standalone",
  // HostEasy packaging uses an isolated output directory so it does not disturb
  // a local `next dev` session that is serving the default .next directory.
  distDir: process.env.PRAN_BUILD_DIST_DIR || ".next",
  async headers() {
    return [
      ...["/people/:path*", "/admin/:path*", "/membership/account/:path*", "/membership/request/status", "/api/:path*", "/dashboard/:path*", "/style-guide/:path*"].map(source => ({
        source, headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      })),
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "no-referrer",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' blob: data: https: https://*.supabase.co",
              "font-src 'self' data:",
              "connect-src 'self' https: wss: https://*.supabase.co",
              "frame-ancestors 'none'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "www.carbonregistry.com" },
      { protocol: "https", hostname: "documentation.carbonregistry.com" },
      { protocol: "https", hostname: "d382rz2cea0pah.cloudfront.net" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
      { protocol: "https", hostname: "cdn.sanity.io" },
      { protocol: "https", hostname: "cdn.britannica.com" },
      { protocol: "https", hostname: "gaia.fra1.digitaloceanspaces.com" },
      { protocol: "https", hostname: "fra1.digitaloceanspaces.com" },
      {
        protocol: "https",
        hostname: "*.digitaloceanspaces.com",
      },
      {
        protocol: "https",
        hostname: "images-citizenmatters.sgp1.digitaloceanspaces.com",
      },
      { protocol: "https", hostname: "5.imimg.com" },
      { protocol: "https", hostname: "etimg.etb2bimg.com" },
      { protocol: "https", hostname: "media.assettype.com" },
      { protocol: "https", hostname: "server.arcgisonline.com" },
    ],
  },
};

export default nextConfig;
