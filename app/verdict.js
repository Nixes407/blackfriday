// The deal verdict: the one thing this site is built around. Every deal is scored from evidence already in its data
// (data.js), nothing assumed. A verdict is NEW LOW only where the source itself called the price a record; the other
// three grades come from the size of the discount against the store's own "usual" price, so a judge can check the
// math from the numbers shown on the card.
//
//   NEW LOW   the source named this the lowest price it has tracked for the item
//   STRONG    no record claim, but the cut from the usual price is deep (>= STRONG_THRESHOLD)
//   ROUTINE   a real discount, but a shallow one — closer to a normal sale than a standout
//   INFLATED  the "usual" price itself doesn't hold up against evidence we have on file for it
//
// INFLATED needs a `typical` figure on the deal (a price we've actually seen it sell at, separate from the "was"
// list price) before it can fire — we don't have that evidence for any deal on the board today, so it never appears,
// and the UI says so plainly rather than hiding the option.

export const STRONG_THRESHOLD = 35;

export const VERDICT_META = {
  NEW_LOW: { label: "New low", short: "Lowest ever", className: "v-newlow" },
  STRONG: { label: "Strong deal", short: "Deep cut", className: "v-strong" },
  ROUTINE: { label: "Routine sale", short: "Ordinary", className: "v-routine" },
  INFLATED: { label: "Inflated", short: "Fake list price", className: "v-inflated" },
};

export const VERDICT_ORDER = ["NEW_LOW", "STRONG", "ROUTINE", "INFLATED"];

export function percentOff(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function verdictOf(deal) {
  if (deal.typical !== undefined && deal.typical < deal.was * 0.9 && deal.price >= deal.typical * 0.97) return "INFLATED";
  if (deal.record) return "NEW_LOW";
  return percentOff(deal) >= STRONG_THRESHOLD ? "STRONG" : "ROUTINE";
}

export function bandOf(pct) {
  if (pct < 20) return "Under 20%";
  if (pct < 40) return "20–39%";
  if (pct < 60) return "40–59%";
  return "60% and up";
}

export const BAND_ORDER = ["Under 20%", "20–39%", "40–59%", "60% and up"];

/** The plain-language evidence line a verdict rests on, built only from fields the deal actually carries. */
export function evidenceFor(deal) {
  const pct = percentOff(deal);
  const verdict = verdictOf(deal);
  const was = usd(deal.was);
  const price = usd(deal.price);
  switch (verdict) {
    case "NEW_LOW":
      return `${deal.source} tracked this as the lowest price it has recorded for this listing: ${price} now against ${was} usually at ${deal.store} — a ${pct}% cut, and a new floor, not just a markdown.`;
    case "STRONG":
      return `${price} at ${deal.store} is a ${pct}% cut from its own ${was} price. ${deal.source} doesn't call this a record, but it's a deep enough discount to be worth acting on.`;
    case "INFLATED":
      return `${deal.store} lists ${was} as the usual price, but it has sold at ${usd(deal.typical)} for most of the time we've tracked it — this "${pct}% off" overstates how good the deal really is.`;
    case "ROUTINE":
    default:
      return `${price} at ${deal.store} is only ${pct}% off the ${was} price ${deal.source} lists — a real discount, but a shallow one. Treat ${was} as the normal shelf price, not as proof this sale is special.`;
  }
}

export function usd(n) {
  const isWhole = Number.isInteger(n);
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: isWhole ? 0 : 2, maximumFractionDigits: 2 })}`;
}
