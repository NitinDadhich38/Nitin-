import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  manifest: "/pran-admin.webmanifest",
  appleWebApp: { capable: true, title: "PRAN Admin" },
  icons: { apple: "/admin-192.png", icon: "/admin-192.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#103f35" };

export default function AdminLayout({children}: {children: React.ReactNode}) {
  return <div className="admin-app">{children}</div>;
}
