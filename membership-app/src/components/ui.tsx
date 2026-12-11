"use client";

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-forest/15 bg-white p-5 shadow-[0_1px_2px_rgba(10,42,32,.05)] ${className}`}>
      {children}
    </section>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-forest/55">{children}</p>;
}

export function Stat({ label, value, unit, hint }: { label: string; value: string; unit?: string; hint?: string }) {
  return (
    <div>
      <p className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-forest/55">{label}</p>
      <p className="mt-1 text-2xl font-medium tabular-nums tracking-tight text-forest">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-forest/60">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-[12px] leading-snug text-forest/60">{hint}</p>}
    </div>
  );
}

const TONES: Record<string, string> = {
  neutral: "bg-forest/10 text-forest/80",
  good: "bg-emerald-600/10 text-emerald-800",
  wait: "bg-amber-100 text-amber-900",
  stop: "bg-rose-100 text-rose-800",
  open: "bg-forest text-white",
};

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11.5px] font-medium ${TONES[tone]}`}>{children}</span>;
}

export function Button({
  children,
  onClick,
  disabled,
  variant = "primary",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "quiet";
  type?: "button" | "submit";
}) {
  const style =
    variant === "primary"
      ? "bg-forest text-white hover:bg-forest-deep"
      : "border border-forest/25 bg-white text-forest hover:bg-sand";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`h-10 rounded-lg px-4 text-[13.5px] font-medium disabled:opacity-50 ${style}`}
    >
      {children}
    </button>
  );
}

export function Notice({ tone = "wait", title, body }: { tone?: "wait" | "stop"; title: string; body: string }) {
  const style = tone === "stop" ? "border-rose-300 bg-rose-50 text-rose-900" : "border-amber-300 bg-amber-50 text-amber-900";
  return (
    <div className={`rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${style}`}>
      <p className="font-medium">{title}</p>
      <p className="mt-1">{body}</p>
    </div>
  );
}

export function ConfigNotice() {
  return (
    <div className="mx-auto max-w-[62ch] px-5 py-16">
      <Notice
        tone="stop"
        title="Not configured yet"
        body="This app has no database address. Open /membership-config.js on the server (or in the folder before upload) and paste the Supabase project URL and the anon public key. Nothing is shown until then, because an empty page would look like an account with nothing in it."
      />
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-[62ch] px-5 py-16">
      <Notice
        tone="stop"
        title="The record could not be reached"
        body={`${message}. Nothing has been changed. This is shown instead of an empty account, because an account that looks empty and an account that cannot be read are different things.`}
      />
    </div>
  );
}
