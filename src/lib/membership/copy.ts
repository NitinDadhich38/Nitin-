/**
 * Every sentence the membership product is allowed to say, in one file.
 *
 * This exists because the wording is the risk. India's 2024 greenwashing
 * guidelines, and the fact that nothing is retired until March, mean the
 * product must never imply a result it has not got. The strings below are the
 * only ones the member side renders for a state; the prohibited list at the
 * bottom is what a build must not reintroduce.
 * scripts/verify-membership-gates.mjs checks this file.
 *
 * Source: PRAN membership system design, appendix "What the product may say".
 */

export const NEVER_REVIEWED = "Not yet independently reviewed.";

export const STATE_COPY = {
  joined: {
    title: "Your membership is open.",
    body: (no: string) =>
      `Your number is ${no}. Nothing has been retired, and nothing is claimed yet.`,
  },
  intake: {
    title: "Tell us about your year.",
    body: "Rough answers are fine. Every answer saves as you type, and you can come back to it on any device.",
  },
  documents: {
    title: "The documents PRAN has asked for.",
    body: "Only what was asked for, each with the period it covers. If a document cannot be found, say so and it becomes a stated limitation instead of a guess.",
  },
  footprintPublished: {
    title: "Your footprint for the year.",
    body: (total: string) =>
      `${total} tonnes, measured under PRAN Personal Footprint Method v1. ${NEVER_REVIEWED}`,
  },
  inPool: {
    title: "Your credits needed join the pool.",
    body: "Nothing has been bought or retired yet. The retirement happens once, in March, for everyone.",
  },
  quarterlyNote: {
    title: "The pool so far.",
    body: "Nothing has been bought or retired yet.",
  },
  certificateNotIssued: {
    title: "Not issued.",
    body: "This page stays empty until the pooled retirement is verified and the three records agree. That is March 2027 at the earliest.",
  },
  certificateIssued: {
    title: "Your certificate.",
    body: "Generated from the retirement record and the allocation table. It carries a stable ID and a hash of its contents.",
  },
  renewal: {
    title: "Nothing renews automatically.",
    body: "There is no card on file and no subscription. In month eleven your contact writes to you, and the invoice follows by hand.",
  },
} as const;

export const STEP_COPY = {
  intake: {
    title: "Tell us about your year",
    line: "In pieces, over days, on any device. Rough answers are fine.",
  },
  documents: {
    title: "Your documents",
    line: "Bills and statements, masked, through a private upload. Never by email or WhatsApp.",
  },
  footprint: {
    title: "Your footprint for the year",
    line: "Every line, its factor and its source, and the assumptions to confirm.",
  },
  certificate: {
    title: "Your certificate",
    line: "Issued after the March retirement, when the three records agree.",
  },
} as const;

export const GATE_COPY = {
  awaitingApproval: "With PRAN for approval. The next step opens when it is approved.",
  lockedTitle: "This page opens later.",
  lockedBody:
    "Every step is checked by a person at PRAN before the next one opens. Your account is fine, and nothing you have sent is lost.",
  backToYear: "Back to your year",
} as const;

export const CONTACT_COPY = {
  promise: "Four working hours to reply. Two working days to a real answer.",
  noBackup:
    "There is no backup contact yet. If the named person is unreachable, write to the same number and say so.",
  whoToAsk: [
    ["Something in the form", "Your named contact, on WhatsApp."],
    ["A document", "The documents page, which lists what is outstanding."],
    ["A number in your footprint", "Your named contact, and it will be checked line by line."],
    ["A payment or an invoice", "Your named contact. Nothing about money is handled inside the account."],
  ],
} as const;

export const DEMO_NOTICE = {
  title: "Local preview",
  body: "This is running on your machine against a local file, not a database. The member and the figures below are illustrative, and nothing here is connected to the live site.",
} as const;

/**
 * Phrases the member side must never render as a claim. Kept here so a test can
 * assert they are absent from the strings above, rather than trusting review.
 */
export const PROHIBITED_CLAIMS = [
  "carbon neutral",
  "net zero",
  "climate positive",
  "climate neutral",
  "founding member",
  "first member",
  "charter member",
  "pioneer",
  "iso 14068",
  "vcmi",
  "verified by pran",
  "certified by pran",
  "guaranteed offset",
] as const;

/** The phrases that must be present, because their absence would be the claim. */
export const REQUIRED_PHRASES = [
  "Not yet independently reviewed.",
  "Nothing has been bought or retired yet.",
] as const;
