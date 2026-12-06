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
  let tools = null, lastFocus = null;

  const link = (label, href, note, current) => {
    const a = el("a", {href}, label);
    if (note) a.append(el("span", {className: "note"}, note));
    if (current) a.setAttribute("aria-current", "page");
    return el("li", {}, "").appendChild(a).parentNode;
  };
  const action = (label, run) => {
    const b = el("button", {type: "button", onclick: () => { close(); run(); }}, label);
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
    return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago";
  };

  function build() {
    const here = location.pathname + location.hash;
    const main = remote() ? [] : [link("All sessions", "/sessions", "", here === "/sessions" || here === "/sessions#sessions"),
      link("Projects", "/sessions#projects", "", here === "/sessions#projects"),
      link("Unprocessed answers", "/sessions#unconsumed", "", here === "/sessions#unconsumed")];
    const proj = document.querySelector("#project-line");
    if (!remote() && proj && !proj.hidden && proj.getAttribute("href")) {
      main.push(link(proj.textContent.replace(/^Project:\s*/, "") || "This project", proj.getAttribute("href"), "project"));
    }
    if (document.querySelector("#btn-overview")) {
      main.push(action("All questions", () => document.querySelector("#btn-overview").click()));
      main.push(action("Keyboard keys", () => document.querySelector("#btn-keys").click()));
    }
    const help = [link("README", "https://github.com/m4bwav/askwright#readme", "GitHub"),
      link("Wiki", "https://github.com/m4bwav/askwright/wiki", "GitHub")];
    help.forEach((li) => { const a = li.querySelector("a"); a.target = "_blank"; a.rel = "noopener noreferrer"; });
    const toolItems = (tools || []).map((t) => link(t.name, t.url, t.note || ""));
    const recent = readRecent().filter((r) => r && typeof r.url === "string" && r.url.startsWith("/") && !r.url.startsWith("//"))
      .map((r) => link(r.title, r.url, (r.project ? r.project + " · " : "") + ago(r.at), r.url === location.pathname));
    const head = el("div", {className: "side-head"});
    head.append(el("span", {className: "side-brand"}, "askwright"),
      el("button", {type: "button", className: "side-close", onclick: close, title: "Close (Esc)"}, "×"));
    head.lastChild.setAttribute("aria-label", "Close menu");
    const parts = [head, section("Go to", main.concat(help))];
    if (!remote()) parts.push(section("Tools", toolItems, tools === null ? "Loading…" : "No other tool pages on this computer."));
    parts.push(section("Recent", recent, "Question sets you open show up here."));
    drawer.replaceChildren(...parts);
  }

  async function loadTools() {
    if (tools !== null || remote()) return;
    try {
      const r = await fetch("/api/menu", {headers: {"X-Ask-Token": token}});
      tools = r.ok ? ((await r.json()).tools || []) : [];
    } catch (e) { tools = []; }
    if (!drawer.hidden) build();
  }

  function open() {
    lastFocus = document.activeElement;
    build();
    drawer.hidden = shade.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    document.body.classList.add("side-open");
    (drawer.querySelector("a, button") || drawer).focus();
    loadTools();
  }
  function close() {
    if (drawer.hidden) return;
    drawer.hidden = shade.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("side-open");
    (lastFocus && lastFocus.isConnected ? lastFocus : btn).focus();
  }
  btn.addEventListener("click", () => (drawer.hidden ? open() : close()));
  shade.addEventListener("click", close);
  drawer.addEventListener("click", (e) => { if (e.target.closest("a[href]") && !e.target.closest("a[target]")) close(); });
  document.addEventListener("keydown", (e) => {
    if (drawer.hidden) return;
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
