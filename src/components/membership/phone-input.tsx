"use client";

import { useState } from "react";

import { COUNTRY_PHONE_RULES, getCountryRuleByIso } from "@/lib/membership/phone";

type Props = {
  name?: string;
  required?: boolean;
  variant?: "light" | "dark";
  defaultCountryIso?: string;
};

export function PhoneInput({
  name = "phone",
  required = false,
  variant = "light",
  defaultCountryIso = "IN",
}: Props) {
  const [countryIso, setCountryIso] = useState(defaultCountryIso);
  const [digits, setDigits] = useState("");

  const rule = getCountryRuleByIso(countryIso) ?? COUNTRY_PHONE_RULES[0];
  const combined = digits ? `${rule.code}${digits}` : "";

  const baseClass =
    variant === "light"
      ? "rounded-btn border border-pran-forest/25 bg-white px-3 py-3 text-[15px] text-pran-forest placeholder:text-pran-forest/40 focus:border-pran-forest focus:outline-none focus:ring-1 focus:ring-pran-forest"
      : "rounded-btn border border-white/30 bg-white/10 px-3 py-3 text-[15px] text-white placeholder:text-white/50 focus:border-white focus:outline-none focus:ring-1 focus:ring-white";

  const optionClass = variant === "dark" ? "bg-pran-forest text-white" : "";

  return (
    <div className="flex min-w-0 flex-col gap-2 min-[410px]:flex-row sm:flex-col md:flex-row">
      <select
        aria-label="Country code"
        value={rule.iso}
        onChange={(e) => {
          const nextIso = e.target.value;
          const nextRule = getCountryRuleByIso(nextIso) ?? COUNTRY_PHONE_RULES[0];
          setCountryIso(nextIso);
          setDigits((prev) => prev.slice(0, nextRule.maxDigits));
        }}
        className={`${baseClass} w-full min-w-0 shrink-0 min-[410px]:w-[44%] sm:w-full md:w-[44%] md:max-w-[160px]`}
      >
        {COUNTRY_PHONE_RULES.map((c) => (
          <option key={c.iso} value={c.iso} className={optionClass}>
            {c.flag} {c.name} ({c.code})
          </option>
        ))}
      </select>

      <input
        aria-label="Mobile number"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        value={digits}
        onChange={(e) => {
          const value = e.target.value.trim();
          const national = value.startsWith(rule.code) ? value.slice(rule.code.length) : value;
          const clean = national.replace(/\D/g, "").slice(0, rule.maxDigits);
          setDigits(clean);
        }}
        minLength={required || digits.length > 0 ? rule.minDigits : undefined}
        pattern={required || digits.length > 0 ? rule.pattern.source : undefined}
        title={`Enter a valid ${rule.name} mobile number`}
        placeholder={rule.example}
        className={`${baseClass} min-w-0 w-full min-[410px]:flex-1 sm:flex-none md:flex-1`}
      />

      <input type="hidden" name={name} value={combined} />
    </div>
  );
}
