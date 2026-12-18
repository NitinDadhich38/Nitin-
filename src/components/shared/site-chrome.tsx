"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";

/** Private and staff areas use their own navigation. */
const CHROME_FREE = ["/admin", "/style-guide", "/membership/account", "/membership/sign-in"];
/** Focus pages are full-bleed and intentionally omit the public header. */
const HEADER_FREE = ["/marketplace", "/membership"];

/**
 * Wraps public pages with the global header + footer, and skips them for
 * chrome-free areas (admin, internal style guide). Content is offset by the
 * fixed header height; full-bleed heroes can undo this with a negative margin.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hide = CHROME_FREE.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  const hideHeader = HEADER_FREE.includes(pathname);

  if (hide) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col">
      {!hideHeader && <SiteHeader />}
      <div className={hideHeader ? "flex-1" : "flex-1 pt-16"}>{children}</div>
      <SiteFooter />
    </div>
  );
}
