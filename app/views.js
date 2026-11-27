// HTML for every page, built from deal data and the verdict engine (verdict.js). Every value is escaped before it
// goes into the page. Nothing here fetches anything; the board and the deal page are pure functions of the deals
// array and the current filter state.

import { BAND_ORDER, VERDICT_META, VERDICT_ORDER, bandOf, evidenceFor, percentOff, usd, verdictOf } from "./verdict.js";

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const checkedShort = (iso) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: false, timeZone: "UTC" }) + " UTC";

const checkedFull = (iso) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }) + " UTC";

// ---------------------------------------------------------------- the board

function card(deal) {
  const verdict = verdictOf(deal);
  const meta = VERDICT_META[verdict];
  const pct = percentOff(deal);
  return `<li class="card">
  <a class="card-link" href="#/deal/${encodeURIComponent(deal.id)}">
    <div class="verdict-band ${meta.className}">
      <span class="verdict-label">${escape(meta.label)}</span>
      <p class="verdict-line">${escape(evidenceFor(deal))}</p>
    </div>
    <div class="card-body">
      <p class="card-meta">${escape(deal.store)} &middot; ${escape(deal.category)}</p>
      <h2 class="card-title">${escape(deal.title)}</h2>
      <p class="card-price">
        <span class="price-now">${usd(deal.price)}</span>
        <span class="price-was">${usd(deal.was)}</span>
        <span class="price-pct">${pct}% off</span>
      </p>
      <p class="card-checked">Checked ${checkedShort(deal.checked)}</p>
    </div>
  </a>
</li>`;
}

/** The option list for a <select>, 'All' first. */
function options(values, selected) {
  return (
    `<option value=""${selected === "" ? " selected" : ""}>All</option>` +
    values.map((v) => `<option value="${escape(v)}"${v === selected ? " selected" : ""}>${escape(v)}</option>`).join("")
  );
}

export function filtersMarkup(categories, stores, state) {
  const verdictOptions = VERDICT_ORDER.map(
    (key) => `<option value="${key}"${state.verdict === key ? " selected" : ""}>${escape(VERDICT_META[key].label)}</option>`,
  ).join("");
  return `<form class="controls" aria-label="Search and filter deals" autocomplete="off">
  <label class="search-field">
    <span>Search</span>
    <input type="search" id="f-query" placeholder="Product or brand&hellip;" value="${escape(state.query)}">
  </label>
  <label>
    <span>Category</span>
    <select id="f-category">${options(categories, state.category)}</select>
  </label>
  <label>
    <span>Store</span>
    <select id="f-store">${options(stores, state.store)}</select>
  </label>
  <label>
    <span>Discount</span>
    <select id="f-band">${options(BAND_ORDER, state.band)}</select>
  </label>
  <label>
    <span>Verdict</span>
    <select id="f-verdict"><option value=""${state.verdict === "" ? " selected" : ""}>All</option>${verdictOptions}</select>
  </label>
  <button type="button" id="f-reset">Reset</button>
</form>`;
}

export function matches(deals, state) {
  const q = state.query.trim().toLowerCase();
  return deals.filter((d) => {
    if (q !== "" && !`${d.title} ${d.brand}`.toLowerCase().includes(q)) return false;
    if (state.category !== "" && d.category !== state.category) return false;
    if (state.store !== "" && d.store !== state.store) return false;
    if (state.band !== "" && bandOf(percentOff(d)) !== state.band) return false;
    if (state.verdict !== "" && verdictOf(d) !== state.verdict) return false;
    return true;
  });
}

export function statsLine(shown, total) {
  const saved = shown.reduce((sum, d) => sum + (d.was - d.price), 0);
  const count = shown.length === total ? `Showing all ${total} deals` : `Showing ${shown.length} of ${total} deals`;
  return `<p class="stats">${count} &middot; <strong>${usd(saved)}</strong> saved off list price in this view</p>`;
}

/** How many deals in a set carry each verdict, keyed by the verdict code. */
function bandCounts(deals) {
  const counts = { NEW_LOW: 0, STRONG: 0, ROUTINE: 0, INFLATED: 0 };
  for (const d of deals) counts[verdictOf(d)] += 1;
  return counts;
}

/**
 * The board's headline numbers: what was checked, what it adds up to, and how the
 * evidence split. This is the strip a reader sees before any card, and the split is
 * the part that makes the point: most "deals" are not new lows.
 */
export function statStrip(allDeals, shown) {
  const saved = shown.reduce((sum, d) => sum + (d.was - d.price), 0);
  const stores = new Set(shown.map((d) => d.store)).size;
  const counts = bandCounts(shown);
  const newLows = counts.NEW_LOW;
  const share = shown.length === 0 ? 0 : Math.round((newLows / shown.length) * 100);
  const cell = (value, label) => `<div class="stat"><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div>`;
  return `<div class="stat-strip" role="group" aria-label="Board summary">
    ${cell(shown.length, shown.length === allDeals.length ? "deals checked" : `of ${allDeals.length} deals shown`)}
    ${cell(usd(saved), "saved off list")}
    ${cell(`${newLows}`, "at a new low")}
    ${cell(`${share}%`, "are new lows")}
    ${cell(stores, stores === 1 ? "store" : "stores")}
  </div>`;
}

function emptyState(state) {
  if (state.verdict === "INFLATED") {
    return `<li class="empty">No deal earns this label today &mdash; and that's the point: we only call a "usual" price fake when we have evidence it is, and we don't have that on anything here right now.</li>`;
  }
  return `<li class="empty">No deal matches. Try clearing a filter.</li>`;
}

export function grid(deals, state) {
  if (deals.length === 0) return emptyState(state);
  return deals.map(card).join("");
}

export function board(allDeals, state, categories, stores) {
  const shown = matches(allDeals, state);
  return `<section class="hero">
  <p class="eyebrow">Black Friday 2026 &middot; checked 2026-11-27</p>
  <h1>Is it really a deal?</h1>
  <p class="lede">Every price below is scored against its own record, not just marked down. <b>NEW LOW</b> means we have never seen it cheaper; <b>STRONG</b> a real cut with no record claim; <b>ROUTINE</b> the "was" price doing most of the work; <b>LIST PRICE</b> no cut at all. The line on every card is the evidence.</p>
</section>
${statStrip(allDeals, shown)}
${filtersMarkup(categories, stores, state)}
<div id="results">
  ${statsLine(shown, allDeals.length)}
  <ul class="board">${grid(shown, state)}</ul>
</div>`;
}

export function resultsOnly(allDeals, state) {
  const shown = matches(allDeals, state);
  return `${statStrip(allDeals, shown)}
${statsLine(shown, allDeals.length)}
<ul class="board">${grid(shown, state)}</ul>`;
}

// ---------------------------------------------------------------- the deal page

function otherStores(deal, allDeals) {
  if (!deal.productKey) return "";
  const others = allDeals.filter((d) => d.productKey === deal.productKey && d.id !== deal.id);
  if (others.length === 0) return "";
  const cheapest = Math.min(deal.price, ...others.map((d) => d.price));
  const rows = others
    .map((d) => {
      const tag = d.price < deal.price ? "lower here" : d.price > deal.price ? "higher here" : "same price";
      return `<li><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.store)} &mdash; ${usd(d.price)} <em>(${tag})</em></a></li>`;
    })
    .join("");
  const note = deal.price === cheapest ? "This store has the best price we've tracked for it." : "Another store we tracked has it cheaper right now.";
  return `<section class="also-at">
  <h2>Also tracked at</h2>
  <p>${escape(note)}</p>
  <ul>${rows}</ul>
</section>`;
}

export function deal(d, allDeals) {
  const verdict = verdictOf(d);
  const meta = VERDICT_META[verdict];
  const pct = percentOff(d);
  return `<p><a class="back" href="#/">&larr; All deals</a></p>
<article class="deal-page">
  <div class="verdict-band large ${meta.className}">
    <span class="verdict-label">${escape(meta.label)}</span>
    <p class="verdict-line">${escape(evidenceFor(d))}</p>
  </div>
  <header class="deal-header">
    <p class="card-meta">${escape(d.store)} &middot; ${escape(d.category)}</p>
    <h1>${escape(d.title)}</h1>
  </header>
  <p class="price-block">
    <span class="price-now">${usd(d.price)}</span>
    <span class="price-was">${usd(d.was)}</span>
    <span class="price-pct">${pct}% off</span>
  </p>
  <dl class="evidence-trail">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${pct}% off</dd>
    <dt>Verdict</dt><dd>${escape(meta.label)}</dd>
    <dt>Checked</dt><dd>${checkedFull(d.checked)}</dd>
    <dt>Source</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="store-link" href="${escape(d.url)}" rel="noopener">Go to ${escape(d.store)} &rarr;</a></p>
  ${otherStores(d, allDeals)}
</article>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
