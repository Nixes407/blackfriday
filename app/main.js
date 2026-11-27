// The deal finder: a two-route hash app over the deals in data.js, no network and no build step.
//
//   #/            the board: search, four filters, a live summary, and a card grid
//   #/deal/<id>   one deal's full evidence trail
//
// window.__shotReady is false while a page renders and true once it is on screen, so a screenshot script knows when
// to capture.

import { deals } from "./data.js";
import { board, deal, missing, resultsOnly } from "./views.js";

const app = document.getElementById("app");

const categories = [...new Set(deals.map((d) => d.category))].sort();
const stores = [...new Set(deals.map((d) => d.store))].sort();

const state = { query: "", category: "", store: "", band: "", verdict: "" };

function wireControls() {
  const query = app.querySelector("#f-query");
  const category = app.querySelector("#f-category");
  const store = app.querySelector("#f-store");
  const band = app.querySelector("#f-band");
  const verdict = app.querySelector("#f-verdict");
  const reset = app.querySelector("#f-reset");
  const results = app.querySelector("#results");

  const refresh = () => {
    const { strip, results: markup } = resultsOnly(deals, state);
    app.querySelector(".stat-strip").outerHTML = strip;
    results.innerHTML = markup;
  };

  query.addEventListener("input", () => {
    state.query = query.value;
    refresh();
  });
  category.addEventListener("change", () => {
    state.category = category.value;
    refresh();
  });
  store.addEventListener("change", () => {
    state.store = store.value;
    refresh();
  });
  band.addEventListener("change", () => {
    state.band = band.value;
    refresh();
  });
  verdict.addEventListener("change", () => {
    state.verdict = verdict.value;
    refresh();
  });
  reset.addEventListener("click", () => {
    state.query = "";
    state.category = "";
    state.store = "";
    state.band = "";
    state.verdict = "";
    query.value = "";
    category.value = "";
    store.value = "";
    band.value = "";
    verdict.value = "";
    refresh();
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = found ? `${found.title} — Verdict` : "Not found — Verdict";
    app.innerHTML = found ? deal(found, deals) : missing();
  } else {
    document.title = "Verdict — Black Friday deals, checked against the record";
    app.innerHTML = board(deals, state, categories, stores);
    wireControls();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
