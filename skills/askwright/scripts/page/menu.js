"use strict";
// Side menu behind the hamburger button on every page: main links, the other tools' pages on this computer
// (GET /api/menu), and the question sets this browser opened last (localStorage, never sent anywhere).
(function () {
  const RECENT_KEY = "askwright-recent", RECENT_MAX = 10;
  const el = (tag, props, text) => {
    const e = Object.assign(document.createElement(tag), props || {});
    if (text) e.textContent = text;
    return e;
  };
  const readRecent = () => {
    try { const r = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return Array.isArray(r) ? r : []; } catch (e) { return []; }
  };
  // A set page calls this once it knows its title; the newest visit goes first, one entry per page.
  window.askMenuVisit = function (title, project) {
    const url = location.pathname;
    const list = readRecent().filter((r) => r && r.url !== url);
    list.unshift({url, title: String(title || "Questions").slice(0, 120), project: project ? String(project).slice(0, 80) : "", at: Date.now()});
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX))); } catch (e) { /* private mode: no recent list */ }
  };

  const btn = document.querySelector("#menu-btn");
  if (!btn) return;
  const token = (document.querySelector('meta[name="ask-token"]') || {}).content || "";
  const remote = () => document.body.dataset.remote === "1";
  const drawer = el("nav", {id: "side-menu", className: "side-menu", hidden: true});
  drawer.setAttribute("aria-label", "Menu");
  drawer.tabIndex = -1;
  const shade = el("div", {className: "side-shade", hidden: true});
  document.body.append(shade, drawer);
  btn.setAttribute("aria-controls", "side-menu");
  btn.setAttribute("aria-expanded", "false");
  let tools = null, projects = null, settings = "", lastFocus = null, isOpen = false, hideTimer = 0;
  const SLIDE_MS = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 130;

  // One line per item: the label, and an optional short muted tag on the right (a count or a time).
  const link = (label, href, tag, current) => {
    const a = el("a", {href, title: label});
    a.append(el("span", {className: "label"}, label));
    if (tag) a.append(el("span", {className: "tag"}, tag));
    if (current) a.setAttribute("aria-current", "page");
    return el("li").appendChild(a).parentNode;
  };
  const action = (label, run) => {
    const b = el("button", {type: "button", onclick: () => { close(); run(); }});
    b.append(el("span", {className: "label"}, label));
    return el("li").appendChild(b).parentNode;
  };
  const section = (title, items, hint) => {
    const s = el("section");
    const id = "side-" + title.toLowerCase().replace(/\W+/g, "-");
    s.append(el("h2", {id}, title));
    if (items.length) {
      const ul = el("ul");
      ul.setAttribute("aria-labelledby", id);
      ul.append(...items);
      s.append(ul);
    } else if (hint) s.append(el("p", {className: "hint"}, hint));
    return s;
  };
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    return m < 1 ? "now" : m < 60 ? m + "m" : m < 1440 ? Math.round(m / 60) + "h" : Math.round(m / 1440) + "d";
  };
  const PROJECT_ROWS = 8;

  function build() {
    const here = location.pathname + location.hash;
    const parts = [];
    const head = el("div", {className: "side-head"});
    head.append(el("span", {className: "side-brand"}, "askwright"),
      el("button", {type: "button", className: "side-close", onclick: close, title: "Close (Esc)"}, "×"));
    head.lastChild.setAttribute("aria-label", "Close menu");
    parts.push(head);
    if (!remote()) {
      parts.push(section("Go to", [link("All sessions", "/sessions", "", here === "/sessions" || here === "/sessions#sessions"),
        link("Unprocessed answers", "/sessions#unconsumed", "", here === "/sessions#unconsumed"),
        ...(settings ? [link("Settings", settings, "", here === settings)] : [])]));
    }
    if (document.querySelector("#btn-overview")) {
      parts.push(section("This set", [action("All questions", () => document.querySelector("#btn-overview").click()),
        action("Keyboard keys", () => document.querySelector("#btn-keys").click())]));
    }
    if (!remote()) {
      const proj = document.querySelector("#project-line");
      const cur = proj && !proj.hidden && proj.getAttribute("href") ? proj.getAttribute("href") : location.pathname;
      const list = (projects || []).slice().sort((a, b) =>
        (b.href === cur) - (a.href === cur) || (b.pending > 0) - (a.pending > 0) || String(b.when).localeCompare(String(a.when)));
      const rows = list.slice(0, PROJECT_ROWS).map((p) => link(p.name, p.href, p.pending ? String(p.pending) : "", p.href === location.pathname));
      rows.push(link("All projects", "/sessions#projects", list.length > PROJECT_ROWS ? String(list.length) : "", here === "/sessions#projects"));
      parts.push(section("Projects", rows));
      if (tools === null || tools.length) {
        parts.push(section("Tools", (tools || []).map((t) => link(t.name, t.url)), "Loading…"));
      }
    }
    const recent = readRecent().filter((r) => r && typeof r.url === "string" && r.url.startsWith("/") && !r.url.startsWith("//"))
      .map((r) => link(r.title, r.url, ago(r.at), r.url === location.pathname));
    parts.push(section("Recent", recent, "Question sets you open show up here."));
    const help = [link("README", "https://github.com/m4bwav/askwright#readme"), link("Wiki", "https://github.com/m4bwav/askwright/wiki")];
    help.forEach((li) => { const a = li.querySelector("a"); a.target = "_blank"; a.rel = "noopener noreferrer"; });
    parts.push(section("Help", help));
    drawer.replaceChildren(...parts);
  }

  async function loadTools() {
    if (tools !== null || remote()) return;
    const get = async (url) => { const r = await fetch(url, {headers: {"X-Ask-Token": token}}); return r.ok ? r.json() : {}; };
    const [t, p] = await Promise.all([get("/api/menu").catch(() => ({})), get("/api/projects").catch(() => ({}))]);
    tools = t.tools || [];
    settings = t.settings || "";  // the shared server's Settings page (Remote access), absent on a set's own server
    projects = (p.projects || []).filter((x) => x && x.slug).map((x) => ({name: x.name || x.slug, href: "/projects/" + encodeURIComponent(x.slug),
      pending: +x.pending || 0, when: x.last_worked || x.updated || ""}));
    if (isOpen) build();
  }

  function open() {
    lastFocus = document.activeElement;
    build();
    clearTimeout(hideTimer);
    isOpen = true;
    drawer.hidden = shade.hidden = false;
    void drawer.offsetWidth;  // start from the off-screen position so the slide runs
    drawer.classList.add("shown"); shade.classList.add("shown");
    btn.setAttribute("aria-expanded", "true");
    document.body.classList.add("side-open");
    (drawer.querySelector("a, button") || drawer).focus();
    loadTools();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    drawer.classList.remove("shown"); shade.classList.remove("shown");
    hideTimer = setTimeout(() => { drawer.hidden = shade.hidden = true; }, SLIDE_MS);
    btn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("side-open");
    (lastFocus && lastFocus.isConnected ? lastFocus : btn).focus();
  }
  btn.addEventListener("click", () => (isOpen ? close() : open()));
  shade.addEventListener("click", close);
  drawer.addEventListener("click", (e) => { if (e.target.closest("a[href]") && !e.target.closest("a[target]")) close(); });
  document.addEventListener("keydown", (e) => {
    if (!isOpen) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === "Tab") {  // keep focus inside the open menu
      const f = [...drawer.querySelectorAll("a[href], button")];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
    e.stopPropagation();  // the question page's single-key shortcuts stay off while the menu is open
  }, true);
})();
