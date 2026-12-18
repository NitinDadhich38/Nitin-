import { siteOrigin } from "@/lib/site-url";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { SiteChrome } from "@/components/shared/site-chrome";
import "./globals.css";

// Keep production builds self-contained: the checked-in Geist variable fonts
// avoid a network fetch from Google Fonts during deployment.
const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-display",
  weight: "100 900",
  display: "swap",
});

const geistBody = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-sans",
  weight: "100 900",
  display: "swap",
});

// Monospace kept for the occasional code/label micro-type.
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-mono",
  weight: "100 900",
});

const siteUrl = siteOrigin;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PRAN Global | Carbon Credits in India & Personal Footprints",
    template: "%s | PRAN",
  },
  description:
    "Explore carbon credit projects in India and beyond. PRAN helps households estimate personal emissions, plan reductions and track carbon credit retirement.",
  keywords: [
    "carbon credits",
    "carbon market infrastructure",
    "verified carbon units",
    "BRSR reporting",
    "CBAM compliance",
    "Verra",
    "Gold Standard",
    "carbon offsets",
    "I-REC",
    "climate finance",
  ],
  authors: [{ name: "PRAN Global", url: siteUrl }],
  creator: "PRAN",
  publisher: "PRAN",

  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "PRAN",
    title: "PRAN Global | Carbon Credits in India & Personal Footprints",
    description:
      "A marketplace for registry-backed carbon projects with clear transaction records.",
    images: [
      {
        url: "/img/marketplace-hero.webp",
        width: 1200,
        height: 630,
        alt: "PRAN carbon marketplace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PRAN Global | Carbon Credits in India & Personal Footprints",
    description:
      "Registry-backed carbon projects and transparent market records.",
    images: ["/img/marketplace-hero.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/pran.png",
    apple: "/pran.png",
  },
};

const jsonLdOrg = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "PRAN",
  url: siteUrl,
  logo: `${siteUrl}/pran.png`,
  description:
    "PRAN provides a marketplace for registry-backed carbon projects and transparent transaction records.",
  contactPoint: {
    "@type": "ContactPoint",
    email: "contact@pranglobal.com",
    telephone: "+91-72968-15012",
    contactType: "Customer Support",
    areaServed: "Global",
    availableLanguage: ["English", "Hindi"],
  },
  sameAs: [
    "https://www.linkedin.com/company/pranglobal",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdOrg) }}
        />
      </head>
      <body
        className={`${geistBody.variable} ${geistSans.variable} ${geistMono.variable} font-sans antialiased text-pran-text bg-pran-paper min-h-screen selection:bg-emerald-500/20 selection:text-emerald-950`}
      >
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
