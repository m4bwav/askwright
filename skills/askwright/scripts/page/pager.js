"use strict";
// Paging kept in the URL query; an error line with Retry.
function askPager(key, items, redraw) {
  const q = new URLSearchParams(location.search), sizes = [25, 50, 100];
  const size = sizes.includes(+q.get(key + "-size")) ? +q.get(key + "-size") : 25;
  const pages = Math.ceil(items.length / size) || 1;
  const page = Math.min(pages, Math.max(1, Math.floor(+q.get(key + "-page")) || 1)), from = (page - 1) * size;
  const go = (p, s) => {
    q.set(key + "-page", p); q.set(key + "-size", s);
    history.replaceState(null, "", "?" + q + location.hash); redraw();
  };
  const el = (tag, text) => Object.assign(document.createElement(tag), {textContent: text || ""});
  const nav = Object.assign(el("nav"), {className: "pager", hidden: items.length <= 25});
  nav.setAttribute("aria-label", "Pages");
  const step = (label, to, off) => {
    const b = Object.assign(el("button", label), {type: "button", disabled: off});
    b.dataset.focus = `${key}:${label}`;
    b.onclick = () => go(to, size);
    return b;
  };
  const pick = el("select");
  pick.setAttribute("aria-label", "Rows per page");
  pick.dataset.focus = `${key}:size`;
  for (const n of sizes) pick.add(new Option(`${n} per page`, n, false, n === size));
  pick.onchange = () => go(1, +pick.value);
  nav.append(step("Previous", page - 1, page < 2), el("span", `Showing ${from + 1}-${Math.min(from + size, items.length)} of ${items.length}`),
    step("Next", page + 1, page >= pages), pick);
  return {rows: items.slice(from, from + size), nav};
}
// Keep a list in the order this tab first showed it, so coming back to the page (or a poll) does not reshuffle it
// when a set is worked on. `items` arrive in their natural order; one never shown before goes in front of the first
// shown item that follows it there, or last. Kept in sessionStorage: a new tab, or askForgetOrder, starts afresh.
function askKeepOrder(key, items, idOf) {
  const store = "askwright-order:" + key, id = x => String(idOf(x));
  let seen = [];
  try { seen = JSON.parse(sessionStorage.getItem(store) || "[]"); } catch (e) { /* storage unavailable */ }
  const pos = new Map((Array.isArray(seen) ? seen : []).map((s, i) => [String(s), i]));
  const out = items.filter(x => pos.has(id(x))).sort((a, b) => pos.get(id(a)) - pos.get(id(b)));
  for (let i = items.length - 1; i >= 0; i--) {
    if (pos.has(id(items[i]))) continue;
    let j = i + 1;
    while (j < items.length && !out.includes(items[j])) j++;
    out.splice(j < items.length ? out.indexOf(items[j]) : out.length, 0, items[i]);
  }
  try { sessionStorage.setItem(store, JSON.stringify(out.map(id))); } catch (e) { /* not kept */ }
  return out;
}
function askForgetOrder(key) {
  try { sessionStorage.removeItem("askwright-order:" + key); } catch (e) { /* storage unavailable */ }
}
function askError(box, message, retry) {
  box.replaceChildren(message || "");
  box.hidden = !message;
  if (message && retry) {
    const b = Object.assign(document.createElement("button"), {type: "button", className: "retry", textContent: "Retry", onclick: retry});
    box.append(" ", b);
  }
}
