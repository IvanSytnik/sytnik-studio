/**
 * "Landing page in 1 day" — the productized offer. Every number the site
 * shows about it (block, /express page, metadata, OG image, FAQ) comes
 * from here, so changing the price or capacity is a one-line edit.
 */
export const expressOffer = {
  /** Fixed price in EUR. */
  price: 300,
  /** Extra language on top of the included one, EUR each. */
  extraLanguagePrice: 50,
  slotsPerWeek: 4,
  /** The day, in Vienna time. Keys map to express.timeline.steps.* */
  timeline: [
    { time: "10:00", key: "call" },
    { time: "14:00", key: "preview" },
    { time: "17:00", key: "edits" },
    { time: "19:00", key: "live" },
  ],
} as const;

/** Value for the contact brief's "needs" field that tags express leads. */
export const EXPRESS_NEED = "express";

export const INCLUDED = [
  "page",
  "language",
  "mobile",
  "form",
  "seo",
  "analytics",
  "deploy",
  "edits",
] as const;

export const NEEDED = [
  "prepayment",
  "logo",
  "texts",
  "photos",
  "domain",
] as const;

export const EXCLUDED = [
  "design",
  "copywriting",
  "languages",
  "cms",
  "booking",
] as const;

export const QUESTIONS = ["late", "extend", "ownership", "payment"] as const;
