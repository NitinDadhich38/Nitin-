const configured = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.pranglobal.com");

// Keep localhost out of production indexing and email links.
export const siteOrigin = process.env.NODE_ENV === "production" &&
  (configured.protocol !== "https:" || configured.hostname === "pranglobal.com" ||
   ["localhost", "127.0.0.1", "[::1]"].includes(configured.hostname))
  ? "https://www.pranglobal.com"
  : configured.origin;
