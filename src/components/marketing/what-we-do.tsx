import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/marketing/reveal";
import { photos } from "@/lib/images";

/**
 * What we do — a bento grid, not a card list.
 *
 * Two clear entry points: browse marketplace projects or contact PRAN about
 * transaction records and settlement support.
 */
export function WhatWeDo() {
  return (
    <section className="bg-pran-paper-warm py-24 sm:py-32">
      <div className="mx-auto max-w-content px-6">
        <Reveal>
          <h2 className="max-w-[18ch] font-display text-display-l font-semibold tracking-[-0.03em] text-pran-ink">
            A clearer carbon market.
          </h2>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-pran-muted">
            Browse registry-backed projects and understand the records behind a
            transaction.
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Marketplace — feature cell, full-bleed forest photography */}
            <BentoCell
              className="bg-pran-forest text-white"
              bgPhoto={photos.forestCanopy}
              scrim="dark"
              label="Marketplace"
              line="Verified, registry-backed credits with transparent pricing — filter by registry, technology, geography and delivery."
              cta="Browse projects"
              href="/marketplace"
              ctaClass="text-pran-lime"
            >
              <div className="mt-6 overflow-hidden rounded-[14px] border border-white/15 bg-white/5">
                <div className="relative h-32">
                  <Image
                    src={photos.forestCanopy}
                    alt="Forest canopy"
                    fill
                    sizes="(max-width:1024px) 100vw, 640px"
                    className="object-cover"
                  />
                  <span className="absolute bottom-3 left-3 rounded-[10px] bg-white px-2.5 py-1.5 text-xs font-semibold text-pran-ink shadow-card">
                    Western Ghats · <span className="text-pran-emerald">$18.50</span>
                  </span>
                </div>
              </div>
            </BentoCell>

            {/* Compliance — record rows over aerial-hills photography */}
            <BentoCell
              className="bg-pran-ink text-white"
              bgPhoto={photos.greenHills}
              scrim="dark"
              label="Compliance Infrastructure"
              line="The rails beneath it all — verifiable records, retirement certificates and audit-ready documentation."
              cta="How it works"
              href="/contact"
              ctaClass="text-pran-lime"
            >
              <div className="mt-6 flex flex-col gap-2.5">
                {[
                  { t: "Retirement certificate issued", s: "PDF" },
                  { t: "Registry serial recorded", s: "verifiable" },
                ].map((r) => (
                  <div
                    key={r.t}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-pran-lime/15 text-pran-lime">
                      ✓
                    </span>
                    <span className="text-[13px] text-white">{r.t}</span>
                    <span className="ml-auto text-[11px] text-white/45">{r.s}</span>
                  </div>
                ))}
              </div>
            </BentoCell>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function BentoCell({
  className,
  bgPhoto,
  scrim,
  label,
  line,
  cta,
  href,
  ctaClass,
  children,
}: {
  className: string;
  /** Full-bleed background photo — every cell gets one, never a flat fill. */
  bgPhoto: string;
  /** "dark" for the forest/ink cells (white text); "light" keeps the photo
      as a barely-there texture behind white surfaces (dark text). */
  scrim: "dark" | "light";
  label: string;
  line: string;
  cta: string;
  href: string;
  ctaClass: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`group relative flex min-h-[280px] flex-col overflow-hidden rounded-panel p-8 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-float ${className}`}
    >
      <Image
        src={bgPhoto}
        alt=""
        fill
        sizes="(max-width:1024px) 100vw, 700px"
        className={`object-cover transition-transform duration-700 group-hover:scale-105 ${
          scrim === "light" ? "opacity-[0.14]" : "opacity-40"
        }`}
      />
      <div
        aria-hidden
        className={`absolute inset-0 ${
          scrim === "dark"
            ? "bg-gradient-to-b from-black/10 via-black/40 to-black/70"
            : "bg-gradient-to-b from-white/80 via-white/92 to-white/97"
        }`}
      />

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="font-display text-2xl font-semibold tracking-[-0.02em]">
          {label}
        </div>
        <p className="mt-2.5 max-w-[38ch] text-[15px] leading-relaxed opacity-80">
          {line}
        </p>
        {children}
        <Link
          href={href}
          className={`mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium ${ctaClass}`}
        >
          {cta}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
