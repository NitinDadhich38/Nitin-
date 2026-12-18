export interface CountryPhoneRule {
  code: string;
  iso: string;
  flag: string;
  name: string;
  minDigits: number;
  maxDigits: number;
  pattern: RegExp;
  example: string;
}

export const COUNTRY_PHONE_RULES: CountryPhoneRule[] = [
  { code: "+91", iso: "IN", flag: "🇮🇳", name: "India", minDigits: 10, maxDigits: 10, pattern: /^[6-9]\d{9}$/, example: "9876543210" },
  { code: "+971", iso: "AE", flag: "🇦🇪", name: "UAE", minDigits: 9, maxDigits: 9, pattern: /^5\d{8}$/, example: "501234567" },
  { code: "+44", iso: "GB", flag: "🇬🇧", name: "United Kingdom", minDigits: 10, maxDigits: 10, pattern: /^7\d{9}$/, example: "7700900123" },
  { code: "+1", iso: "US", flag: "🇺🇸", name: "United States", minDigits: 10, maxDigits: 10, pattern: /^[2-9]\d{9}$/, example: "4155550132" },
  { code: "+65", iso: "SG", flag: "🇸🇬", name: "Singapore", minDigits: 8, maxDigits: 8, pattern: /^[689]\d{7}$/, example: "91234567" },
  { code: "+41", iso: "CH", flag: "🇨🇭", name: "Switzerland", minDigits: 9, maxDigits: 9, pattern: /^7\d{8}$/, example: "791234567" },
  { code: "+1", iso: "CA", flag: "🇨🇦", name: "Canada", minDigits: 10, maxDigits: 10, pattern: /^[2-9]\d{9}$/, example: "4165550199" },
  { code: "+61", iso: "AU", flag: "🇦🇺", name: "Australia", minDigits: 9, maxDigits: 9, pattern: /^4\d{8}$/, example: "412345678" },
  { code: "+49", iso: "DE", flag: "🇩🇪", name: "Germany", minDigits: 10, maxDigits: 11, pattern: /^1[5-7]\d{8,9}$/, example: "15123456789" },
  { code: "+33", iso: "FR", flag: "🇫🇷", name: "France", minDigits: 9, maxDigits: 9, pattern: /^[67]\d{8}$/, example: "612345678" },
  { code: "+966", iso: "SA", flag: "🇸🇦", name: "Saudi Arabia", minDigits: 9, maxDigits: 9, pattern: /^5\d{8}$/, example: "501234567" },
  { code: "+974", iso: "QA", flag: "🇶🇦", name: "Qatar", minDigits: 8, maxDigits: 8, pattern: /^[3567]\d{7}$/, example: "55123456" },
  { code: "+852", iso: "HK", flag: "🇭🇰", name: "Hong Kong", minDigits: 8, maxDigits: 8, pattern: /^[569]\d{7}$/, example: "91234567" },
  { code: "+81", iso: "JP", flag: "🇯🇵", name: "Japan", minDigits: 10, maxDigits: 10, pattern: /^[789]0\d{8}$/, example: "9012345678" },
  { code: "+93", iso: "AF", flag: "🇦🇫", name: "Afghanistan", minDigits: 9, maxDigits: 9, pattern: /^7\d{8}$/, example: "701234567" },
  { code: "+355", iso: "AL", flag: "🇦🇱", name: "Albania", minDigits: 9, maxDigits: 9, pattern: /^6\d{8}$/, example: "671234567" },
  { code: "+213", iso: "DZ", flag: "🇩🇿", name: "Algeria", minDigits: 9, maxDigits: 9, pattern: /^[567]\d{8}$/, example: "551234567" },
  { code: "+54", iso: "AR", flag: "🇦🇷", name: "Argentina", minDigits: 10, maxDigits: 11, pattern: /^9?\d{10}$/, example: "91123456789" },
  { code: "+374", iso: "AM", flag: "🇦🇲", name: "Armenia", minDigits: 8, maxDigits: 8, pattern: /^[34579]\d{7}$/, example: "91123456" },
  { code: "+43", iso: "AT", flag: "🇦🇹", name: "Austria", minDigits: 10, maxDigits: 11, pattern: /^6\d{9,10}$/, example: "6641234567" },
  { code: "+994", iso: "AZ", flag: "🇦🇿", name: "Azerbaijan", minDigits: 9, maxDigits: 9, pattern: /^[457]\d{8}$/, example: "501234567" },
  { code: "+973", iso: "BH", flag: "🇧🇭", name: "Bahrain", minDigits: 8, maxDigits: 8, pattern: /^[36]\d{7}$/, example: "36123456" },
  { code: "+880", iso: "BD", flag: "🇧🇩", name: "Bangladesh", minDigits: 10, maxDigits: 10, pattern: /^1[3-9]\d{8}$/, example: "1712345678" },
  { code: "+375", iso: "BY", flag: "🇧🇾", name: "Belarus", minDigits: 9, maxDigits: 9, pattern: /^(25|29|33|44)\d{7}$/, example: "291234567" },
  { code: "+32", iso: "BE", flag: "🇧🇪", name: "Belgium", minDigits: 9, maxDigits: 9, pattern: /^4\d{8}$/, example: "470123456" },
  { code: "+975", iso: "BT", flag: "🇧🇹", name: "Bhutan", minDigits: 8, maxDigits: 8, pattern: /^[17]7\d{6}$/, example: "17123456" },
  { code: "+55", iso: "BR", flag: "🇧🇷", name: "Brazil", minDigits: 10, maxDigits: 11, pattern: /^\d{2}9?\d{8}$/, example: "11912345678" },
  { code: "+673", iso: "BN", flag: "🇧🇳", name: "Brunei", minDigits: 7, maxDigits: 7, pattern: /^[78]\d{6}$/, example: "7123456" },
  { code: "+359", iso: "BG", flag: "🇧🇬", name: "Bulgaria", minDigits: 9, maxDigits: 9, pattern: /^[89]\d{8}$/, example: "881234567" },
  { code: "+855", iso: "KH", flag: "🇰🇭", name: "Cambodia", minDigits: 8, maxDigits: 9, pattern: /^[16789]\d{7,8}$/, example: "12345678" },
  { code: "+56", iso: "CL", flag: "🇨🇱", name: "Chile", minDigits: 9, maxDigits: 9, pattern: /^9\d{8}$/, example: "912345678" },
  { code: "+86", iso: "CN", flag: "🇨🇳", name: "China", minDigits: 11, maxDigits: 11, pattern: /^1[3-9]\d{9}$/, example: "13812345678" },
  { code: "+57", iso: "CO", flag: "🇨🇴", name: "Colombia", minDigits: 10, maxDigits: 10, pattern: /^3\d{9}$/, example: "3001234567" },
  { code: "+506", iso: "CR", flag: "🇨🇷", name: "Costa Rica", minDigits: 8, maxDigits: 8, pattern: /^[5-8]\d{7}$/, example: "81234567" },
  { code: "+385", iso: "HR", flag: "🇭🇷", name: "Croatia", minDigits: 8, maxDigits: 9, pattern: /^9\d{7,8}$/, example: "912345678" },
  { code: "+357", iso: "CY", flag: "🇨🇾", name: "Cyprus", minDigits: 8, maxDigits: 8, pattern: /^9\d{7}$/, example: "96123456" },
  { code: "+420", iso: "CZ", flag: "🇨🇿", name: "Czechia", minDigits: 9, maxDigits: 9, pattern: /^[67]\d{8}$/, example: "601123456" },
  { code: "+45", iso: "DK", flag: "🇩🇰", name: "Denmark", minDigits: 8, maxDigits: 8, pattern: /^\d{8}$/, example: "20123456" },
  { code: "+20", iso: "EG", flag: "🇪🇬", name: "Egypt", minDigits: 10, maxDigits: 10, pattern: /^1[0125]\d{8}$/, example: "1001234567" },
  { code: "+372", iso: "EE", flag: "🇪🇪", name: "Estonia", minDigits: 7, maxDigits: 8, pattern: /^5\d{6,7}$/, example: "51234567" },
  { code: "+251", iso: "ET", flag: "🇪🇹", name: "Ethiopia", minDigits: 9, maxDigits: 9, pattern: /^9\d{8}$/, example: "911234567" },
  { code: "+358", iso: "FI", flag: "🇫🇮", name: "Finland", minDigits: 9, maxDigits: 10, pattern: /^[45]\d{8,9}$/, example: "412345678" },
  { code: "+995", iso: "GE", flag: "🇬🇪", name: "Georgia", minDigits: 9, maxDigits: 9, pattern: /^5\d{8}$/, example: "555123456" },
  { code: "+233", iso: "GH", flag: "🇬🇭", name: "Ghana", minDigits: 9, maxDigits: 9, pattern: /^[25]\d{8}$/, example: "241234567" },
  { code: "+30", iso: "GR", flag: "🇬🇷", name: "Greece", minDigits: 10, maxDigits: 10, pattern: /^69\d{8}$/, example: "6912345678" },
  { code: "+36", iso: "HU", flag: "🇭🇺", name: "Hungary", minDigits: 9, maxDigits: 9, pattern: /^[2357]0\d{7}$/, example: "201234567" },
  { code: "+354", iso: "IS", flag: "🇮🇸", name: "Iceland", minDigits: 7, maxDigits: 7, pattern: /^[678]\d{6}$/, example: "6123456" },
  { code: "+62", iso: "ID", flag: "🇮🇩", name: "Indonesia", minDigits: 9, maxDigits: 12, pattern: /^8\d{8,11}$/, example: "81234567890" },
  { code: "+353", iso: "IE", flag: "🇮🇪", name: "Ireland", minDigits: 9, maxDigits: 9, pattern: /^8\d{8}$/, example: "851234567" },
  { code: "+972", iso: "IL", flag: "🇮🇱", name: "Israel", minDigits: 9, maxDigits: 9, pattern: /^5\d{8}$/, example: "501234567" },
  { code: "+39", iso: "IT", flag: "🇮🇹", name: "Italy", minDigits: 9, maxDigits: 10, pattern: /^3\d{8,9}$/, example: "3123456789" },
  { code: "+962", iso: "JO", flag: "🇯🇴", name: "Jordan", minDigits: 9, maxDigits: 9, pattern: /^7[789]\d{7}$/, example: "791234567" },
  { code: "+7", iso: "KZ", flag: "🇰🇿", name: "Kazakhstan", minDigits: 10, maxDigits: 10, pattern: /^7\d{9}$/, example: "7011234567" },
  { code: "+254", iso: "KE", flag: "🇰🇪", name: "Kenya", minDigits: 9, maxDigits: 9, pattern: /^[17]\d{8}$/, example: "712345678" },
  { code: "+965", iso: "KW", flag: "🇰🇼", name: "Kuwait", minDigits: 8, maxDigits: 8, pattern: /^[569]\d{7}$/, example: "50123456" },
  { code: "+371", iso: "LV", flag: "🇱🇻", name: "Latvia", minDigits: 8, maxDigits: 8, pattern: /^2\d{7}$/, example: "21234567" },
  { code: "+961", iso: "LB", flag: "🇱🇧", name: "Lebanon", minDigits: 7, maxDigits: 8, pattern: /^[378]\d{6,7}$/, example: "71123456" },
  { code: "+370", iso: "LT", flag: "🇱🇹", name: "Lithuania", minDigits: 8, maxDigits: 8, pattern: /^6\d{7}$/, example: "61234567" },
  { code: "+352", iso: "LU", flag: "🇱🇺", name: "Luxembourg", minDigits: 9, maxDigits: 9, pattern: /^6\d{8}$/, example: "621123456" },
  { code: "+60", iso: "MY", flag: "🇲🇾", name: "Malaysia", minDigits: 9, maxDigits: 10, pattern: /^1\d{8,9}$/, example: "123456789" },
  { code: "+960", iso: "MV", flag: "🇲🇻", name: "Maldives", minDigits: 7, maxDigits: 7, pattern: /^[79]\d{6}$/, example: "7712345" },
  { code: "+356", iso: "MT", flag: "🇲🇹", name: "Malta", minDigits: 8, maxDigits: 8, pattern: /^[79]\d{7}$/, example: "99123456" },
  { code: "+230", iso: "MU", flag: "🇲🇺", name: "Mauritius", minDigits: 8, maxDigits: 8, pattern: /^5\d{7}$/, example: "52512345" },
  { code: "+52", iso: "MX", flag: "🇲🇽", name: "Mexico", minDigits: 10, maxDigits: 10, pattern: /^\d{10}$/, example: "5512345678" },
  { code: "+377", iso: "MC", flag: "🇲🇨", name: "Monaco", minDigits: 8, maxDigits: 9, pattern: /^[46]\d{7,8}$/, example: "612345678" },
  { code: "+212", iso: "MA", flag: "🇲🇦", name: "Morocco", minDigits: 9, maxDigits: 9, pattern: /^[67]\d{8}$/, example: "612345678" },
  { code: "+95", iso: "MM", flag: "🇲🇲", name: "Myanmar", minDigits: 8, maxDigits: 10, pattern: /^9\d{7,9}$/, example: "921234567" },
  { code: "+977", iso: "NP", flag: "🇳🇵", name: "Nepal", minDigits: 10, maxDigits: 10, pattern: /^9[678]\d{8}$/, example: "9841234567" },
  { code: "+31", iso: "NL", flag: "🇳🇱", name: "Netherlands", minDigits: 9, maxDigits: 9, pattern: /^6\d{8}$/, example: "612345678" },
  { code: "+64", iso: "NZ", flag: "🇳🇿", name: "New Zealand", minDigits: 8, maxDigits: 10, pattern: /^2\d{7,9}$/, example: "211234567" },
  { code: "+234", iso: "NG", flag: "🇳🇬", name: "Nigeria", minDigits: 10, maxDigits: 10, pattern: /^[789]\d{9}$/, example: "8021234567" },
  { code: "+47", iso: "NO", flag: "🇳🇴", name: "Norway", minDigits: 8, maxDigits: 8, pattern: /^[49]\d{7}$/, example: "41234567" },
  { code: "+968", iso: "OM", flag: "🇴🇲", name: "Oman", minDigits: 8, maxDigits: 8, pattern: /^[79]\d{7}$/, example: "92123456" },
  { code: "+92", iso: "PK", flag: "🇵🇰", name: "Pakistan", minDigits: 10, maxDigits: 10, pattern: /^3\d{9}$/, example: "3001234567" },
  { code: "+507", iso: "PA", flag: "🇵🇦", name: "Panama", minDigits: 8, maxDigits: 8, pattern: /^6\d{7}$/, example: "61234567" },
  { code: "+51", iso: "PE", flag: "🇵🇪", name: "Peru", minDigits: 9, maxDigits: 9, pattern: /^9\d{8}$/, example: "912345678" },
  { code: "+63", iso: "PH", flag: "🇵🇭", name: "Philippines", minDigits: 10, maxDigits: 10, pattern: /^9\d{9}$/, example: "9171234567" },
  { code: "+48", iso: "PL", flag: "🇵🇱", name: "Poland", minDigits: 9, maxDigits: 9, pattern: /^[4-8]\d{8}$/, example: "501234567" },
  { code: "+351", iso: "PT", flag: "🇵🇹", name: "Portugal", minDigits: 9, maxDigits: 9, pattern: /^9\d{8}$/, example: "912345678" },
  { code: "+40", iso: "RO", flag: "🇷🇴", name: "Romania", minDigits: 9, maxDigits: 9, pattern: /^7\d{8}$/, example: "712345678" },
  { code: "+7", iso: "RU", flag: "🇷🇺", name: "Russia", minDigits: 10, maxDigits: 10, pattern: /^9\d{9}$/, example: "9123456789" },
  { code: "+250", iso: "RW", flag: "🇷🇼", name: "Rwanda", minDigits: 9, maxDigits: 9, pattern: /^7\d{8}$/, example: "781234567" },
  { code: "+381", iso: "RS", flag: "🇷🇸", name: "Serbia", minDigits: 8, maxDigits: 9, pattern: /^6\d{7,8}$/, example: "601234567" },
  { code: "+421", iso: "SK", flag: "🇸🇰", name: "Slovakia", minDigits: 9, maxDigits: 9, pattern: /^9\d{8}$/, example: "901123456" },
  { code: "+386", iso: "SI", flag: "🇸🇮", name: "Slovenia", minDigits: 8, maxDigits: 8, pattern: /^[3-7]\d{7}$/, example: "31234567" },
  { code: "+27", iso: "ZA", flag: "🇿🇦", name: "South Africa", minDigits: 9, maxDigits: 9, pattern: /^[6-8]\d{8}$/, example: "821234567" },
  { code: "+82", iso: "KR", flag: "🇰🇷", name: "South Korea", minDigits: 9, maxDigits: 10, pattern: /^10\d{7,8}$/, example: "1012345678" },
  { code: "+34", iso: "ES", flag: "🇪🇸", name: "Spain", minDigits: 9, maxDigits: 9, pattern: /^[67]\d{8}$/, example: "612345678" },
  { code: "+94", iso: "LK", flag: "🇱🇰", name: "Sri Lanka", minDigits: 9, maxDigits: 9, pattern: /^7\d{8}$/, example: "712345678" },
  { code: "+46", iso: "SE", flag: "🇸🇪", name: "Sweden", minDigits: 9, maxDigits: 9, pattern: /^7\d{8}$/, example: "701234567" },
  { code: "+886", iso: "TW", flag: "🇹🇼", name: "Taiwan", minDigits: 9, maxDigits: 9, pattern: /^9\d{8}$/, example: "912345678" },
  { code: "+255", iso: "TZ", flag: "🇹🇿", name: "Tanzania", minDigits: 9, maxDigits: 9, pattern: /^[67]\d{8}$/, example: "712345678" },
  { code: "+66", iso: "TH", flag: "🇹🇭", name: "Thailand", minDigits: 9, maxDigits: 9, pattern: /^[689]\d{8}$/, example: "812345678" },
  { code: "+216", iso: "TN", flag: "🇹🇳", name: "Tunisia", minDigits: 8, maxDigits: 8, pattern: /^[2459]\d{7}$/, example: "20123456" },
  { code: "+90", iso: "TR", flag: "🇹🇷", name: "Turkey", minDigits: 10, maxDigits: 10, pattern: /^5\d{9}$/, example: "5012345678" },
  { code: "+256", iso: "UG", flag: "🇺🇬", name: "Uganda", minDigits: 9, maxDigits: 9, pattern: /^7\d{8}$/, example: "712345678" },
  { code: "+380", iso: "UA", flag: "🇺🇦", name: "Ukraine", minDigits: 9, maxDigits: 9, pattern: /^[5679]\d{8}$/, example: "501234567" },
  { code: "+598", iso: "UY", flag: "🇺🇾", name: "Uruguay", minDigits: 8, maxDigits: 8, pattern: /^9\d{7}$/, example: "91234567" },
  { code: "+998", iso: "UZ", flag: "🇺🇿", name: "Uzbekistan", minDigits: 9, maxDigits: 9, pattern: /^[35789]\d{8}$/, example: "901234567" },
  { code: "+84", iso: "VN", flag: "🇻🇳", name: "Vietnam", minDigits: 9, maxDigits: 9, pattern: /^[35789]\d{8}$/, example: "912345678" },
];

const RULES_BY_PREFIX_DESC = [...COUNTRY_PHONE_RULES].sort(
  (a, b) => b.code.length - a.code.length,
);

export function getCountryRuleByIso(iso: string): CountryPhoneRule | undefined {
  return COUNTRY_PHONE_RULES.find((r) => r.iso === iso);
}

export function getCountryRule(code: string): CountryPhoneRule | undefined {
  return COUNTRY_PHONE_RULES.find((r) => r.code === code);
}

export function validateE164Phone(
  rawPhone: string,
): { ok: true; e164: string; rule: CountryPhoneRule } | { ok: false; error: string } {
  const compact = rawPhone.trim().replace(/[\s()-]/g, "");
  if (!compact.startsWith("+")) {
    return { ok: false, error: "Please select a country code and enter a valid mobile number." };
  }
  const matchingRules = RULES_BY_PREFIX_DESC.filter((r) => compact.startsWith(r.code));
  if (matchingRules.length === 0) {
    return { ok: false, error: "Please select a supported country code." };
  }
  const longestCodeLen = matchingRules[0].code.length;
  const candidates = matchingRules.filter((r) => r.code.length === longestCodeLen);
  const rest = compact.slice(longestCodeLen);
  if (!/^\d+$/.test(rest)) {
    return { ok: false, error: "Please enter a valid mobile number." };
  }
  const matched = candidates.find((r) => r.pattern.test(rest));
  if (!matched) {
    return {
      ok: false,
      error: `Please enter a valid mobile number for ${candidates[0].name}.`,
    };
  }
  return { ok: true, e164: `${matched.code}${rest}`, rule: matched };
}
