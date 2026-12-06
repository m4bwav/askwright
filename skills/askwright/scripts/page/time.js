"use strict";
// Relative times for every askwright page: "3 hours ago" in the text, the exact time on hover. Also the tab-title count and notices below.
window.askTime = (function () {
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  const rtf = typeof Intl !== "undefined" && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }) : null;
  function relative(iso, now) {
    const t = Date.parse(iso);
    if (!iso || isNaN(t)) return "";
    const s = Math.round((t - (now || Date.now())) / 1000);
    for (const [unit, size] of units) {
      if (Math.abs(s) >= size) {
        const n = Math.round(s / size);
        return rtf ? rtf.format(n, unit) : Math.abs(n) + " " + unit + (Math.abs(n) === 1 ? "" : "s") + (n < 0 ? " ago" : " from now");
      }
    }
    return "just now";
  }
  function exact(iso) {
    const t = Date.parse(iso);
    return isNaN(t) ? "" : new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }
  // A <time> element: datetime attribute, relative text, exact title.
  function el(iso, prefix) {
    const node = document.createElement("time");
    if (!iso || isNaN(Date.parse(iso))) { node.textContent = (prefix || "") + "unknown"; return node; }
    node.dateTime = iso;
    node.textContent = (prefix || "") + relative(iso);
    node.title = exact(iso);
    return node;
  }
  return { relative, exact, el };
})();
// The open count in the tab title, and an opt-in desktop notice when new questions arrive in a background tab.
// harvestwright: plannotator-new-question-notify https://github.com/backnotprop/plannotator/tree/main/packages/inbox tier - 2026-12-05
window.askNotify = (function () {
  const KEY = "askwright-notify";  // localStorage is per origin, so the choice is per server address
  // "(3) Base" for three open, plain "Base" for none; an old "(n) " is dropped first so it never doubles.
  function titled(base, n) {
    const plain = String(base || "").replace(/^\(\d+\) /, "");
    return n > 0 ? "(" + n + ") " + plain : plain;
  }
  function count(base, n) { document.title = titled(base, n); }
  const supported = () => typeof window.Notification === "function";
  const permission = () => (supported() ? window.Notification.permission : "denied");
  function wanted() {
    try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  }
  function store(on) {
    try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) { /* not kept */ }
  }
  const on = () => wanted() && permission() === "granted";
  // Wire a "Notify me" button. Permission is asked only from its click, never on load. `say` reports a refusal.
  function control(btn, say) {
    function show() {
      btn.hidden = !supported() || permission() === "denied";
      btn.textContent = on() ? "Notifications on" : "Notify me";
      btn.title = (on() ? "Desktop notices are on: press to turn them off. "
        : "Get a desktop notice when new questions arrive while this tab is in the background. ") +
        "This button hides when the browser has no notifications or they are blocked for this address.";
    }
    btn.addEventListener("click", async () => {
      if (on()) { store(false); show(); return; }
      let got = permission();
      if (got !== "granted") {
        try { got = await window.Notification.requestPermission(); } catch (e) { got = "denied"; }
      }
      store(got === "granted");
      if (got === "denied" && say) say("Notifications are blocked for this address. Allow them in the browser's site settings.");
      show();
    });
    show();
  }
  // One notice per poll; the tag makes a later notice replace this one instead of stacking.
  function send(body, tag) {
    if (!on() || !document.hidden) return false;
    try {
      const n = new window.Notification("askwright", { body, tag, renotify: true });
      n.onclick = () => { window.focus(); n.close(); };
      return true;
    } catch (e) { return false; }
  }
  return { titled, count, control, send };
})();
