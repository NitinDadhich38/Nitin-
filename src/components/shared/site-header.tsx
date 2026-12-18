"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/shared/logo";
import { mainNav } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl transition-all duration-300",
        scrolled
          ? "border-pran-hairline bg-pran-paper/95 shadow-[0_4px_24px_rgba(10,42,32,0.07)]"
          : "border-pran-hairline/70 bg-pran-paper/85",
      )}
    >
      <nav
        className="mx-auto flex h-16 max-w-content items-center justify-between px-6"
        aria-label="Primary"
      >
        <Link
          href="/"
          className="shrink-0 text-pran-text transition-opacity hover:opacity-80"
          aria-label="PRAN home"
        >
          <Logo className="h-11" />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {mainNav.map((item) => {
            const href = item.href!;
            const active = isActive(href);
            return (
              <li key={item.label}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-2 text-[13.5px] font-medium transition-all duration-200",
                    active
                      ? "bg-pran-forest text-white shadow-sm"
                      : "text-pran-ink/75 hover:bg-pran-forest/[0.06] hover:text-pran-forest",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          className="rounded-full p-2 text-pran-forest transition-colors hover:bg-pran-forest/8 lg:hidden"
          aria-label="Open menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-6 w-6" />
        </button>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-pran-ink/45"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-pran-surface px-6 py-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-pran-hairline pb-5">
              <Link href="/" onClick={() => setMobileOpen(false)} aria-label="PRAN home">
                <Logo className="h-10" />
              </Link>
              <button
                type="button"
                className="rounded-full p-2 text-pran-forest hover:bg-pran-forest/8"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <ul className="mt-6 space-y-2">
              {mainNav.map((item) => {
                const href = item.href!;
                const active = isActive(href);
                return (
                  <li key={item.label}>
                    <Link
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block rounded-xl px-4 py-3 text-base font-medium transition-colors",
                        active
                          ? "bg-pran-forest text-white"
                          : "text-pran-ink hover:bg-pran-forest/[0.06]",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </header>
  );
}
