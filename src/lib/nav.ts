/** Shared, intentionally small navigation for the PRAN header and footer. */
export type NavLink = { label: string; href: string; locked?: boolean };
export type NavGroup = { label: string; href?: string; children?: NavLink[] };

export const mainNav: NavGroup[] = [
  { label: "Membership", href: "/membership" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Carbon Membership", href: "/membership" },
      { label: "Carbon Credits Marketplace", href: "/marketplace" },
    ],
  },
  {
    title: "PRAN",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

export const legalLinks: NavLink[] = [
  { label: "Terms", href: "/legal/terms" },
  { label: "Privacy", href: "/legal/privacy" },
  { label: "Compliance Framework", href: "/legal/compliance" },
];
