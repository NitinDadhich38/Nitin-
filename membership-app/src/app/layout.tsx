import type { Metadata } from "next";
import Script from "next/script";

import "./globals.css";

export const metadata: Metadata = {
  title: "PRAN Membership",
  robots: { index: false, follow: false },
};

/**
 * The config file is a plain script so it can be edited on the server after the
 * build, without rebuilding anything: /membership-config.js holds the Supabase
 * URL and the anon key, and nothing else.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <Script src="/membership-config.js" strategy="beforeInteractive" />
      </head>
      <body className="min-h-screen bg-paper text-forest antialiased">{children}</body>
    </html>
  );
}
