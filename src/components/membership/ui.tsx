import { cn } from "@/lib/utils";

/** Small shared pieces for the member and admin sides. Server-safe. */

export function Panel({
  children,
  className,
  as: As = "section",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return (
    <As
      className={cn(
        "rounded-card border border-pran-forest/12 bg-white p-6 shadow-[0_1px_2px_rgba(10,42,32,0.04),0_10px_24px_-16px_rgba(10,42,32,0.18)]",
        className,
      )}
    >
      {children}
    </As>
  );
}

export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-[11px] font-medium uppercase tracking-[0.18em] text-pran-forest/55", className)}>
      {children}
    </p>
  );
}

export function Stat({
  label,
  value,
  unit,
  hint,
  className,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-pran-forest/55">{label}</p>
      <p className="mt-1.5 font-display text-3xl font-medium tabular-nums tracking-tight text-pran-forest">
        {value}
        {unit && <span className="ml-1.5 text-base font-normal text-pran-forest/60">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-[13px] leading-snug text-pran-forest/60">{hint}</p>}
    </div>
  );
}

const CLASS_STYLE: Record<string, string> = {
  A: "bg-pran-forest text-white",
  B: "bg-pran-forest/10 text-pran-forest",
  C: "bg-[#c97a4a]/15 text-[#8a4d24]",
  D: "bg-amber-100 text-amber-900",
};

const CLASS_TITLE: Record<string, string> = {
  A: "Class A: metered or invoiced, from a document",
  B: "Class B: a bill or statement, checked",
  C: "Class C: estimated from an interview or a worksheet",
  D: "Class D: survey default, replaced by a document when one exists",
};

export function ClassChip({ value }: { value: string }) {
  return (
    <span
      title={CLASS_TITLE[value] ?? value}
      className={cn(
        "inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-semibold",
        CLASS_STYLE[value] ?? "bg-pran-forest/10 text-pran-forest",
      )}
    >
      {value}
    </span>
  );
}

const PILL_STYLE: Record<string, string> = {
  neutral: "bg-pran-forest/8 text-pran-forest/80",
  good: "bg-emerald-600/12 text-emerald-800",
  wait: "bg-amber-100 text-amber-900",
  stop: "bg-rose-100 text-rose-800",
  open: "bg-pran-forest text-white",
};

export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof PILL_STYLE;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium",
        PILL_STYLE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-card border border-dashed border-pran-forest/25 bg-pran-cream/60 px-6 py-10 text-center">
      <p className="font-display text-lg font-medium text-pran-forest">{title}</p>
      <p className="mx-auto mt-2 max-w-[52ch] text-[14px] leading-relaxed text-pran-forest/70">{body}</p>
    </div>
  );
}

export function RuleList({ items }: { items: Array<[string, string]> }) {
  return (
    <dl className="space-y-4">
      {items.map(([term, detail]) => (
        <div key={term}>
          <dt className="text-[13px] font-medium text-pran-forest">{term}</dt>
          <dd className="mt-1 text-[13px] leading-relaxed text-pran-forest/65">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A single horizontal bar for a by-source breakdown. Widths are proportions of the total. */
export function Bar({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total > 0 ? Math.max(2, Math.round((value / total) * 100)) : 0;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5">
      <div className="flex min-w-0 items-baseline justify-between gap-3">
        <span className="truncate text-[13.5px] text-pran-forest/80">{label}</span>
        <span className="shrink-0 text-[13.5px] tabular-nums text-pran-forest">{value.toFixed(1)} t</span>
      </div>
      <div className="col-span-2 h-2 w-full overflow-hidden rounded-full bg-pran-forest/8">
        <div className="h-full rounded-full bg-pran-forest/75" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "border-b border-pran-forest/12 pb-2 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-pran-forest/55",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={cn("border-b border-pran-forest/8 py-3 align-top text-[13.5px] text-pran-forest/85", className)}>
      {children}
    </td>
  );
}
