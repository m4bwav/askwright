// askwright page: one question per screen. Fixed code; the agent only writes questions.json.
// Answers live only in the set folder (answers.json): every change is posted at once and nothing is kept in the browser.
// harvestwright: plannotator-new-question-notify https://github.com/backnotprop/plannotator/tree/main/packages/inbox tier - 2026-12-05
"use strict";
(() => {
  const TOKEN = document.querySelector('meta[name="ask-token"]').content;
  const BASE = (location.pathname.match(/^[/]s[/][0-9a-f]+/) || [""])[0];  // "/s/<key>" on the shared server
  const $ = (sel, el = document) => el.querySelector(sel);
  const main = $("#main");
  const STATE_TEXT = { unanswered: "Not answered", answered: "Answered", unsure: "Not sure", note_only: "Note only, needs a choice",
    stale: "Changed, needs a new answer" };
  const S = {
    set: null, questions: [], answers: {}, view: "question", current: null, history: [],
    showAnswered: false, editing: {}, dirty: new Set(), timers: {}, sig: "", leftPrompt: null,
    lookTimes: [], lookIdx: -1, keyInputs: [], tcOffer: null, firstLoad: true, serverTime: null,
    mediaIndex: {}, backgroundOpen: {}, tabOpen: {}, tabOff: false, refs: [], tabs: [],
    study: false, studyInfo: null, review: null, studySig: "", missedOnly: false,
    earlier: {}, stale: new Set(),
  };
  // Study (quiz) mode: the server holds the answer key and sends it only in `review`, after the attempt is submitted.
  const submitted = () => S.study && !!(S.studyInfo && S.studyInfo.submitted);

  // ------------------------------------------------------------ small helpers
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat(3)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  // replaceChildren and append are the DOM's own and write null as the text "null"; h() already skips it.
  const kept = (...kids) => kids.filter((k) => k != null && k !== false);
  const byId = (id) => S.questions.find((q) => q.id === id);
  const isOpen = (q) => (q.status || "open") === "open";
  const fmtT = (t) => (Math.round(t * 10) / 10).toFixed(1) + " s";
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  async function api(path, opts = {}) {
    const headers = Object.assign({ "X-Ask-Token": TOKEN }, opts.headers || {});
    let r;
    try {
      r = await fetch(BASE + path, Object.assign({}, opts, { headers }));
    } catch (e) {
      throw new Error("the askwright server is not answering");
    }
    let d;
    try { d = await r.json(); } catch (e) { d = { ok: false, error: "HTTP " + r.status }; }
    if (!r.ok || !d.ok) throw new Error(d.error || "HTTP " + r.status);
    return d;
  }

  // ------------------------------------------------------------ state (mirrors ask.py answer_state and visibility)
  function stateOf(q, a) {
    if (!a) return "unanswered";
    if (a.choice === "unsure") return "unsure";
    if (SKIPS.includes(a.choice)) return "answered";
    if (q.kind === "text") { if ((a.text || "").trim()) return "answered"; }
    else if (q.kind === "multi") { if ((a.choices || []).length) return "answered"; }
    else if (q.kind === "rank") { if ((a.order || []).length) return "answered"; }
    else if (q.kind === "pixels") { if (pxCount(a.pixels) || a.choice === "other") return "answered"; }
    else if (q.kind === "paint") { if (a.edited || a.choice === "other") return "answered"; }
    else if (a.choice) return "answered";
    if ((a.note || "").trim() || (a.attachments || []).length) return "note_only";
    return "unanswered";
  }
  const pxCount = (px) => Object.values(px || {}).reduce((n, v) => n + v.length, 0);
  const st = (q) => stateOf(q, S.answers[q.id]);
  const done = (q) => ["answered", "unsure"].includes(st(q));
  // A stored answer given to an older version (rev) of its question (mirrors ask.py is_stale) is not an answer to
  // this one. load() moves it out of S.answers into S.earlier, where it is only shown, so the question is not
  // answered and nothing of it is filled in; S.stale holds those questions until a new answer is saved.
  const holds = (a) => !!(a.choice || (a.choices || []).length || (a.order || []).length || pxCount(a.pixels) || a.edited ||
    (a.attachments || []).length || (a.text || "").trim() || (a.note || "").trim());
  const isStale = (q, a) => a.q_rev != null && a.q_rev !== (q.rev || 1) && holds(a);
  const state = (q) => (S.stale.has(q.id) ? "stale" : st(q));
  const staleLeft = () => shown().filter((q) => S.stale.has(q.id));
  // Follow-ups chain: a hidden or waiting trigger hides everything under it; stored answers stay for a switch back.
  function vis(q, seen) {
    const si = q.show_if;
    if (!si) return "shown";
    seen = new Set(seen || []).add(q.id);
    const t = byId(si.question);
    const want = [].concat(si.option || []);
    if (!t || seen.has(t.id)) return "waiting";
    const up = vis(t, seen);
    if (up !== "shown") return up;
    const a = S.answers[si.question];
    if (stateOf(t, a) !== "answered") return "waiting";
    const picked = (a.choices || []).length ? a.choices : [a.choice];
    return picked.some((p) => want.includes(p)) ? "shown" : "not_applicable";
  }
  const shown = () => S.questions.filter((q) => isOpen(q) && vis(q) === "shown");
  const inLine = (q) => !done(q) || q.id === S.current || S.showAnswered;
  const draft = (qid) => (S.answers[qid] = S.answers[qid] || {});

  // Close a question without a pick; unlike "Not sure" it counts as answered.
  const SKIPS = ["obsolete", "decline"];
  const SKIP_TEXT = { obsolete: "Question irrelevant or obsolete", decline: "Won't answer" };
  const EXTRA_IDS = ["unsure", "other", ...SKIPS];
  // One "Other answers" menu instead of a row each: Not sure, Something else and the two skips.
  function extraMenu(q, a, ids, onSet) {
    const sel = h("select", { id: "extra", class: "extra-menu", "aria-label": "Other answers" },
      h("option", { value: "", text: "Other answers…" }), ...ids.map((id) => h("option", { value: id, text: optLabel(q, id) })));
    sel.value = ids.includes(a.choice) ? a.choice : ((a.choices || []).includes("other") && ids.includes("other") ? "other" : "");
    sel.addEventListener("change", () => {
      const v = sel.value || null;
      const d = draft(q.id); d.choice = v;
      onSet(d, v);
      picked(q); changed(q.id, true);
      if (v === "other" && !(d.note || "").trim()) openNote(true);
    });
    return { el: h("div", { class: "extra-row" }, sel), clear: () => (sel.value = "") };
  }
  function openNote(focus) {
    const d = $("details.note", main);
    if (!d) return;
    d.open = true;
    if (focus) $("#note", main)?.focus();
  }
  function optLabel(q, oid) {
    if (oid === "unsure") return "Not sure, ask me later";
    if (oid === "other") return "Something else";
    if (SKIP_TEXT[oid]) return SKIP_TEXT[oid];
    const o = (q.options || []).find((x) => x.id === oid);
    return o ? o.label : oid;
  }
  function sideOf(q, oid) {
    const s = q.sides || {};
    return Object.keys(s).find((k) => k !== "randomized" && s[k] === oid) || null;
  }
  // Compare takes show their side ("Left") until a pick is made, then "Left (Take 2)": a blind pick, stored by id.
  function shownLabel(q, oid, reveal) {
    const side = sideOf(q, oid);
    if (!side) return optLabel(q, oid);
    return reveal ? cap(side) + " (" + optLabel(q, oid) + ")" : cap(side);
  }
  function answerText(q) {
    const a = S.answers[q.id] || {};
    const s = state(q);
    if (s === "unanswered" || s === "stale") return STATE_TEXT[s];
    if (s === "unsure") return "Not sure, ask me later";
    let t = "";
    if (SKIPS.includes(a.choice)) t = optLabel(q, a.choice); else
    if (s === "answered") {
      if (q.kind === "multi") t = a.choices.map((c) => shownLabel(q, c, true)).join(", ");
      else if (q.kind === "rank") t = a.order.map((c, i) => i + 1 + ". " + optLabel(q, c)).join("  ");
      else if (q.kind === "text") t = '"' + a.text.trim() + '"';
      else if (q.kind === "pixels") t = pxText(q, a.pixels) || optLabel(q, a.choice);
      else if (q.kind === "paint") t = a.edited ? "Edited image saved" : optLabel(q, a.choice);
      else t = shownLabel(q, a.choice, true);
    } else t = "Note only, needs a choice";
    if ((a.note || "").trim()) t += " · note: " + a.note.trim().slice(0, 120);
    if ((a.attachments || []).length) t += " · " + a.attachments.length + " image(s)";
    return t;
  }
  // What the person picked in the earlier version, by the labels that version had (ask.py keeps them in q.prev).
  function earlierPick(q, e) {
    const old = (q.prev && q.prev.rev === e.q_rev && q.prev.labels) || {};
    const name = (id) => (!EXTRA_IDS.includes(id) && old[id]) || optLabel(q, id);
    const parts = [];
    if ((e.choices || []).length) parts.push(e.choices.map(name).join(", "));
    else if ((e.order || []).length) parts.push(e.order.map((c, i) => i + 1 + ". " + name(c)).join("  "));
    else if (e.choice) parts.push(name(e.choice));
    if ((e.text || "").trim()) parts.push('"' + e.text.trim() + '"');
    if (pxCount(e.pixels)) parts.push("marked pixels");
    if (e.edited) parts.push("an edited image");
    if ((e.attachments || []).length) parts.push(e.attachments.length + " image(s)");
    return parts.length ? "You answered: " + parts.join(" · ") : "You wrote a note without a choice.";
  }
  function earlierBox(q) {
    const e = S.earlier[q.id];
    if (!e) return null;
    return h("section", { class: "earlier", "aria-labelledby": "earlier-h" },
      h("h2", { id: "earlier-h", text: "Your answer to the earlier version of this question" }),
      h("p", { class: "earlier-pick", text: earlierPick(q, e) }),
      (e.note || "").trim() ? h("p", { class: "earlier-note", text: "Your note: " + e.note.trim() }) : null,
      h("p", { class: "hint", text: "The question changed after you answered it, so it needs a new answer. Your earlier answer is shown here only: nothing of it is filled in below." }));
  }

  // ------------------------------------------------------------ loading and polling
  async function load() {
    const d = await api("/api/set");
    const sig = d.questions.map((q) => q.id + ":" + (q.status || "open") + ":" + (q.rev || 1)).join("|");
    const before = new Set(S.questions.filter(isOpen).map((q) => q.id));
    const changed = S.sig && sig !== S.sig;
    S.sig = sig;
    S.set = d.set;
    S.serverTime = Date.parse(d.server_time);
    S.questions = d.questions;
    let turned = 0;  // answers that became stale since the last load: their questions were changed
    for (const [qid, a] of Object.entries(d.answers || {})) {
      if (S.dirty.has(qid)) continue;
      const q = byId(qid);
      if (q && isStale(q, a)) {
        if (!S.stale.has(qid)) { turned++; S.editing[qid] = true; }
        S.earlier[qid] = a; S.stale.add(qid); delete S.answers[qid];
      } else { S.answers[qid] = a; S.stale.delete(qid); }
    }
    S.study = d.mode === "study";
    S.studyInfo = d.study || null;
    S.review = d.review || null;
    const studySig = S.study ? JSON.stringify([d.study, d.review && d.review.score]) : "";
    const studyChanged = S.studySig && studySig !== S.studySig;
    S.studySig = studySig;
    if (d.note) showBanner(d.note);
    $("#set-title").textContent = d.set.title || "Questions for you";
    $("#set-title").title = d.set.title || "";
    tabTitle();
    S.project = d.project || null;
    S.continuePrompt = d.continue_prompt || "";
    S.github = d.github || null;
    S.refs = d.refs || [];
    S.tabs = d.tabs || [];
    S.nextPrompt = d.next_prompt || "";
    const pl = $("#project-line");
    pl.hidden = !S.project;
    if (S.project) {
      pl.textContent = "Project: " + S.project.name;
      pl.title = "Open the project page" + (S.project.path ? " (" + S.project.path + ")" : "");
      pl.href = "/projects/" + encodeURIComponent(S.project.slug || "");
    }
    S.remote = !!d.remote;
    if (d.remote) document.body.dataset.remote = "1";
    if (S.firstLoad && window.askMenuVisit) window.askMenuVisit(d.set.title, S.project && S.project.name);
    S.owner = !!d.owner;  // on another device: signed in as the owner, who may continue the agent
    if (d.remote) {
      if (S.project) { pl.removeAttribute("href"); pl.title = ""; }
      document.querySelectorAll('a[href="/sessions"]').forEach((a) => { a.hidden = true; });
    }
    const bl = d.set.back_link;
    if (bl && /^https?:\/\//.test(bl.url || "")) {
      $("#back-link").href = bl.url;
      $("#back-link").textContent = bl.label;
      $("#back-link").hidden = false;
    }
    if (S.firstLoad) {
      S.firstLoad = false;
      if (submitted()) { S.view = "review"; render(false); return; }
      welcome(d);
      const first = shown().find((q) => !done(q));
      if (first) { S.current = first.id; S.view = "question"; S.editing[first.id] = true; }
      else S.view = "finish";
      api("/api/event", post({ type: "visit" })).catch(() => {});
      render(false);
      return;
    }
    if (studyChanged) {  // graded, or submitted in another tab: the review is the screen to show
      if (submitted()) { S.view = "review"; if (!typing()) render(false); }
      return;
    }
    if (changed) {
      const now = new Set(S.questions.filter(isOpen).map((q) => q.id));
      const added = [...now].filter((x) => !before.has(x)).length;
      const closed = [...before].filter((x) => !now.has(x)).length;
      const parts = [];
      if (added) parts.push(added + (added === 1 ? " question was" : " questions were") + " added");
      if (closed) parts.push(closed + (closed === 1 ? " question was" : " questions were") + " closed");
      if (turned) parts.push(turned + (turned === 1 ? " question you answered was changed and needs" : " questions you answered were changed and need") + " a new answer");
      showNotice((parts.join(" and ") || "The questions were updated") + " while you were here.");
      // A background tab also gets a desktop notice, if the person turned them on.
      if (added) askNotify.send(added + (added === 1 ? " new question" : " new questions") + " in " + (S.set.title || "your questions"),
        "askwright-" + (S.set.id || location.pathname));
      const cur = S.current && byId(S.current);
      if (S.view === "question" && (!cur || !isOpen(cur))) { S.current = null; goNext(); return; }
      if (!typing()) render(false);
    } else topbar();
  }
  function post(obj) {
    return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(obj) };
  }
  function ago(iso) {
    const s = Math.max(0, ((S.serverTime || Date.now()) - Date.parse(iso)) / 1000);
    if (s < 90) return "a minute ago";
    if (s < 5400) return Math.round(s / 60) + " min ago";
    if (s < 129600) return Math.round(s / 3600) + " h ago";
    return Math.round(s / 86400) + " days ago";
  }
  function welcome(d) {
    if (!d.last_visit) return;
    const left = shown().filter((q) => !done(q));
    let t = "Welcome back.";
    if (d.last_answer) {
      const q = byId(d.last_answer.q);
      t += " Last answer " + ago(d.last_answer.t) + (q ? " (" + q.title + ")" : "") + ".";
    }
    const names = left.slice(0, 5).map((q) => q.title).join(", ") + (left.length > 5 ? " and " + (left.length - 5) + " more" : "");
    t += left.length
      ? " " + left.length + " left: " + names + "."
      : " Every question is answered; check them below.";
    const stale = staleLeft().length;
    if (stale) t += " " + stale + (stale === 1 ? " of them changed after you answered it and needs" : " of them changed after you answered them and need") + " a new answer.";
    showNotice(t, "info");
  }

  // ------------------------------------------------------------ saving
  function setSave(text, bad) {
    const el = $("#save-status");
    el.textContent = text;
    el.classList.toggle("bad", !!bad);
  }
  function changed(qid, now) {
    S.dirty.add(qid);
    clearTimeout(S.timers[qid]);
    setSave("Saving…");
    S.timers[qid] = setTimeout(() => save(qid), now ? 0 : 600);
  }
  function body(qid) {
    const q = byId(qid);
    const a = S.answers[qid] || {};
    return {
      qid, q_rev: q.rev || 1,
      choice: a.choice || null,
      choices: q.kind === "multi" ? a.choices || [] : null,
      order: q.kind === "rank" && (a.order || []).length ? a.order : null,
      text: q.kind === "text" ? a.text || "" : null,
      pixels: q.kind === "pixels" ? a.pixels || {} : null,
      edited: q.kind === "paint" ? a.edited || null : null,
      note: a.note || "", attachments: a.attachments || [], timecodes: a.timecodes || [],
      guess_revealed: !!a.guess_revealed, guess_revealed_before_pick: !!a.guess_revealed_before_pick,
    };
  }
  async function save(qid) {
    clearTimeout(S.timers[qid]);
    if (!S.dirty.has(qid)) return true;
    const sent = JSON.stringify(body(qid));
    try {
      const d = await api("/api/answer", { method: "POST", headers: { "Content-Type": "application/json" }, body: sent });
      S.stale.delete(qid);  // the server now holds an answer to this version; the earlier one stays on screen
      if (JSON.stringify(body(qid)) === sent) {
        S.dirty.delete(qid);
        S.answers[qid] = Object.assign(S.answers[qid] || {}, { state: d.answer.state, rev: d.answer.rev });
        if (d.answer.held) toast("Saved. The owner will look at this answer before it is used.");
      }
      const t = new Date();
      setSave("Saved " + String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0"));
      hideBanner();
      topbar();
      return true;
    } catch (e) {
      setSave("Not saved", true);
      const q = byId(qid);
      showBanner("Your answer to \"" + (q ? q.title : qid) + "\" is not saved: " + e.message +
        ". Keep this tab open, ask the agent to start the server again (ask.py serve), then press Retry.", () => flush());
      return false;
    }
  }
  async function flush() {
    let ok = true;
    for (const qid of [...S.dirty]) ok = (await save(qid)) && ok;
    return ok;
  }
  window.addEventListener("pagehide", () => {
    for (const qid of S.dirty) {
      fetch(BASE + "/api/answer", { method: "POST", keepalive: true, body: JSON.stringify(body(qid)),
        headers: { "Content-Type": "application/json", "X-Ask-Token": TOKEN } });
    }
  });
  window.addEventListener("beforeunload", (e) => { if (S.dirty.size) e.preventDefault(); });

  function showBanner(text, retry) {
    const b = $("#banner");
    b.replaceChildren(text, retry ? h("button", { type: "button", class: "btn small", onclick: retry, text: "Retry" }) : "");
    b.hidden = false;
  }
  function hideBanner() { $("#banner").hidden = true; }
  function showNotice(text, kind) {
    const n = $("#notice");
    n.classList.toggle("info", kind === "info");
    n.replaceChildren(h("span", { class: "notice-text", text }), h("button", { type: "button", class: "btn small", text: "Dismiss", onclick: () => { n.hidden = true; } }));
    n.hidden = false;
  }

  // ------------------------------------------------------------ navigation
  function goTo(qid, push = true) {
    if (push && S.view === "question" && S.current && S.current !== qid) S.history.push(S.current);
    if (push && S.view !== "question" && S.current) S.history.push(S.current);
    S.current = qid;
    S.view = "question";
    const q = byId(qid);
    S.editing[qid] = !done(q);
    render(true);
  }
  function nextQ() {
    const list = shown();
    const i = list.findIndex((q) => q.id === S.current);
    const after = list.slice(i + 1).concat(list.slice(0, Math.max(i, 0)));
    return after.find((q) => q.id !== S.current && (S.showAnswered || !done(q))) || null;
  }
  function goNext() {
    const n = nextQ();
    if (n) goTo(n.id);
    else { if (S.current) S.history.push(S.current); S.view = "finish"; render(true); }
  }
  // Back from the finish screen goes to the first question still open, else to the last one seen; from there it
  // retraces the questions in the order they were seen. From the list of questions it returns to the last one seen.
  function goBack() {
    const ok = (q) => q && isOpen(q) && vis(q) === "shown";
    const list = shown();
    if (S.view !== "question") {
      const missed = S.view === "finish" ? list.find((q) => !done(q)) : null;
      const target = missed || (ok(byId(S.current)) ? byId(S.current) : list[list.length - 1]);
      if (target) return goTo(target.id, false);
    }
    while (S.history.length) {
      const id = S.history.pop();
      if (ok(byId(id)) && id !== S.current) return goTo(id, false);
    }
    const i = list.findIndex((q) => q.id === S.current);
    if (i > 0) goTo(list[i - 1].id, false);
  }
  // Leaving a question with a note but no pick asks once; going on stores it as note_only, never as a choice.
  async function leave(then) {
    const q = S.view === "question" && byId(S.current);
    if (q && q.kind !== "text" && st(q) === "note_only" && S.leftPrompt !== q.id) {
      S.leftPrompt = q.id;
      return showLeavePrompt(q, then);
    }
    S.leftPrompt = null;
    stopMedia();
    await flush();
    then();
  }
  function showLeavePrompt(q, then) {
    const box = $("#leave-prompt");
    const keep = h("button", { type: "button", class: "btn", text: "Keep it as 'Something else'", onclick: () => {
      if (q.kind === "multi") draft(q.id).choices = ["other"]; else draft(q.id).choice = "other";
      changed(q.id, true);
      leave(then);
    } });
    const go = h("button", { type: "button", class: "btn", text: "Go on without picking", onclick: () => leave(then) });
    box.replaceChildren(h("div", { class: "prompt", role: "alert" },
      h("p", { text: "You wrote a note but did not pick an option. Pick one above, or keep the note as 'Something else'." }),
      h("div", { class: "row" }, keep, go)));
    keep.focus();
  }
  function stopMedia() { document.querySelectorAll("video, audio").forEach((m) => m.pause()); }
  // One sound at a time: starting any clip pauses every other one (play events do not bubble, so capture).
  const solo = (el) => document.querySelectorAll("video, audio").forEach((m) => { if (m !== el) m.pause(); });
  const toggle = (el) => { if (el.paused) { solo(el); el.play().catch(() => {}); } else el.pause(); };
  document.addEventListener("play", (e) => solo(e.target), true);

  // One volume for every clip: header slider and mute button, kept per browser. A native player's own volume change
  // moves the master too. Shown only while the page has media.
  const VOL = { level: 1, muted: false };
  try { const v = JSON.parse(localStorage.getItem("askwright.volume") || "null"); if (v) Object.assign(VOL, v); } catch (e) {}
  const volBox = $("#volume"), volIn = $("#vol"), muteBtn = $("#btn-mute");
  function applyVolume() {
    // Setting a value it already has fires no volumechange, so the listener below settles after one round.
    document.querySelectorAll("video, audio").forEach((m) => { m.volume = VOL.level; m.muted = VOL.muted; });
    volIn.value = String(Math.round(VOL.level * 100));
    volIn.setAttribute("aria-valuetext", VOL.muted ? "Muted" : Math.round(VOL.level * 100) + "%");
    const off = VOL.muted || VOL.level === 0;
    muteBtn.textContent = off ? "🔇" : VOL.level < 0.5 ? "🔉" : "🔊";
    muteBtn.setAttribute("aria-pressed", String(VOL.muted));
    muteBtn.setAttribute("aria-label", VOL.muted ? "Unmute" : "Mute");
    try { localStorage.setItem("askwright.volume", JSON.stringify(VOL)); } catch (e) {}
  }
  volIn.addEventListener("input", () => { VOL.level = volIn.value / 100; VOL.muted = false; applyVolume(); });
  muteBtn.addEventListener("click", () => { VOL.muted = !VOL.muted; if (!VOL.muted && !VOL.level) VOL.level = 0.5; applyVolume(); });
  document.addEventListener("volumechange", (e) => {
    if (e.target.volume === VOL.level && e.target.muted === VOL.muted) return;
    VOL.level = e.target.volume; VOL.muted = e.target.muted; applyVolume();
  }, true);
  document.addEventListener("loadstart", (e) => { e.target.volume = VOL.level; e.target.muted = VOL.muted; }, true);
  new MutationObserver(() => {
    const has = !!document.querySelector("video, audio");
    if (volBox.hidden === has) { volBox.hidden = !has; if (has) applyVolume(); }
  }).observe(document.body, { childList: true, subtree: true });

  // ------------------------------------------------------------ continue prompt
  function statusLine() {
    const counts = { answered: 0, unsure: 0, note_only: 0, unanswered: 0, stale: 0 };
    shown().forEach((q) => counts[state(q)]++);
    const parts = [counts.answered + " answered", counts.unsure + " not sure", counts.note_only + " note only",
      counts.unanswered + " not answered",
      counts.stale + " stale (answered before the question changed: not answered, each needs a new answer)"];
    return "Status when copied (" + new Date().toLocaleString() + "): " + parts.join(", ") + ".";
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall back below */ }
    const ta = h("textarea", { class: "visually-hidden", readonly: true, "aria-hidden": "true" });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  function toast(text, bad) {
    const t = $("#toast");
    t.textContent = text;
    t.classList.toggle("bad", !!bad);
    t.hidden = false;
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
  }
  // The next-session prompt's Execute line goes last, on its own line, ready to paste into a new session.
  function nextLine(path) {
    return path ? "\nThen carry on with the next-session prompt:\nExecute " + path : "";
  }
  function promptText() {
    return (S.continuePrompt || "") + (S.study ? "" : "\n" + statusLine()) + nextLine(S.nextPrompt);
  }
  async function copyPrompt() {
    await flush();
    const ok = await copyText(promptText());
    toast(ok ? "Copied the continue prompt. Paste it into your agent's chat." : "Could not copy; your browser blocked the clipboard.", !ok);
  }
  // Claude Code's VS Code extension resumes a session from a vscode://anthropic.claude-code/open link with the
  // prompt typed in, for the person to send. The server brings the session's folder window to the front first (a
  // window lists only its own folder's sessions), then sends the link; without VS Code's command line the page
  // opens the link. A session whose tab is open is only brought forward, so the prompt goes on the clipboard too.
  async function openInVSCode(e) {
    e.preventDefault();
    const btn = e.currentTarget;
    btn.disabled = true;
    const text = promptText();
    const copied = await copyText(text);
    try {
      const r = await api("/api/agent/vscode", post({ prompt: text }));
      if (!r.opened && r.link) window.location.href = r.link;
      toast(r.opened || r.link ? (copied ? "Opening the session in VS Code. The prompt is on your clipboard too: if its tab was already open, paste it there."
        : "Opening the session in VS Code.") : r.detail, !(r.opened || r.link));
    } catch (err) { toast("Could not open VS Code: " + err.message + ".", true); }
    btn.disabled = false;
  }

  // Claude Desktop adopts a terminal session from claude://resume?session=<id>; the link carries no prompt, so the
  // prompt goes on the clipboard for the person to paste.
  async function openInDesktop(e) {
    const btn = e.currentTarget;
    btn.disabled = true;
    const copied = await copyText(promptText());
    try {
      const r = await api("/api/agent/desktop", post({}));
      if (!r.opened && r.link) window.location.href = r.link;
      toast(r.opened || r.link ? (copied ? "Opening the session in Claude Desktop. The prompt is on your clipboard: paste it there."
        : "Opening the session in Claude Desktop.") : r.detail, !(r.opened || r.link));
    } catch (err) { toast("Could not open Claude Desktop: " + err.message + ".", true); }
    btn.disabled = false;
  }

  // Open in Claude CLI: the server starts `claude --resume <id>` in a new terminal window with the prompt as its first
  // message. The session then runs, so the box is unticked: All done would only find it busy. Where no terminal can
  // be started, the toast gives the command, and the prompt is on the clipboard to paste.
  async function openInTerminal(e, agent) {
    const btn = e.currentTarget;
    btn.disabled = true;
    const text = promptText();
    const copied = await copyText(text);
    try {
      const r = await api("/api/agent/terminal", post({ prompt: text }));
      if (r.opened) {
        agent.box.checked = false;
        agent.box.disabled = true;
        toast("Opening the session in Claude Code's CLI in a new terminal window, with the prompt as its first message.");
      } else if (r.command) {
        toast("No terminal window could be started here. Run " + r.command + " in a terminal"
          + (copied ? " and paste the prompt from your clipboard." : "."), true);
      } else toast(r.detail, true);
    } catch (err) { toast("Could not open a terminal: " + err.message + ".", true); }
    btn.disabled = false;
  }

  // ------------------------------------------------------------ render
  // "(3) Title · askwright": the questions still waiting for an answer, so a background tab shows them.
  function tabTitle() {
    const left = S.set && !submitted() ? shown().filter((q) => !done(q)).length : 0;
    askNotify.count(((S.set && S.set.title) || "Questions") + " · askwright", left);
  }
  function topbar() {
    tabTitle();
    document.body.classList.toggle("no-bottom", S.view === "review");  // Back and Next mean nothing on the score
    if (S.view === "review") {
      $("#progress").textContent = "Attempt " + S.studyInfo.attempt + " · submitted";
      $("#btn-answered").hidden = true;
      $("#btn-back").disabled = true;
      $("#btn-next").textContent = "Next";
      $("#btn-next").disabled = true;
      return;
    }
    const list = shown();
    const answered = list.filter(done).length;
    const left = list.length - answered;
    const i = list.findIndex((q) => q.id === S.current);
    const pos = S.view === "question" && i >= 0 ? "Question " + (i + 1) + " of " + list.length : "";
    // Two pills that never wrap; the counts drop on a phone (the track under the header shows them).
    const posText = pos ? (i + 1) + " / " + list.length : "";
    const pill = (cls, text, label) => h("span", { class: "pill " + cls, text, title: label, "aria-label": label });
    $("#progress").replaceChildren(
      posText ? pill("pos", posText, pos) : "",
      pill(posText ? "counts" : "counts solo", (posText ? "" : answered + " done · ") + left + " left", answered + " answered, " + left + " left"));
    $("#track-fill").style.width = (list.length ? Math.round((answered / list.length) * 100) : 0) + "%";
    const ba = $("#btn-answered");
    ba.hidden = answered === 0;
    ba.textContent = (S.showAnswered ? "Hide answered (" : "Show answered (") + answered + ")";
    ba.setAttribute("aria-pressed", String(S.showAnswered));
    const back = $("#btn-back");
    const next = $("#btn-next");
    back.disabled = S.view === "question" && !S.history.length && i <= 0;
    if (S.view === "question") {
      const n = nextQ();
      next.textContent = n ? "Next: " + n.title : "Check answers";
      next.disabled = false;
    } else if (S.view === "overview") {
      next.textContent = "Check answers";
      next.disabled = false;
    } else {
      next.textContent = "Next";
      next.disabled = true;
    }
  }
  function render(focus) {
    S.keyInputs = [];
    S.lookTimes = [];
    S.lookIdx = -1;
    S.tcOffer = null;
    S.bench = null;
    if (submitted()) S.view = "review";  // a submitted attempt is read-only: its review is the only screen
    if (S.view === "review") renderReview();
    else if (S.view === "overview") renderOverview();
    else if (S.view === "finish") renderFinish();
    else renderQuestion(byId(S.current));
    topbar();
    if (focus) { const h1 = $("h1", main); (h1 || main).focus(); window.scrollTo(0, 0); }
  }

  // ------------------------------------------------------------ click a picture, clip or sound to pick its option
  // Which option a question-level media item stands for: its own `option`, else Left/Right by position on a compare
  // question with `sides` and two items, else an option whose label or id matches the item's label.
  function mediaOption(q, m, i) {
    if (!q || !["choice", "compare", "multi", "scale"].includes(q.kind) || S.study) return null;
    const ids = (q.options || []).map((o) => o.id);
    if (m.option && ids.includes(m.option)) return m.option;
    const items = q.media || [];
    if (q.sides && items.length === 2 && !items.some((x) => x.option)) return [q.sides.left, q.sides.right][i] || null;
    const lab = String(m.label || "").trim().toLowerCase();
    const o = lab && (q.options || []).find((x) => x.id.toLowerCase() === lab || String(x.label || "").trim().toLowerCase() === lab);
    return o ? o.id : null;
  }
  // One side-by-side clip holding both takes: a pick button for each side.
  function sidePicks(q) {
    const items = q.media || [];
    if (!q.sides || items.length !== 1 || items[0].option || S.study) return null;
    return [["left", q.sides.left], ["right", q.sides.right]].filter(([, oid]) => oid);
  }
  function pickFromMedia(q, oid) {
    const find = () => main.querySelector('#ans .opt[data-oid="' + CSS.escape(oid) + '"] input');
    if (!S.editing[q.id]) { S.editing[q.id] = true; render(false); }
    const input = find();
    if (!input) return;
    if (input.type === "radio" && input.checked) { input.focus(); return; }
    input.click();
    input.focus({ preventScroll: true });
  }
  function pickButton(q, oid, text) {
    return h("button", { type: "button", class: "btn small media-pick", "data-pick": oid,
      "aria-label": "Pick " + text, onclick: () => pickFromMedia(q, oid) }, "✓ Pick " + text);
  }
  // Images pick on click; video and audio keep their own click (play, pause, seek) and get a pick button.
  function pickable(fig, q, oid, m) {
    if (!oid || !fig || fig.tagName !== "FIGURE") return fig;
    fig.classList.add("pickable");
    fig.dataset.pick = oid;
    const name = () => shownLabel(q, oid, done(q));
    if (m.type === "image") {
      const img = fig.querySelector("img");
      img.title = "Click to pick " + name();
      img.addEventListener("click", () => pickFromMedia(q, oid));
    }
    fig.append(pickButton(q, oid, name()));
    return fig;
  }
  // One picture holding both takes side by side: a click on its left or right half picks that side.
  function sideClickable(fig, q, sides, m) {
    const img = m.type === "image" && fig && fig.tagName === "FIGURE" && fig.querySelector("img");
    if (!img) return fig;
    const at = (e) => { const r = img.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? "left" : "right"; };
    const oidAt = (e) => (sides.find(([side]) => side === at(e)) || [])[1];
    fig.classList.add("side-pickable");
    img.addEventListener("mousemove", (e) => {
      fig.dataset.hover = at(e);
      img.title = oidAt(e) ? "Click to pick the " + at(e) + " take" : "";
      img.style.cursor = oidAt(e) ? "pointer" : "";
    });
    img.addEventListener("mouseleave", () => { delete fig.dataset.hover; });
    img.addEventListener("click", (e) => { const oid = oidAt(e); if (oid) pickFromMedia(q, oid); });
    return fig;
  }

  function mediaEl(m, primary) {
    if (m.missing) return h("p", { class: "missing", text: "Missing file: " + m.missing });
    let el;
    if (m.type === "video") {
      el = h("video", { controls: true, preload: "metadata", playsinline: true, src: m.url, "aria-label": m.label || m.alt || "Video" },
        m.captions_url ? h("track", { kind: "captions", src: m.captions_url, srclang: "en", label: "Captions", default: true }) : null);
      if (m.start) el.addEventListener("loadedmetadata", () => { if (el.currentTime === 0) el.currentTime = m.start; }, { once: true });
    } else if (m.type === "audio") {
      el = h("audio", { controls: true, preload: "metadata", src: m.url, "aria-label": m.label || m.alt || "Audio" });
    } else {
      el = h("img", { src: m.url, alt: m.alt || "", loading: "lazy" });
    }
    if (primary) el.dataset.primary = "1";
    const capt = m.caption || (m.type !== "image" && m.label);
    const fig = h("figure", null, el, capt ? h("figcaption", { text: capt }) : null);
    if (m.type === "image") {
      fig.classList.add("zoomable");
      fig.append(h("button", { type: "button", class: "enlarge", title: "Enlarge (or double-click the picture)",
        "aria-label": "Enlarge " + (m.alt || m.caption || "picture"), onclick: (e) => { e.stopPropagation(); openLightbox(el); } }, "⤢ Enlarge"));
      el.addEventListener("dblclick", () => openLightbox(el));
      // Small pictures hide it (double-click still works), so it never covers what a click or hover needs.
      const fit = () => fig.classList.toggle("small", el.clientWidth < 240 || el.clientHeight < 120);
      el.addEventListener("load", fit);
      requestAnimationFrame(fit);
    }
    return fig;
  }
  // Click-to-enlarge: the picture fills the window in a modal; Esc, the close button or a click anywhere closes it.
  let lightbox = null;
  function openLightbox(img) {
    if (!lightbox) {
      const big = h("img", { alt: "" });
      const close = h("button", { type: "button", class: "btn small lightbox-close", "aria-label": "Close" }, "✕ Close");
      lightbox = h("dialog", { id: "lightbox", "aria-label": "Enlarged picture" }, close, big);
      lightbox.addEventListener("click", () => lightbox.close());
      document.body.append(lightbox);
    }
    const big = lightbox.querySelector("img");
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    big.style.imageRendering = img.naturalWidth && img.naturalWidth < innerWidth / 2 ? "pixelated" : "";
    zoom.hidden = true;
    lightbox.showModal();
  }

  const fmtD = (t) => (isFinite(t) ? Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0") : "–");
  const clipName = (q, m, i) => (m.option ? shownLabel(q, m.option, done(q)) : m.label || "Clip " + (i + 1));
  // Listen bench: every clip of an audio-only question in one panel, one play button, seek bar and duration each.
  function listenBench(q) {
    const items = q.media || [];
    const region = h("section", { class: "media bench", role: "region", "aria-label": "Listen and compare" });
    const clips = [];
    S.bench = { clips, active: 0 };
    items.forEach((m, i) => {
      if (m.missing) { region.append(h("p", { class: "missing", text: "Missing file: " + m.missing })); return; }
      const audio = h("audio", { preload: "metadata", src: m.url });
      const name = h("span", { class: "bench-label", "data-oid": m.option || null, text: clipName(q, m, i) });
      const play = h("button", { type: "button", class: "bench-play", "aria-pressed": "false",
        "aria-label": "Play " + name.textContent }, h("span", { class: "icon", "aria-hidden": "true", text: "▶" }));
      const seekBar = h("input", { type: "range", min: "0", max: "1000", step: "1", value: "0", class: "bench-seek",
        "aria-label": "Position in " + name.textContent, "aria-valuetext": "0:00" });
      const time = h("span", { class: "bench-time", text: "0:00 / –" });
      const idx = clips.length;
      const sync = () => {
        const dur = audio.duration;
        seekBar.value = String(isFinite(dur) && dur ? Math.round((audio.currentTime / dur) * 1000) : 0);
        seekBar.setAttribute("aria-valuetext", fmtD(audio.currentTime) + " of " + fmtD(dur));
        time.textContent = fmtD(audio.currentTime) + " / " + fmtD(dur);
      };
      const state = () => {
        const on = !audio.paused;
        play.setAttribute("aria-pressed", String(on));
        play.setAttribute("aria-label", (on ? "Pause " : "Play ") + name.textContent);
        play.firstChild.textContent = on ? "❚❚" : "▶";
        row.classList.toggle("playing", on);
        if (on) S.bench.active = idx;
      };
      audio.addEventListener("loadedmetadata", sync);
      audio.addEventListener("timeupdate", sync);
      ["play", "pause", "ended"].forEach((ev) => audio.addEventListener(ev, state));
      play.addEventListener("click", () => { S.bench.active = idx; toggle(audio); });
      seekBar.addEventListener("input", () => {
        if (isFinite(audio.duration)) audio.currentTime = (seekBar.value / 1000) * audio.duration;
        S.bench.active = idx;
      });
      const row = h("div", { class: "bench-row", "data-clip": String(idx) },
        h("span", { class: "bench-n", "aria-hidden": "true", text: idx < 9 ? "⇧" + (idx + 1) : "" }), play,
        h("div", { class: "bench-body" }, h("p", { class: "bench-head" }, name, time),
          m.caption ? h("p", { class: "bench-cap", text: m.caption }) : null,
          m.text ? h("blockquote", { class: "bench-text" }, h("span", { class: "visually-hidden", text: "Line spoken: " }), m.text) : null,
          seekBar,
          mediaOption(q, m, i) ? pickButton(q, mediaOption(q, m, i), clipName(q, m, i)) : null), audio);
      clips.push({ audio, row });
      region.append(row);
    });
    if (clips.length > 1) {
      region.append(h("div", { class: "bench-tools" },
        h("button", { type: "button", class: "btn small", onclick: () => abSwitch() }, "Switch to the next clip at the same point ", h("kbd", { text: "b" })),
        h("span", { class: "hint", text: "Only one clip plays at a time. Shift+1 to Shift+" + Math.min(9, clips.length) + " play a clip." })));
    }
    return region;
  }
  function benchPlay(i) {
    const c = S.bench && S.bench.clips[i];
    if (!c) return;
    S.bench.active = i;
    toggle(c.audio);
  }
  // A/B: the next clip starts at the same fraction of its length the current one had reached.
  function abSwitch() {
    const b = S.bench;
    if (!b || b.clips.length < 2) return;
    const cur = b.clips[b.active].audio;
    const frac = isFinite(cur.duration) && cur.duration ? cur.currentTime / cur.duration : 0;
    cur.pause();
    b.active = (b.active + 1) % b.clips.length;
    const nx = b.clips[b.active].audio;
    if (isFinite(nx.duration)) nx.currentTime = frac * nx.duration;
    toggle(nx);
    b.clips[b.active].row.querySelector(".bench-play").focus();
  }
  // Audio on an option: a small play button beside it (a button inside a label does not pick the option).
  function optionSound(q, o, m) {
    if (m.missing) return h("span", { class: "missing", text: "Missing file: " + m.missing });
    const audio = h("audio", { preload: "none", src: m.url });
    const btn = h("button", { type: "button", class: "btn small opt-play", "aria-pressed": "false",
      "aria-label": "Play the sample for this option" + (m.label ? ": " + m.label : "") }, "▶ Play");
    const state = () => { btn.setAttribute("aria-pressed", String(!audio.paused)); btn.firstChild.textContent = audio.paused ? "▶ Play" : "❚❚ Pause"; };
    ["play", "pause", "ended"].forEach((ev) => audio.addEventListener(ev, state));
    btn.addEventListener("click", (e) => { e.preventDefault(); toggle(audio); });
    return h("span", { class: "opt-sound" }, btn, m.text ? h("span", { class: "cons", text: "“" + m.text + "”" }) : null, audio);
  }

  function questionMedia(q) {
    const items = q.media || [];
    if (items.length && (q.media_layout === "listen" ||
      (!q.media_layout || q.media_layout === "auto") && items.every((m) => m.type === "audio" || (m.missing && !m.type)))) {
      return listenBench(q);
    }
    const imagesOnly = items.every((m) => m.type === "image");
    const gallery = q.media_layout !== "grid" && imagesOnly && items.length > 1 &&
      (q.media_layout === "gallery" || (!q.media_layout || q.media_layout === "auto") && items.length >= 3);
    const sides = sidePicks(q);
    if (!gallery) return h("div", { class: q.media_layout === "grid" ? "media media-grid" : "media" }, items.map((m, i) => sides ? sideClickable(mediaEl(m, i === 0), q, sides, m) : pickable(mediaEl(m, i === 0), q, mediaOption(q, m, i), m)),
      sides ? h("div", { class: "side-picks" }, sides.map(([side, oid]) => pickButton(q, oid, side === "left" ? "the left take" : "the right take"))) : null,
      items.length === 1 && imagesOnly && items[0].url && !items[0].missing
        ? h("a", { class: "link", href: items[0].url, target: "_blank", rel: "noopener noreferrer",
          text: "Open full-size image" }) : null);
    const region = h("section", { class: "media gallery", tabindex: "0", role: "region",
      "aria-roledescription": "carousel", "aria-label": "Review cases" });
    const slide = h("div", { class: "gallery-slide", role: "group", "aria-roledescription": "slide" });
    const count = h("p", { class: "gallery-count", role: "status", "aria-live": "polite", "aria-atomic": "true" });
    const select = h("select", { id: "gallery-case", class: "gallery-select",
      "aria-label": "Go to case", onchange: () => show(+select.value) },
      items.map((m, i) => h("option", { value: i, text: "Case " + (i + 1) +
        (m.label || m.caption ? ": " + (m.label || m.caption).replace(/^case\s+\d+\s*:\s*/i, "").slice(0, 90) : "") })));
    const previous = h("button", { type: "button", class: "btn", text: "Previous case",
      onclick: () => show(S.mediaIndex[q.id] - 1) });
    const next = h("button", { type: "button", class: "btn", text: "Next case",
      onclick: () => show(S.mediaIndex[q.id] + 1) });
    const original = h("a", { class: "link", target: "_blank", rel: "noopener noreferrer",
      text: "Open full-size image" });
    function show(index) {
      const focused = document.activeElement;
      index = Math.max(0, Math.min(index, items.length - 1));
      S.mediaIndex[q.id] = index;
      slide.replaceChildren(pickable(mediaEl(items[index], true), q, items[index].option ? mediaOption(q, items[index], index) : null, items[index]));
      slide.setAttribute("aria-label", "Case " + (index + 1) + " of " + items.length);
      count.textContent = "Case " + (index + 1) + " of " + items.length;
      select.value = String(index);
      previous.disabled = index === 0;
      next.disabled = index === items.length - 1;
      if (focused === previous && previous.disabled || focused === next && next.disabled) {
        region.focus({ preventScroll: true });
      }
      original.hidden = !items[index].url || !!items[index].missing;
      if (!original.hidden) original.href = items[index].url;
    }
    region.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "SELECT") return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      e.stopPropagation();
      show(S.mediaIndex[q.id] + (e.key === "ArrowRight" ? 1 : -1));
    });
    region.append(h("div", { class: "gallery-controls" }, previous, select, next),
      count, slide, original);
    show(S.mediaIndex[q.id] || 0);
    return region;
  }

  function inlineMd(text) {
    const out = [];
    const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\))/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      out.push(text.slice(last, m.index));
      if (m[2]) out.push(h("strong", { text: m[2] }));
      else if (m[3]) out.push(h("em", { text: m[3] }));
      else if (m[4]) out.push(h("code", { text: m[4] }));
      else out.push(h("a", { href: m[6], target: "_blank", rel: "noopener noreferrer", text: m[5] }));
      last = re.lastIndex;
    }
    out.push(text.slice(last));
    return out;
  }
  function md(text) {
    const out = [];
    for (const block of String(text || "").split(/\n\s*\n/)) {
      const lines = block.split("\n").filter((l) => l.trim());
      if (!lines.length) continue;
      if (lines.every((l) => /^\s*[-*] /.test(l))) out.push(h("ul", null, lines.map((l) => h("li", null, inlineMd(l.replace(/^\s*[-*] /, ""))))));
      else if (lines.every((l) => /^\s*\d+\. /.test(l))) out.push(h("ol", null, lines.map((l) => h("li", null, inlineMd(l.replace(/^\s*\d+\. /, ""))))));
      else if (/^#{1,3} /.test(lines[0]) && lines.length === 1) out.push(h("h3", null, inlineMd(lines[0].replace(/^#+ /, ""))));
      else out.push(h("p", null, inlineMd(lines.join(" "))));
    }
    return out;
  }
  function table(cols, rows, caption) {
    return h("table", null, caption ? h("caption", { text: caption }) : null,
      h("thead", null, h("tr", null, cols.map((c) => h("th", { scope: "col", text: c })))),
      h("tbody", null, (rows || []).map((r) => h("tr", null, r.map((c) => h("td", { text: c == null ? "" : String(c) }))))));
  }
  function blockEls(blocks) {
    return blocks.map((b) => {
      switch (b.type) {
        case "text": return h("div", null, md(b.text));
        case "image": case "chart": return mediaEl(Object.assign({}, b, { type: "image" }));
        case "video": case "audio": return mediaEl(b);
        case "table": return table(b.columns || [], b.rows, b.caption);
        case "options_compared": return table(["Option", "For", "Against", "What happens"],
          (b.rows || []).map((r) => [r.option, r.pros, r.cons, r.consequence]), b.caption);
        case "facts": return h("dl", { class: "facts" }, (b.items || []).map((f) => [h("dt", { text: f.label }), h("dd", { text: f.value })]));
        default: return null;
      }
    });
  }
  function onePager(blocks, qid, background) {
    const kids = [background ? h("div", { class: "background" }, md(background)) : null].concat(blockEls(blocks || []));
    return h("details", { class: "onepager", open: !!S.backgroundOpen[qid],
      ontoggle: (e) => { S.backgroundOpen[qid] = e.currentTarget.open; } },
      h("summary", { text: "Background" }), kids);
  }

  function refRow(r) {
    const where = r.path ? r.path + (r.line ? ":" + r.line : "") : r.url;
    const copy = h("button", { type: "button", class: "btn small", text: r.path ? "Copy path" : "Copy link", onclick: async () => {
      const ok = await copyText(where);
      toast(ok ? "Copied " + where : "Could not copy; your browser blocked the clipboard.", !ok);
    } });
    const open = r.path && r.exists ? h("button", { type: "button", class: "btn small", text: "Open folder", onclick: async () => {
      const res = await fetch(BASE + "/api/open-ref", { method: "POST", headers: { "Content-Type": "application/json", "X-Ask-Token": TOKEN }, body: JSON.stringify({ path: r.path }) }).catch(() => null);
      toast(res && res.ok ? "Opened the folder on this computer." : "Could not open the folder; copy the path instead.", !(res && res.ok));
    } }) : null;
    return h("li", null,
      h("div", { class: "ref-head" }, r.url ? h("a", { href: r.url, target: "_blank", rel: "noopener noreferrer", text: r.label }) : h("strong", { text: r.label }),
        r.path && !r.exists ? h("span", { class: "tag warn", text: "not found here" }) : null),
      r.path ? h("code", { class: "ref-path", text: where }) : null,
      r.note ? h("p", { class: "ref-note" }, inlineMd(r.note)) : null,
      h("div", { class: "ref-actions" }, open, copy));
  }
  function refsSection(q) {
    const refs = (q.refs || []).concat(S.refs);
    if (!refs.length) return null;
    return h("section", { class: "refs", "aria-labelledby": "refs-h" }, h("h2", { id: "refs-h", text: "Source and links" }), h("ul", null, refs.map(refRow)));
  }
  // Question tab plus the question's and the set's own; every panel stays in the page so drafts and clips survive a switch.
  function withTabs(art, q, body) {
    const extra = (q.tabs || []).concat(S.tabs);
    S.tabOff = false;
    if (!extra.length) { art.append(...body); return; }
    let active = Math.min(S.tabOpen[q.id] || 0, extra.length);
    const labels = ["Question"].concat(extra.map((t) => t.label));
    const panels = [h("div", { role: "tabpanel", id: "tab-p0", "aria-labelledby": "tab-b0" }, body)].concat(
      extra.map((t, i) => h("div", { role: "tabpanel", class: "tab-panel", tabindex: "0", id: "tab-p" + (i + 1), "aria-labelledby": "tab-b" + (i + 1) }, blockEls(t.blocks))));
    const pick = (i, focus) => {
      active = i;
      S.tabOpen[q.id] = i;
      S.tabOff = i !== 0;
      btns.forEach((b, n) => { b.setAttribute("aria-selected", String(n === i)); b.tabIndex = n === i ? 0 : -1; });
      panels.forEach((p, n) => {
        p.hidden = n !== i;
        if (n !== i) p.querySelectorAll("video, audio").forEach((m) => m.pause());
      });
      if (focus) btns[i].focus();
    };
    const btns = labels.map((t, i) => h("button", { type: "button", role: "tab", class: "tab", id: "tab-b" + i, "aria-controls": "tab-p" + i, text: t, onclick: () => pick(i) }));
    const bar = h("div", { role: "tablist", class: "tabs", "aria-label": "Question and background" }, btns);
    bar.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault(); e.stopPropagation();
      pick((active + (e.key === "ArrowRight" ? 1 : labels.length - 1)) % labels.length, true);
    });
    art.append(bar, ...panels);
    pick(active);
  }

  function renderQuestion(q) {
    if (!q) { S.view = "finish"; return renderFinish(); }
    const a = S.answers[q.id] || {};
    const editing = !!S.editing[q.id];
    S.bench = null;
    let art = h("article", { class: "q", "data-q": q.id });
    // Reading order: where this is (project, set), what is asked, why it matters, what decides it, then the answer.
    const where = [S.project && S.project.name, S.set && S.set.title].filter(Boolean).join(" · ");
    if (where) art.append(h("p", { class: "context-line", text: where }));
    const caption = S.study ? [q.topic, q.title].filter(Boolean).join(" · ") + (q.bonus ? " · bonus" : "") : q.title;
    art.append(h("p", { class: "caption" }, caption,
      !S.study && q.reversible === false ? h("span", { class: "tag warn", text: "hard to undo" }) : null,
      q.updated ? h("span", { class: "when" }, window.askTime.el(q.updated, q.updated !== q.created ? "updated " : "asked ")) : null),
    h("h1", { tabindex: "-1", id: "q-h" }, q.question));
    const outer = art;  // the heading stays above the tabs; everything below belongs to the Question tab
    art = h("div");
    if (q.hint) art.append(h("p", { class: "hint", text: q.hint }));
    if (q.why) art.append(h("section", { class: "why", "aria-labelledby": "why-h" }, h("h2", { id: "why-h", text: "Why this matters" }), h("p", { text: q.why })));
    if (q.background || (q.one_pager || []).length) art.append(onePager(q.one_pager, q.id, q.background));
    const refs = refsSection(q);
    if (refs) art.append(refs);
    if ((q.look_for || []).length) {
      const items = q.look_for.map((t) => {
        const times = [...t.matchAll(/(\d+(?:\.\d+)?)\s*s\b/g)].map((m) => parseFloat(m[1]));
        S.lookTimes.push(...times);
        return h("li", null, t, times.map((x) => h("button", { type: "button", class: "btn small", text: "Play from " + fmtT(x), onclick: () => seek(x, true) })));
      });
      art.append(h("section", { class: "look", "aria-labelledby": "look-h" }, h("h2", { id: "look-h", text: (q.media || []).length && q.media.every((m) => m.type === "audio") ? "What to listen for" : "What to look for" }), h("ul", null, items)));
      S.lookTimes.sort((x, y) => x - y);
    }
    if ((q.media || []).length && q.kind !== "pixels") art.append(questionMedia(q));
    const earlier = earlierBox(q);
    if (earlier) art.append(earlier);
    if (!editing) {
      art.append(h("div", { class: "readonly" }, h("span", { text: "You answered: " + answerText(q) }),
        h("button", { type: "button", class: "btn small", text: "Change", onclick: () => { S.editing[q.id] = true; render(false); $("#ans input, #ans textarea, #ans button", main)?.focus(); } })));
    }
    art.append(answerArea(q, a, editing));
    if (!S.study) art.append(guessArea(q, a), noteArea(q, a, editing));
    art.append(h("div", { id: "leave-prompt" }));
    withTabs(outer, q, [...art.childNodes]);
    main.replaceChildren(outer);
    markPicks(q);
  }

  function optRow(type, name, value, label, sub, checked, n, extra) {
    const input = h("input", { type, name, value, checked });
    if (n <= 9) S.keyInputs.push(input);
    return h("label", { class: "opt" + (extra ? " extra" : ""), "data-oid": value },
      input, h("span", { class: "key", "aria-hidden": "true", text: n <= 9 ? String(n) : "" }),
      h("span", { class: "txt" }, h("span", { class: "label", text: label }), sub ? h("span", { class: "cons", text: sub }) : null));
  }

  function answerArea(q, a, editing) {
    const fs = h("fieldset", { id: "ans", disabled: !editing }, h("legend", { text: q.kind === "rank" ? "Your order" : q.kind === "multi" ? "Your answer (check all that apply)" : "Your answer" }));
    const name = "ans-" + q.id;
    let n = 1;
    if (q.kind === "rank") {
      const order = (a.order && a.order.length ? a.order : q.options.map((o) => o.id)).slice();
      const ol = h("ol", { class: "rank" });
      const draw = () => ol.replaceChildren(...order.map((oid, i) => h("li", null,
        h("span", { class: "pos", text: i + 1 + "." }), h("span", { class: "label", text: optLabel(q, oid) }),
        h("button", { type: "button", class: "btn small", "aria-label": "Move " + optLabel(q, oid) + " up", disabled: i === 0, text: "Up", onclick: () => move(i, -1) }),
        h("button", { type: "button", class: "btn small", "aria-label": "Move " + optLabel(q, oid) + " down", disabled: i === order.length - 1, text: "Down", onclick: () => move(i, 1) }))));
      const move = (i, d) => {
        [order[i], order[i + d]] = [order[i + d], order[i]];
        draw();
        if ((draft(q.id).order || []).length) { draft(q.id).order = order.slice(); changed(q.id, true); }
        ol.querySelectorAll("li")[i + d].querySelector(d < 0 ? "button" : "button:last-child").focus();
      };
      draw();
      const useBtn = h("button", { type: "button", class: "btn primary", text: (a.order || []).length ? "Order saved" : "Use this order", onclick: () => {
        const d = draft(q.id); d.order = order.slice(); d.choice = null;
        useBtn.textContent = "Order saved"; ex.clear(); picked(q); changed(q.id, true);
      } });
      const ex = extraMenu(q, a, ["unsure", ...SKIPS], (d, v) => { if (v) { d.order = []; useBtn.textContent = "Use this order"; } });
      fs.append(ol, h("div", { class: "rank-actions" }, useBtn, ex.el));
      return fs;
    }
    if (q.kind === "pixels") return pixelsArea(q, a, fs);
    if (q.kind === "paint") return paintArea(q, a, fs);
    if (q.kind === "text") {
      const ta = h("textarea", { id: "ans-text", rows: "4" });
      ta.value = a.text || "";
      ta.addEventListener("input", () => { const d = draft(q.id); d.text = ta.value; if (ta.value.trim() && d.choice) { d.choice = null; ex.clear(); } changed(q.id); });
      const ex = extraMenu(q, a, ["unsure", ...SKIPS], () => {});
      fs.append(h("div", { class: "answer-text" }, h("label", { for: "ans-text", class: "visually-hidden", text: "Your answer" }), ta));
      if (!S.study) fs.append(ex.el);
      return fs;
    }
    const multi = q.kind === "multi";
    const reveal = done(q);
    const box = h("div", { class: "opts" + (q.kind === "scale" ? " scale" : "") });
    const chosen = multi ? a.choices || [] : [a.choice];
    for (const o of q.options) {
      const row = optRow(multi ? "checkbox" : "radio", name, o.id, shownLabel(q, o.id, reveal), o.consequence, chosen.includes(o.id), n++);
      if ((o.media || []).length) row.querySelector(".txt").append(...o.media.map((m) => (m.type === "audio" ? optionSound(q, o, m) : mediaEl(m))));
      box.append(row);
    }
    let menu = null;
    if (!S.study) {  // a quiz has no "not sure" or "something else": the review teaches what was missed
      menu = extraMenu(q, a, EXTRA_IDS, (d, v) => {
        if (multi) { d.choices = v === "other" ? ["other"] : []; if (v === "other") d.choice = null; }
        box.querySelectorAll("input").forEach((i) => (i.checked = false));
      });
    }
    box.addEventListener("change", (e) => {
      const d = draft(q.id);
      if (multi) { d.choices = [...box.querySelectorAll("input:checked")].map((i) => i.value); d.choice = null; }
      else d.choice = e.target.value;
      menu?.clear();
      picked(q);
      changed(q.id, true);
    });
    fs.append(box);
    if (menu) fs.append(menu.el);
    return fs;
  }
  // ------------------------------------------------------------ editor view: zoom where clicked, pan, pinch, fit, keys
  // Shared by the pixels and paint editors. st: { zoom(), setZoom(z), size() -> [W, H], cancel(), undo(), redo(), key(k) }.
  // Capture listeners on the canvas run before the editor's own, so a pan, zoom or pinch never paints.
  const NAV_HINT = "Pinch or Ctrl+wheel zooms where you point; two fingers, Space+drag or the hand pans.";
  function pxGrid(ctx, W, H, z) {
    ctx.strokeStyle = "rgba(128,128,128,.35)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= W; x++) { ctx.moveTo(x * z + 0.5, 0); ctx.lineTo(x * z + 0.5, H * z); }
    for (let y = 0; y <= H; y++) { ctx.moveTo(0, y * z + 0.5); ctx.lineTo(W * z, y * z + 0.5); }
    ctx.stroke();
  }
  function pxAt(canvas, e, W, H) {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H);
    return x >= 0 && y >= 0 && x < W && y < H ? [x, y] : null;
  }
  const zStep = (z, d) => d > 0 ? Math.min(64, z + (z >= 8 ? 2 : 1)) : Math.max(1, z - (z > 8 ? 2 : 1));
  function editorView(fs, wrap, canvas, st) {
    const nav = { mode: "draw" }, pts = new Map();
    let pan = null, pinch = null, space = false, over = false;
    const cursor = h("div", { class: "px-cursor", hidden: true });
    wrap.append(cursor);
    function zoomAt(z, cx, cy) {
      const old = st.zoom(), [W, H] = st.size();
      z = Math.max(1, Math.min(64, Math.round(z)));
      if (!W || z === old) return;
      const r = canvas.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      const ox = wr.left + wrap.clientLeft, oy = wr.top + wrap.clientTop;
      if (cx == null) { cx = ox + wrap.clientWidth / 2; cy = oy + wrap.clientHeight / 2; }
      const fx = Math.max(0, Math.min(W, (cx - r.left) / old)), fy = Math.max(0, Math.min(H, (cy - r.top) / old));
      st.setZoom(z);
      wrap.scrollLeft = fx * z - (cx - ox); wrap.scrollTop = fy * z - (cy - oy);
    }
    nav.zoomAt = zoomAt;
    nav.step = (d, cx, cy) => zoomAt(zStep(st.zoom(), d), cx, cy);
    nav.fit = () => {
      const [W, H] = st.size();
      if (!W) return;
      const vh = Math.min(window.innerHeight * 0.75, 960);
      zoomAt(Math.max(1, Math.min(64, Math.floor(Math.min(wrap.clientWidth / W, vh / H)))));
      wrap.scrollLeft = wrap.scrollTop = 0;
    };
    // Outline of the brush under the pointer, so a 1 px brush at low zoom shows where it lands.
    nav.hover = (p, n) => {
      if (!p || !n) { cursor.hidden = true; return; }
      const z = st.zoom(), off = Math.floor((n - 1) / 2);
      Object.assign(cursor.style, { left: (p[0] - off) * z + "px", top: (p[1] - off) * z + "px", width: n * z + "px", height: n * z + "px" });
      cursor.hidden = false;
    };
    const mid = () => { const v = [...pts.values()]; return [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2, Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) || 1]; };
    const stop = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
    canvas.addEventListener("pointerdown", (e) => {
      if (fs.disabled) return;
      if (e.pointerType === "touch") {
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size >= 2) {  // a second finger: undo the stroke the first one began, then pinch and pan
          st.cancel(); pan = null; cursor.hidden = true;
          const [x, y, d] = mid();
          pinch = { x, y, d, z: st.zoom() };
          stop(e); return;
        }
      }
      if (nav.mode === "pan" || space || e.button === 1) {
        canvas.setPointerCapture(e.pointerId);
        pan = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop };
        canvas.classList.add("panning"); stop(e);
      } else if (nav.mode === "zoom") {
        nav.step(e.button === 2 || e.shiftKey || e.altKey ? -1 : 1, e.clientX, e.clientY); stop(e);
      }
    }, true);
    canvas.addEventListener("pointermove", (e) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && pts.size >= 2) {
        const [x, y, d] = mid();
        zoomAt(pinch.z * d / pinch.d, x, y);
        wrap.scrollLeft -= x - pinch.x; wrap.scrollTop -= y - pinch.y;
        pinch.x = x; pinch.y = y; stop(e);
      } else if (pinch) stop(e);
      else if (pan) { wrap.scrollLeft = pan.l - (e.clientX - pan.x); wrap.scrollTop = pan.t - (e.clientY - pan.y); stop(e); }
    }, true);
    const up = (e) => {
      pts.delete(e.pointerId);
      if (pinch) { if (!pts.size) pinch = null; stop(e); }
      else if (pan) { pan = null; canvas.classList.remove("panning"); stop(e); }
    };
    canvas.addEventListener("pointerup", up, true);
    canvas.addEventListener("pointercancel", up, true);
    canvas.addEventListener("pointerenter", () => { over = true; });
    canvas.addEventListener("pointerleave", () => { over = false; cursor.hidden = true; });
    wrap.addEventListener("wheel", (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;  // plain wheel scrolls; Ctrl+wheel (and trackpad pinch) zooms at the pointer
      e.preventDefault();
      nav.step(e.deltaY < 0 ? 1 : -1, e.clientX, e.clientY);
    }, { passive: false });
    const live = () => document.body.contains(canvas) && !fs.disabled;
    document.addEventListener("keydown", (e) => {
      if (!live() || typing() || ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName) && document.activeElement.type !== "radio") return;
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      let ok = true;
      if (mod && k === "z") e.shiftKey ? st.redo() : st.undo();
      else if (mod && k === "y") st.redo();
      else if (mod || e.altKey) ok = false;
      else if (k === " " && over) { space = true; canvas.classList.add("pan-ready"); }
      else if (k === "=" || k === "+") nav.step(1);
      else if (k === "-") nav.step(-1);
      else if (k === "0" || k === "f") nav.fit();
      else if (k === "h" || k === "z") nav.set(k === "h" ? "pan" : "zoom");
      else ok = st.key(k);
      if (ok) stop(e);
    }, true);
    document.addEventListener("keyup", (e) => { if (e.key === " ") { space = false; canvas.classList.remove("pan-ready"); } });
    // Hand and zoom sit beside the editor's own tools as radios; nav.set(mode) checks the matching one.
    nav.radios = (name) => [["pan", "hand", "Pan: drag to move around (H, Space+drag, two fingers)"],
      ["zoom", "zin", "Zoom: click to zoom in there, Shift or right-click to zoom out (Z, pinch, Ctrl+wheel)"]].map(([id, ic, label]) =>
      h("label", { class: "px-tool icon-tool", title: label },
        h("input", { type: "radio", name, value: id, "aria-label": label, onchange: () => { nav.mode = id; canvas.dataset.mode = id; } }), icon(ic)));
    nav.set = (mode) => {
      const r = fs.querySelector("input[type=radio][value='" + mode + "']");
      if (r) { r.checked = true; r.dispatchEvent(new Event("change")); }
    };
    nav.draw = () => { nav.mode = "draw"; canvas.dataset.mode = "draw"; };
    return nav;
  }
  // ------------------------------------------------------------ pixels: point at exact pixels of one image
  const PX_COLORS = ["#33aaff", "#ff4433", "#33cc66", "#ffaa00", "#aa66ff", "#ff66cc"];
  function pxText(q, px) {
    const parts = Object.entries(px || {}).filter(([, v]) => v.length).map(([b, v]) => optLabel(q, b) + ": " + v.length);
    return parts.length ? pxCount(px) + " pixels marked (" + parts.join(", ") + ")" : "";
  }
  function pixelsArea(q, a, fs) {
    const m = (q.media || [])[0] || {};
    const brushes = q.options || [];
    const color = (b) => b.color || PX_COLORS[brushes.indexOf(b) % PX_COLORS.length];
    const marks = new Map();  // "x,y" -> brush id; one brush per pixel
    for (const [b, pts] of Object.entries(a.pixels || {})) for (const [x, y] of pts) marks.set(x + "," + y, b);
    const undo = [], redo = [];
    let tool = brushes[0] ? brushes[0].id : null, size = 1, W = 0, H = 0, zoom = q.scale || 0, stroke = null, regionsOn = true;
    // Layered mode: the canvas is base with top over it, and reveal/fill brushes show the fixed result per pixel.
    const lay = q.layers && q.layers.base && q.layers.top ? q.layers : null;
    let showMarks = true, holding = false, view = "fixed", baseD = null, compD = null, srcD = null;
    let mode = "paint", tol = 24, rectA = null, rectB = null;  // paint | rect | wand
    const work = document.createElement("canvas");
    const canvas = h("canvas", { class: "px-canvas", "aria-label": "Image to mark: " + (m.alt || m.src || "") });
    const ctx = canvas.getContext("2d");
    const img = new Image();
    const coord = h("span", { class: "px-coord", "aria-live": "off", text: "Point at a pixel" });
    const count = h("span", { class: "px-count" });
    const zoomLabel = h("span", { class: "px-zoom" });
    const wrap = h("div", { class: "px-wrap" }, canvas);
    const restore = (m2) => { marks.clear(); for (const [k, v] of m2) marks.set(k, v); };
    const hist = (from, to) => { if (!from.length) return; to.push(new Map(marks)); restore(from.pop()); draw(); sync(); };
    const nav = editorView(fs, wrap, canvas, {
      zoom: () => zoom, setZoom: (z) => { zoom = z; draw(); }, size: () => [W, H],
      cancel: () => { if (!stroke) return; restore(stroke.before); stroke = null; rectA = rectB = null; draw(); },
      undo: () => hist(undo, redo), redo: () => hist(redo, undo),
      key: (k) => {
        const m2 = { b: "paint", r: "rect", w: "wand" }[k];
        if (m2) { modeSel.value = m2; modeSel.dispatchEvent(new Event("change")); nav.draw(); tools.querySelector("input[value='" + tool + "']").checked = true; return true; }
        if (k === "e") { nav.set("erase"); return true; }
        if (k === "x") { showMarks = !showMarks; draw(); return !!lay; }
        return false;
      },
    });
    const sync = () => {
      const px = {};
      for (const [k, b] of marks) (px[b] = px[b] || []).push(k.split(",").map(Number));
      const d = draft(q.id);
      d.pixels = px;
      if (marks.size && d.choice === "unsure") { d.choice = null; unsure.checked = false; }
      count.textContent = pxText(q, px) || "No pixels marked";
      picked(q);
      changed(q.id);
    };
    function draw() {
      if (!W) return;
      const z = zoom;
      canvas.width = W * z; canvas.height = H * z;
      ctx.imageSmoothingEnabled = false;
      const v = holding ? "original" : view, plain = v !== "fixed";
      if (compD && v === "bare") {
        work.getContext("2d").putImageData(baseD, 0, 0);
        ctx.drawImage(work, 0, 0, W * z, H * z);
      } else if (compD) {
        const out = new ImageData(new Uint8ClampedArray(compD.data), W, H);
        if (!plain) for (const [k, b] of marks) {
          const br = brushes.find((o) => o.id === b) || {};
          const [x, y] = k.split(",").map(Number), i = (y * W + x) * 4;
          if (br.effect === "reveal") out.data.set(baseD.data.subarray(i, i + 4), i);
          else if (br.effect === "fill") out.data.set(rgb(br.fill || "#fff"), i);
        }
        work.getContext("2d").putImageData(out, 0, 0);
        ctx.drawImage(work, 0, 0, W * z, H * z);
      } else ctx.drawImage(img, 0, 0, W * z, H * z);
      if (!plain) for (const [k, b] of marks) {
        const [x, y] = k.split(",").map(Number);
        const br = brushes.find((o) => o.id === b);
        const tint = !br || !br.effect || br.effect === "tint";
        if (!tint && !showMarks) continue;
        ctx.fillStyle = br ? color(br) : "#ff00ff";
        if (tint) { ctx.globalAlpha = 0.6; ctx.fillRect(x * z, y * z, z, z); ctx.globalAlpha = 1; }
        else ctx.fillRect(x * z, y * z, Math.max(1, z >> 2), Math.max(1, z >> 2));  // corner dot keeps the mark findable
      }
      if (rectA && rectB) {
        const x0 = Math.min(rectA[0], rectB[0]), y0 = Math.min(rectA[1], rectB[1]);
        const w = Math.abs(rectA[0] - rectB[0]) + 1, hh = Math.abs(rectA[1] - rectB[1]) + 1;
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.strokeRect(x0 * z + 0.5, y0 * z + 0.5, w * z - 1, hh * z - 1); ctx.setLineDash([]);
      }
      if (q.grid && z >= 6) pxGrid(ctx, W, H, z);
      if (regionsOn) for (const r of q.regions || []) {
        ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.setLineDash([4, 3]); ctx.lineWidth = 1;
        ctx.strokeRect(r.x * z + 0.5, r.y * z + 0.5, r.w * z - 1, r.h * z - 1); ctx.setLineDash([]);
      }
      canvas.style.width = W * z + "px"; canvas.style.height = H * z + "px";
      zoomLabel.textContent = z + "x";
    }
    const at = (e) => pxAt(canvas, e, W, H);
    function regionAt(x, y) { return (q.regions || []).find((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h); }
    function paint(p, erase) {
      if (!p) return;
      const off = Math.floor((size - 1) / 2);
      for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) {
        const x = p[0] - off + dx, y = p[1] - off + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if (erase || tool === "erase") marks.delete(x + "," + y); else marks.set(x + "," + y, tool);
      }
      draw();
    }
    function setPx(x, y, erase) { if (erase || tool === "erase") marks.delete(x + "," + y); else marks.set(x + "," + y, tool); }
    function fillRect(a, b, erase) {
      for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++)
        for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) setPx(x, y, erase);
    }
    // Magic wand: contiguous pixels whose colour is within tol of the clicked one, kept inside the clicked region.
    function wand(p, erase) {
      const d = (view === "bare" ? baseD : compD) || srcD;
      if (!d) return;
      const r = regionAt(p[0], p[1]) || { x: 0, y: 0, w: W, h: H };
      const i0 = (p[1] * W + p[0]) * 4, c0 = [0, 1, 2, 3].map((k) => d.data[i0 + k]);
      const seen = new Uint8Array(W * H), st = [p[0], p[1]];
      while (st.length) {
        const y = st.pop(), x = st.pop();
        if (x < r.x || y < r.y || x >= r.x + r.w || y >= r.y + r.h) continue;
        const j = y * W + x;
        if (seen[j]) continue; seen[j] = 1;
        let dist = 0; for (let k = 0; k < 4; k++) dist = Math.max(dist, Math.abs(d.data[j * 4 + k] - c0[k]));
        if (dist > tol) continue;
        setPx(x, y, erase);
        st.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
      }
    }
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointerdown", (e) => {
      if (fs.disabled || !W) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      stroke = { erase: e.button === 2, before: new Map(marks) };
      const p = at(e);
      if (mode === "rect") { rectA = rectB = p; draw(); }
      else if (mode === "wand") { if (p) wand(p, stroke.erase); draw(); }
      else paint(p, stroke.erase);
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = at(e);
      if (p) {
        const r = regionAt(p[0], p[1]);
        coord.textContent = "x " + p[0] + ", y " + p[1] + (r ? " · " + r.label + " (" + (p[0] - r.x) + ", " + (p[1] - r.y) + ")" : "");
      }
      nav.hover(e.pointerType === "touch" || nav.mode !== "draw" ? null : p, mode === "paint" ? size : 1);
      if (stroke && mode === "rect") { if (p && rectA) { rectB = p; draw(); } }
      else if (stroke && mode === "paint") paint(p, stroke.erase);
    });
    const end = () => {
      if (!stroke) return;
      if (mode === "rect" && rectA && rectB) fillRect(rectA, rectB, stroke.erase);
      rectA = rectB = null; draw();
      undo.push(stroke.before); redo.length = 0; if (undo.length > 100) undo.shift();
      stroke = null; sync();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    function rgb(hex) {
      let v = hex.slice(1); if (v.length === 3) v = [...v].map((c) => c + c).join("");
      return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)).concat(255);
    }
    img.addEventListener("load", async () => {
      W = img.naturalWidth; H = img.naturalHeight;
      if (lay) {
        const top = new Image();
        top.src = lay.top.url;
        try { await top.decode(); } catch (e) { coord.textContent = "The top layer did not load."; }
        work.width = W; work.height = H;
        const c = work.getContext("2d", { willReadFrequently: true });
        c.drawImage(img, 0, 0); baseD = c.getImageData(0, 0, W, H);
        c.drawImage(top, 0, 0); compD = c.getImageData(0, 0, W, H);
      } else {
        work.width = W; work.height = H;
        const c = work.getContext("2d", { willReadFrequently: true });
        c.drawImage(img, 0, 0); srcD = c.getImageData(0, 0, W, H);
      }
      if (!zoom) zoom = Math.max(1, Math.min(32, Math.floor(Math.min(main.clientWidth || 640, 960) / W)));
      draw();
    });
    img.addEventListener("error", () => { coord.textContent = "The image did not load."; });
    const src = lay ? lay.base : m;
    if (src.url && !src.missing) img.src = src.url;
    const tools = h("div", { class: "px-tools", role: "radiogroup", "aria-label": "Brush" });
    const toolBtn = (id, label, col) => h("label", { class: "px-tool" },
      h("input", { type: "radio", name: "px-tool-" + q.id, value: id, checked: id === tool, onchange: () => { tool = id; nav.draw(); } }),
      col ? swatch(col) : null, h("span", { text: label }));
    function swatch(col) { const el = h("span", { class: "px-swatch" }); el.style.background = col; return el; }
    for (const b of brushes) tools.append(toolBtn(b.id, b.label, color(b)));
    tools.append(toolBtn("erase", "Eraser (E, or right-click)", null), ...nav.radios("px-tool-" + q.id));
    const sizeSel = h("select", { "aria-label": "Brush size", onchange: () => { size = +sizeSel.value; } },
      [1, 2, 3].map((n) => h("option", { value: n, text: n + " px" })));
    const modeSel = h("select", { "aria-label": "Selection tool", onchange: () => { mode = modeSel.value; tolL.hidden = mode !== "wand"; } },
      [["paint", "Brush (B)"], ["rect", "Rectangle (R)"], ["wand", "Magic wand (W)"]].map(([v, t]) => h("option", { value: v, text: t })));
    const tolIn = h("input", { type: "range", min: 0, max: 128, value: tol, "aria-label": "Magic wand tolerance",
      oninput: () => { tol = +tolIn.value; } });
    const tolL = h("label", { hidden: true }, "Tolerance ", tolIn);
    const viewSel = h("select", { "aria-label": "View", onchange: () => { view = viewSel.value; draw(); } },
      [["fixed", "With my fixes"], ["original", "Original (no fixes)"], ["bare", "Without snow"]].map(([v, t]) => h("option", { value: v, text: t })));
    const btn = (text, fn, label) => h("button", { type: "button", class: "btn small", text, "aria-label": label || text, onclick: fn });
    const bar = h("div", { class: "px-bar" },
      h("label", null, "Tool ", modeSel), tolL,
      h("label", null, "Size ", sizeSel),
      btn("Undo", () => hist(undo, redo), "Undo (Ctrl+Z)"), btn("Redo", () => hist(redo, undo), "Redo (Ctrl+Y)"),
      btn("Clear", () => { if (!marks.size) return; undo.push(new Map(marks)); redo.length = 0; marks.clear(); draw(); sync(); }),
      btn("-", () => nav.step(-1), "Zoom out"), zoomLabel,
      btn("+", () => nav.step(1), "Zoom in"), btn("Fit", () => nav.fit(), "Fit the image to the screen (F)"),
      lay ? h("label", null, Object.assign(h("input", { type: "checkbox", checked: true }), { onchange: (e) => { showMarks = e.target.checked; draw(); } }), " Show marks") : null,
      lay ? h("label", null, "View ", viewSel) : null,
      lay ? Object.assign(btn("Hold to compare", () => {}), { onpointerdown: () => { holding = true; draw(); },
        onpointerup: () => { holding = false; draw(); }, onpointerleave: () => { if (holding) { holding = false; draw(); } } }) : null,
      (q.regions || []).length ? btn("Regions", () => { regionsOn = !regionsOn; draw(); }, "Show or hide region outlines") : null);
    const ex = extraMenu(q, a, EXTRA_IDS, () => {});
    count.textContent = pxText(q, a.pixels) || "No pixels marked";
    fs.append(tools, bar, wrap, h("p", { class: "px-status" }, coord, " · ", count),
      h("p", { class: "px-hint", text: NAV_HINT }),
      ex.el);
    return fs;
  }

  // ------------------------------------------------------------ paint: edit the pixels of one image and save it
  const ICONS = {
    pencil: "M4 20l4-1L19 8l-3-3L5 16z", erase: "M9 20h11M4 15l9-9 6 6-6 6H8z", pick: "M15 3l6 6-3 3-6-6zM13 8l-8 8v3h3l8-8",
    fill: "M4 11l7-7 8 8-7 7zM4 11h15M20 15c0 2 1.5 3 1.5 4.5a1.5 1.5 0 0 1-3 0c0-1.5 1.5-2.5 1.5-4.5z",
    replace: "M4 8h13l-3-3M20 16H7l3 3", undo: "M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-4",
    redo: "M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h4", reset: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5",
    zout: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6", zin: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6M11 8v6",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    clear: "M4 4h16v16H4zM4 12h8V4M12 20v-8h8", save: "M5 3h11l3 3v15H5zM8 3v5h8M8 21v-7h8v7",
    download: "M12 4v12M7 11l5 5 5-5M5 20h14", line: "M5 19L19 5", rect: "M4 6h16v12H4z", mirror: "M12 3v18M9 7L4 12l5 5zM15 7l5 5-5 5z",
    hand: "M8 13V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5a1.5 1.5 0 0 1 3 0v7M17 12V8a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L4 15a1.5 1.5 0 0 1 2.4-1.8L8 15",
    fit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  };
  function icon(name) {
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "icon");
    path.setAttribute("d", ICONS[name]); svg.append(path);
    return svg;
  }
  function paintArea(q, a, fs) {
    const m = (q.media || [])[0] || {};
    const attUrl = (p) => BASE + "/m/0/" + p.split("/").map(encodeURIComponent).join("/");
    let W = 0, H = 0, zoom = q.scale || 0, tool = "pencil", size = 1, tol = 24, col = [0, 0, 0, 255];
    let orig = null, cur = null, stroke = null, holding = false, dirty = false, mirror = false;
    const undo = [], redo = [], recent = [];
    const work = document.createElement("canvas");
    const canvas = h("canvas", { class: "px-canvas paint-canvas", "aria-label": "Image to edit: " + (m.alt || m.src || "") });
    const ctx = canvas.getContext("2d");
    const coord = h("span", { class: "px-coord", "aria-live": "off", text: "Point at a pixel" });
    const status = h("span", { class: "paint-status", text: a.edited ? "Saved edit: " + a.edited : "No saved edit yet" });
    const zoomLabel = h("span", { class: "px-zoom" });
    const hex = (c) => "#" + c.slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join("");
    const colorIn = h("input", { type: "color", "aria-label": "Colour", value: "#000000", oninput: () => setCol(rgbOf(colorIn.value).concat(col[3])) });
    const alphaIn = h("input", { type: "range", min: 0, max: 255, value: 255, "aria-label": "Opacity", oninput: () => setCol(col.slice(0, 3).concat(+alphaIn.value)) });
    const sw = h("span", { class: "px-swatch paint-swatch" });
    const recentBox = h("span", { class: "paint-recent" });
    function rgbOf(v) { return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)); }
    function setCol(c, remember) {
      col = c.slice();
      colorIn.value = hex(col); alphaIn.value = col[3];
      sw.style.background = col[3] ? "rgba(" + col.slice(0, 3).join(",") + "," + (col[3] / 255).toFixed(3) + ")" : "transparent";
      sw.title = col[3] ? hex(col) + " · opacity " + col[3] : "Transparent";
      if (remember) {
        const k = col.join(",");
        const i = recent.findIndex((r) => r.join(",") === k);
        if (i >= 0) recent.splice(i, 1);
        recent.unshift(col.slice()); recent.length = Math.min(recent.length, 10);
        recentBox.replaceChildren(...recent.map((r) => {
          const b = h("button", { type: "button", class: "px-swatch paint-chip", "aria-label": "Use colour " + (r[3] ? hex(r) : "transparent"), onclick: () => setCol(r) });
          b.style.background = r[3] ? "rgba(" + r.slice(0, 3).join(",") + "," + (r[3] / 255).toFixed(3) + ")" : "transparent";
          return b;
        }));
      }
    }
    setCol(col);
    function draw() {
      if (!W) return;
      const z = zoom;
      canvas.width = W * z; canvas.height = H * z;
      ctx.imageSmoothingEnabled = false;
      work.getContext("2d").putImageData(holding ? orig : cur, 0, 0);
      ctx.clearRect(0, 0, W * z, H * z);
      ctx.drawImage(work, 0, 0, W * z, H * z);
      if (q.grid && z >= 6) pxGrid(ctx, W, H, z);
      canvas.style.width = W * z + "px"; canvas.style.height = H * z + "px";
      zoomLabel.textContent = z + "x";
    }
    const at = (e) => pxAt(canvas, e, W, H);
    const wrap = h("div", { class: "px-wrap paint-wrap" }, canvas);
    const TOOLKEYS = { d: "pencil", e: "erase", i: "pick", g: "fill", r: "replace", l: "line", u: "rect" };
    const nav = editorView(fs, wrap, canvas, {
      zoom: () => zoom, setZoom: (z) => { zoom = z; draw(); }, size: () => [W, H],
      cancel: () => { if (!stroke) return; cur = stroke.before; stroke = null; draw(); },
      undo: () => step(undo, redo), redo: () => step(redo, undo),
      key: (k) => {
        if (TOOLKEYS[k]) { nav.set(TOOLKEYS[k]); return true; }
        if (k === "m") { mirrorBtn.click(); return true; }
        if (k === "[" || k === "]") { const o = [...sizeSel.options], i = sizeSel.selectedIndex + (k === "]" ? 1 : -1);
          if (o[i]) { sizeSel.selectedIndex = i; size = +sizeSel.value; } return true; }
        return false;
      },
    });
    const pix = (x, y) => [...cur.data.subarray((y * W + x) * 4, (y * W + x) * 4 + 4)];
    const near = (i, c0) => { let d = 0; for (let k = 0; k < 4; k++) d = Math.max(d, Math.abs(cur.data[i + k] - c0[k])); return d <= tol; };
    function dab(p, c) {
      const off = Math.floor((size - 1) / 2);
      for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) {
        const x = p[0] - off + dx, y = p[1] - off + dy;
        if (x >= 0 && y >= 0 && x < W && y < H) {
          cur.data.set(c, (y * W + x) * 4);
          if (mirror) cur.data.set(c, (y * W + W - 1 - x) * 4);  // left-right symmetry around the centre line
        }
      }
    }
    function box(a0, b0, c) {
      const [x0, x1] = [Math.min(a0[0], b0[0]), Math.max(a0[0], b0[0])], [y0, y1] = [Math.min(a0[1], b0[1]), Math.max(a0[1], b0[1])];
      line([x0, y0], [x1, y0], c); line([x1, y0], [x1, y1], c); line([x1, y1], [x0, y1], c); line([x0, y1], [x0, y0], c);
    }
    function line(p0, p1, c) {  // Bresenham, so a fast drag leaves no gaps
      let [x0, y0] = p0; const [x1, y1] = p1, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
      for (;;) { dab([x0, y0], c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    }
    function fill(p, c, all) {
      const c0 = pix(p[0], p[1]);
      if (all) { for (let i = 0; i < cur.data.length; i += 4) if (near(i, c0)) cur.data.set(c, i); return; }
      const seen = new Uint8Array(W * H), st = [p[0], p[1]];
      while (st.length) {
        const y = st.pop(), x = st.pop();
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const j = y * W + x;
        if (seen[j]) continue; seen[j] = 1;
        if (!near(j * 4, c0)) continue;
        cur.data.set(c, j * 4);
        st.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
      }
    }
    const snap = () => new ImageData(new Uint8ClampedArray(cur.data), W, H);
    function edited() {
      dirty = true;
      status.textContent = "Unsaved changes";
      status.classList.add("unsaved");
    }
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointerdown", (e) => {
      if (fs.disabled || !W) return;
      const p = at(e);
      if (!p) return;
      e.preventDefault();
      if (tool === "pick" || e.altKey) { setCol(pix(p[0], p[1]), true); return; }
      const c = e.button === 2 || tool === "erase" ? [0, 0, 0, 0] : col;
      const before = snap();
      canvas.setPointerCapture(e.pointerId);
      stroke = { before, last: p, start: p, c };
      if (tool === "fill" || tool === "replace") { fill(p, c, tool === "replace"); stroke.done = true; }
      else dab(p, c);
      draw();
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = at(e);
      if (p) {
        const v = pix(p[0], p[1]);
        coord.textContent = "x " + p[0] + ", y " + p[1] + " · " + (v[3] ? hex(v) + (v[3] < 255 ? " opacity " + v[3] : "") : "transparent");
      }
      nav.hover(e.pointerType === "touch" || nav.mode !== "draw" || !["pencil", "erase", "line", "rect"].includes(tool) ? null : p, size);
      if (!stroke || !p || stroke.done) return;
      if (tool === "line" || tool === "rect") {  // shapes redraw from the stroke's start each move
        cur = new ImageData(new Uint8ClampedArray(stroke.before.data), W, H);
        (tool === "line" ? line : box)(stroke.start, p, stroke.c);
      } else line(stroke.last, p, stroke.c);
      stroke.last = p; draw();
    });
    const end = () => {
      if (!stroke) return;
      undo.push(stroke.before); redo.length = 0; if (undo.length > 60) undo.shift();
      stroke = null; edited();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    async function saveEdit() {
      if (!W) return;
      work.getContext("2d").putImageData(cur, 0, 0);
      const blob = await new Promise((r) => work.toBlob(r, "image/png"));
      status.textContent = "Saving…";
      try {
        const d = await api("/api/attachment", { method: "POST", headers: { "Content-Type": "image/png", "X-Ask-Qid": q.id }, body: blob });
        const dr = draft(q.id);
        dr.edited = d.path;
        if (dr.choice === "unsure") dr.choice = null;
        dirty = false;
        status.classList.remove("unsaved");
        status.textContent = "Saved edit: " + d.path;
        picked(q); changed(q.id, true);
      } catch (e) {
        status.textContent = "Not saved: " + e.message;
        showBanner("The edited image was not saved: " + e.message + ".");
      }
    }
    function download() {
      if (!W) return;
      work.getContext("2d").putImageData(cur, 0, 0);
      work.toBlob((b) => {
        const u = URL.createObjectURL(b);
        const name = (m.src || "image").split("/").pop().replace(/\.\w+$/, "") + "-edited.png";
        const el = h("a", { href: u, download: name });
        document.body.append(el); el.click(); el.remove();
        setTimeout(() => URL.revokeObjectURL(u), 5000);
      }, "image/png");
    }
    const load = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
    (async () => {
      if (!m.url || m.missing) { coord.textContent = "The image did not load."; return; }
      try {
        const o = await load(m.url);
        W = o.naturalWidth; H = o.naturalHeight;
        work.width = W; work.height = H;
        const c = work.getContext("2d", { willReadFrequently: true });
        c.drawImage(o, 0, 0); orig = c.getImageData(0, 0, W, H);
        cur = new ImageData(new Uint8ClampedArray(orig.data), W, H);
        if (a.edited) {
          try {
            const e = await load(attUrl(a.edited));
            c.clearRect(0, 0, W, H); c.drawImage(e, 0, 0); cur = c.getImageData(0, 0, W, H);
          } catch (err) { status.textContent = "The saved edit did not load; showing the original."; }
        }
      } catch (err) { coord.textContent = "The image did not load."; return; }
      if (!zoom) zoom = Math.max(1, Math.min(32, Math.floor(Math.min(main.clientWidth || 640, 960) / W)));
      draw();
    })();
    const tools = h("div", { class: "px-tools", role: "radiogroup", "aria-label": "Tool" });
    for (const [id, label] of [["pencil", "Pencil (D)"], ["erase", "Eraser: makes pixels transparent (E, or right-click)"],
      ["pick", "Eyedropper: pick a colour (I, or Alt+click)"], ["fill", "Fill the touching area (G)"], ["replace", "Replace this colour everywhere (R)"],
      ["line", "Straight line (L)"], ["rect", "Rectangle outline (U)"]]) {
      tools.append(h("label", { class: "px-tool icon-tool", title: label },
        h("input", { type: "radio", name: "paint-tool-" + q.id, value: id, checked: id === tool, "aria-label": label, onchange: () => { tool = id; nav.draw(); tolL.hidden = !["fill", "replace"].includes(id); } }),
        icon(id)));
    }
    tools.append(...nav.radios("paint-tool-" + q.id));
    const tolIn = h("input", { type: "range", min: 0, max: 128, value: tol, "aria-label": "Tolerance", oninput: () => { tol = +tolIn.value; tolV.textContent = tol; } });
    const tolV = h("span", { class: "px-zoom", text: String(tol) });
    const tolL = h("label", { hidden: true, title: "Tolerance: how close a colour must be to count" }, "± ", tolIn, tolV);
    const sizeSel = h("select", { "aria-label": "Pencil size", onchange: () => { size = +sizeSel.value; } },
      [1, 2, 3, 4, 6, 8].map((n) => h("option", { value: n, text: n + " px" })));
    const btn = (ic, fn, label, cls, text) => {
      const b = h("button", { type: "button", class: "btn small icon-btn" + (cls ? " " + cls : ""), title: label, "aria-label": label, onclick: fn }, icon(ic));
      if (text) b.append(h("span", { text }));
      return b;
    };
    const mirrorBtn = btn("mirror", () => { mirror = !mirror; mirrorBtn.classList.toggle("on", mirror); mirrorBtn.setAttribute("aria-pressed", mirror); }, "Mirror: draw both halves left-right (M)");
    mirrorBtn.setAttribute("aria-pressed", "false");
    const step = (from, to) => { if (!from.length) return; to.push(snap()); cur = from.pop(); edited(); draw(); };
    const colors = h("div", { class: "px-bar paint-colors" },
      sw, Object.assign(colorIn, { title: "Colour" }), h("label", { title: "Opacity", class: "icon-tool" }, alphaIn),
      btn("clear", () => setCol([0, 0, 0, 0], true), "Transparent"),
      recentBox);
    const bar = h("div", { class: "px-bar" },
      Object.assign(sizeSel, { title: "Pencil size" }), tolL,
      btn("undo", () => step(undo, redo), "Undo"), btn("redo", () => step(redo, undo), "Redo"),
      btn("reset", () => { if (!orig) return; undo.push(snap()); redo.length = 0; cur = new ImageData(new Uint8ClampedArray(orig.data), W, H); edited(); draw(); }, "Reset to original"),
      btn("zout", () => nav.step(-1), "Zoom out (-)"), zoomLabel,
      btn("zin", () => nav.step(1), "Zoom in (+)"), btn("fit", () => nav.fit(), "Fit the image to the screen (F)"), mirrorBtn,
      Object.assign(btn("eye", () => {}, "Hold to compare with the original"), { onpointerdown: () => { holding = true; draw(); },
        onpointerup: () => { holding = false; draw(); }, onpointerleave: () => { if (holding) { holding = false; draw(); } } }));
    const saveBar = h("div", { class: "px-bar" },
      btn("save", saveEdit, "Save edited image", "primary", "Save"), btn("download", download, "Download PNG"), status);
    const ex = extraMenu(q, a, EXTRA_IDS, () => {});
    fs.append(tools, colors, bar, wrap,
      h("p", { class: "px-status" }, coord, " · Alt+click picks a colour, right-click erases"),
      h("p", { class: "px-hint", text: NAV_HINT }), saveBar, ex.el);
    window.addEventListener("beforeunload", (e) => { if (dirty && document.body.contains(canvas)) e.preventDefault(); });
    return fs;
  }

  // After a pick: reveal compare sides and refresh the guess line, without re-rendering (a playing video keeps playing).
  function picked(q) {
    const reveal = done(q);
    main.querySelectorAll(".opt[data-oid]").forEach((row) => {
      const oid = row.dataset.oid;
      if (!EXTRA_IDS.includes(oid)) row.querySelector(".label").textContent = shownLabel(q, oid, reveal);
    });
    main.querySelectorAll(".bench-label[data-oid]").forEach((el) => { el.textContent = shownLabel(q, el.dataset.oid, reveal); });
    markPicks(q);
    const g = $("#guess-line", main);
    if (g) g.replaceWith(guessLine(q));
    topbar();
  }

  function markPicks(q) {
    const a = S.answers[q.id] || {};
    main.querySelectorAll("[data-pick]").forEach((el) => el.classList.toggle("picked",
      a.choice === el.dataset.pick || (a.choices || []).includes(el.dataset.pick)));
  }

  function guessText(q) {
    const g = q.guess || {};
    if (q.kind === "multi") return (g.options || []).map((o) => shownLabel(q, o, done(q))).join(", ");
    if (q.kind === "rank") return (g.order || []).map((o, i) => i + 1 + ". " + optLabel(q, o)).join("  ");
    if (q.kind === "text") return '"' + (g.text || "") + '"';
    if (q.kind === "pixels") return pxText(q, g.pixels) || "no marks";
    if (q.kind === "paint") return g.text || "no guess";
    return shownLabel(q, g.option, done(q));
  }
  function guessLine(q) {
    const g = q.guess || {};
    return h("p", { id: "guess-line" }, h("strong", { text: "My guess: " }), guessText(q) + ". ", g.why || "");
  }
  function guessArea(q, a) {
    const g = q.guess;
    if (!g) return h("div");
    const wrap = h("div", { class: "guess" });
    if (g.confidence === "high" || a.guess_revealed) wrap.append(guessLine(q));
    else {
      const btn = h("button", { type: "button", class: "btn small", text: "Show my guess", onclick: () => {
        const d = draft(q.id);
        d.guess_revealed = true;
        if (!done(q)) d.guess_revealed_before_pick = true;
        changed(q.id, true);
        wrap.replaceChildren(guessLine(q));
      } });
      wrap.append(h("p", null, "I am not sure about this one, so my guess is hidden until you want it. ", btn));
    }
    return wrap;
  }

  function noteArea(q, a, editing) {
    const has = !!((a.note || "").trim() || (a.attachments || []).length || (a.timecodes || []).length || a.choice === "other");
    const wrap = h("details", { class: "note", open: has });
    const ta = h("textarea", { id: "note", rows: "3", disabled: !editing });
    ta.value = a.note || "";
    const offer = h("div", { class: "note-tools", hidden: true });
    const chips = h("ul", { class: "chips", "aria-label": "Times this note refers to" });
    const atts = h("div", { class: "atts" });
    const file = h("input", { type: "file", accept: "image/png,image/jpeg,image/gif,image/webp", multiple: true, class: "visually-hidden", tabindex: "-1", "aria-hidden": "true" });
    const add = h("button", { type: "button", class: "btn small", text: "Add image", disabled: !editing, onclick: () => file.click() });
    file.addEventListener("change", () => { upload(q, [...file.files]); file.value = ""; });
    const drawChips = () => chips.replaceChildren(...(draft(q.id).timecodes || []).map((tc, i) => h("li", null,
      h("button", { type: "button", class: "link", text: "at " + fmtT(tc.t), onclick: () => seek(tc.t, false) }),
      h("button", { type: "button", class: "link", "aria-label": "Remove the time " + fmtT(tc.t), text: "×", disabled: !editing,
        onclick: () => { draft(q.id).timecodes.splice(i, 1); changed(q.id, true); drawChips(); } }))));
    const drawAtts = () => atts.replaceChildren(...(draft(q.id).attachments || []).map((p, i) => h("figure", null,
      h("img", { src: BASE + "/m/0/" + p.split("/").map(encodeURIComponent).join("/"), alt: "Attached image " + (i + 1) }),
      h("button", { type: "button", class: "btn small", text: "Remove", "aria-label": "Remove attached image " + (i + 1), disabled: !editing,
        onclick: () => { draft(q.id).attachments.splice(i, 1); changed(q.id, true); drawAtts(); } }))));
    S.drawAtts = drawAtts;
    ta.addEventListener("input", () => { draft(q.id).note = ta.value; changed(q.id); });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { ta.blur(); return; }
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      const v = playing();
      if (v) {
        v.pause();
        const t = v.currentTime;
        offer.replaceChildren(h("button", { type: "button", class: "btn small", text: "Tie this note to " + fmtT(t), onclick: () => {
          const d = draft(q.id);
          d.timecodes = (d.timecodes || []).concat([{ t: Math.round(t * 100) / 100 }]);
          changed(q.id, true); drawChips(); offer.hidden = true; ta.focus();
        } }), h("span", { class: "hint", text: "The video paused while you write." }));
        offer.hidden = false;
      }
    });
    wrap.addEventListener("dragover", (e) => { if (editing) { e.preventDefault(); wrap.classList.add("drag"); } });
    wrap.addEventListener("dragleave", () => wrap.classList.remove("drag"));
    wrap.addEventListener("drop", (e) => {
      wrap.classList.remove("drag");
      const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith("image/"));
      if (files.length && editing) { e.preventDefault(); upload(q, files); }
    });
    drawChips();
    drawAtts();
    wrap.append(h("summary", null, "Add a note or image ", h("span", { class: "hint", text: "(optional; paste or drop images here)" })),
      h("label", { for: "note", class: "visually-hidden", text: "Note" }),
      ta, offer, chips, h("div", { class: "note-tools" }, add, file), atts);
    return wrap;
  }
  async function upload(q, files) {
    for (const f of files) {
      setSave("Uploading image…");
      try {
        const d = await api("/api/attachment", { method: "POST", headers: { "Content-Type": f.type || "application/octet-stream", "X-Ask-Qid": q.id }, body: f });
        const a = draft(q.id);
        a.attachments = (a.attachments || []).concat([d.path]);
        changed(q.id, true);
        if (S.current === q.id && S.drawAtts) S.drawAtts();
      } catch (e) {
        setSave("Image not saved", true);
        showBanner("The image was not saved: " + e.message + ".");
      }
    }
  }
  document.addEventListener("paste", (e) => {
    if (S.view !== "question" || !S.editing[S.current]) return;
    const items = [...(e.clipboardData?.items || [])].filter((i) => i.kind === "file" && i.type.startsWith("image/"));
    const files = items.map((i) => i.getAsFile()).filter(Boolean);
    if (!files.length) return;
    e.preventDefault();
    openNote(false);
    upload(byId(S.current), files);
  });

  // ------------------------------------------------------------ media keys
  const mediaList = () => [...main.querySelectorAll(".media video, .media audio")];
  const playing = () => mediaList().find((m) => !m.paused);
  function primary() { return (S.bench && S.bench.clips.length ? S.bench.clips[S.bench.active].audio : mediaList()[0]) || null; }
  function seek(t, play) {
    const m = primary();
    if (!m) return;
    m.currentTime = t;
    if (play) m.play().catch(() => {});
  }

  // ------------------------------------------------------------ overview and finish
  function renderOverview() {
    const list = S.questions.filter(isOpen);
    const rows = list.map((q) => {
      const v = vis(q);
      if (v === "not_applicable") return null;
      if (v === "waiting") {
        const t = byId(q.show_if.question);
        if (vis(t) !== "shown") return null;  // deeper follow-ups stay out of the list until their trigger shows
        return h("li", null, h("span", { text: q.title }), h("span", { class: "tag", text: "Shows if you pick " + [].concat(q.show_if.option).map((o) => optLabel(t, o)).join(" or ") + " in " + t.title }));
      }
      const s = state(q);
      return h("li", null, h("a", { href: "#", onclick: (e) => { e.preventDefault(); leave(() => goTo(q.id)); }, text: q.title }), h("span", { class: "tag " + (s === "stale" ? "warn" : s), text: STATE_TEXT[s] }));
    });
    main.replaceChildren(h("h1", { tabindex: "-1", text: "All questions" }),
      h("p", { text: "Pick any question to go to it. Answered questions open read-only until you press Change." }),
      h("ol", { class: "tasks" }, rows),
      h("button", { type: "button", class: "btn", text: "Back to the question", onclick: () => (S.current ? goTo(S.current, false) : goNext()) }));
  }
  function renderFinish() {
    const list = shown();
    const counts = { answered: 0, unsure: 0, note_only: 0, unanswered: 0, stale: 0 };
    list.forEach((q) => counts[state(q)]++);
    const lead = [counts.answered + " answered"];
    if (counts.unsure) lead.push(counts.unsure + " not sure");
    if (counts.note_only) lead.push(counts.note_only + " with a note but no choice");
    if (counts.unanswered) lead.push(counts.unanswered + " not answered");
    if (counts.stale) lead.push(counts.stale + " changed since you answered");
    const stale = list.filter((q) => S.stale.has(q.id));
    const msg = h("p", { class: "done-msg", role: "status" });
    if (S.study) return renderStudyFinish(list, counts, msg);
    const vscode = h("button", { type: "button", class: "btn", id: "open-vscode", hidden: true, text: "Open in VS Code",
      onclick: openInVSCode });
    const desktop = h("button", { type: "button", class: "btn", id: "open-desktop", hidden: true, text: "Open in Claude Desktop",
      onclick: openInDesktop });
    const terminal = h("button", { type: "button", class: "btn", id: "open-terminal", hidden: true, text: "Open in Claude CLI",
      onclick: (e) => openInTerminal(e, agent) });
    const agent = agentChoice((st) => { vscode.hidden = !st.vscode; desktop.hidden = !st.desktop; terminal.hidden = !st.terminal; });
    let yourself = "";
    const finish = (type) => async (e) => {
      const app = !vscode.hidden ? "Open in VS Code" : !desktop.hidden ? "Open in Claude Desktop"
        : !terminal.hidden ? "Open in Claude CLI" : "";
      yourself = S.remote ? "Continue the agent at the computer" : app ? "Press " + app + " below, or copy the prompt, to continue the agent yourself"
        : "Copy the prompt below to continue the agent yourself";
      await flush();
      const btn = e && e.currentTarget;
      const go = type === "done" && agent.wanted();
      const body = { type };
      if (type === "done" && !agent.box.disabled) body.continue = go;
      if (go) { msg.textContent = "Saving, then starting the agent…"; if (btn) btn.disabled = true; }
      try {
        const r = await api("/api/event", post(body));
        const a = r.agent;
        if (type !== "done") msg.textContent = "Saved. Come back to this page any time; it opens where you left off.";
        else if (a && a.continued) msg.textContent = "Thank you. Your answers are saved. " + (a.how === "waiting"
          ? "The waiting agent picks them up now." : a.detail) + " You can close this tab.";
        else if (a) msg.textContent = "Your answers are saved, but the agent did not continue. " + a.detail + " " + yourself.replace("the agent", "it") + ".";
        else if (body.continue === false || app) msg.textContent = "Thank you. Your answers are saved. " + yourself + ".";
        else msg.textContent = "Thank you. Your answers are saved; the agent can read them now. You can close this tab.";
      } catch (err) { showBanner("Could not record that: " + err.message + "."); }
      if (btn) btn.disabled = false;
    };
    main.replaceChildren(...kept(h("h1", { tabindex: "-1", text: "Check your answers" }),
      h("p", { text: lead.join(", ") + "." }),
      stale.length ? h("div", { class: "notice-line stale-line", id: "stale-line" },
        h("span", { text: (stale.length === 1 ? "1 question changed after you answered it and needs a new answer: "
          : stale.length + " questions changed after you answered them and need a new answer: ") + stale.map((q) => q.title).join(", ") + "." }),
        h("button", { type: "button", class: "btn small primary", id: "answer-stale", text: stale.length === 1 ? "Answer it" : "Answer them", onclick: () => goTo(stale[0].id) })) : null,
      h("dl", { class: "check" }, list.map((q) => h("div", null, h("dt", { text: q.title }), h("dd", { text: answerText(q) }),
        h("dd", null, h("a", { href: "#", onclick: (e) => { e.preventDefault(); goTo(q.id); }, text: done(q) ? "Change" : "Answer", "aria-label": (done(q) ? "Change " : "Answer ") + q.title }))))),
      counts.unanswered + counts.note_only + counts.stale
        ? h("p", { class: "hint", text: "Questions without a choice reach the agent as not answered; it will not guess for you." })
        : null,
      agent.row,
      h("div", { class: "finish-actions" },
        h("button", { type: "button", class: "btn", text: "I'm done for now", onclick: finish("pause") }),
        h("button", { type: "button", class: "btn" + (stale.length ? "" : " primary"), id: "all-done", text: "All done", onclick: finish("done") })),
      msg,
      h("div", { class: "continue-box" },
        h("h2", { text: "Hand the answers back" }),
        h("p", { text: "Copy a prompt that tells your agent to read these answers, act on them and carry on with the work the questions were for. Paste it into the agent's chat." }),
        h("div", { class: "finish-actions" },
          h("button", { type: "button", class: "btn" + (counts.unanswered + counts.note_only + counts.unsure + counts.stale ? "" : " primary"), id: "finish-copy", text: "Copy prompt to continue", onclick: copyPrompt }),
          vscode, desktop, terminal)),
      S.github ? ghBox() : null));
  }

  // "Continue with agent": ticked by default when the server can reach the session that asked (it resumes it on
  // All done); unticked and disabled, with the reason, when it cannot. Unticking means the person continues it.
  function agentChoice(found) {
    const box = h("input", { type: "checkbox", id: "continue-agent", disabled: true, "aria-describedby": "continue-agent-why" });
    const why = h("p", { class: "hint", id: "continue-agent-why", text: S.remote && !S.owner
      ? "Only the computer that asked can continue the agent; tell it you are done instead."
      : "Looking for the agent that asked…" });
    const row = h("div", { class: "agent-choice" }, h("label", null, box, " Continue with agent"), why);
    if (!S.remote || S.owner) {
      api("/api/agent").then((r) => {
        found(r);
        box.disabled = !r.available;
        box.checked = !!r.available;
        why.textContent = r.detail || "";
      }).catch((e) => { why.textContent = "Could not look for the agent: " + e.message + "."; });
    }
    return { box, row, wanted: () => !box.disabled && box.checked };
  }

  // ------------------------------------------------------------ GitHub: post the answers back to the comment that asked
  function ghBox() {
    const out = h("p", { class: "hint", role: "status" });
    const btn = h("button", { type: "button", class: "btn", id: "gh-reply", text: "Post answers to GitHub", onclick: async () => {
      btn.disabled = true;
      await flush();
      try {
        const r = await api("/api/gh-reply", post({}));
        out.replaceChildren("Posted: ", h("a", { href: r.answers_url, target: "_blank", rel: "noopener", text: r.answers_url }));
      } catch (e) { out.textContent = "Could not post: " + e.message + "."; }
      btn.disabled = false;
    } });
    return h("div", { class: "continue-box" }, h("h2", { text: "Answer on GitHub" }),
      h("p", { text: "These questions came from " + S.github.repo + "#" + S.github.number + ". Post your answers there as a comment." }),
      btn, out);
  }

  // ------------------------------------------------------------ study mode: submit, review, try again
  function renderStudyFinish(list, counts, msg) {
    const submit = h("button", { type: "button", class: "btn primary", text: "Submit my answers", onclick: async () => {
      submit.disabled = true;
      if (!(await flush())) { submit.disabled = false; return; }
      try {
        const d = await api("/api/submit", post({}));
        S.review = d.review;
        S.studyInfo = Object.assign({}, S.studyInfo, { submitted: true });
        S.view = "review";
        $("#notice").hidden = true;  // a welcome-back count of questions left is wrong once submitted
        render(true);
        load().catch(() => {});
      } catch (e) { submit.disabled = false; showBanner("Your answers were not submitted: " + e.message + "."); }
    } });
    main.replaceChildren(...kept(h("h1", { tabindex: "-1", text: "Check your answers" }),
      h("p", { text: counts.answered + " of " + list.length + " answered." }),
      h("dl", { class: "check" }, list.map((q) => h("div", null, h("dt", { text: q.title }), h("dd", { text: answerText(q) }),
        h("dd", null, h("a", { href: "#", onclick: (e) => { e.preventDefault(); goTo(q.id); }, text: done(q) ? "Change" : "Answer", "aria-label": (done(q) ? "Change " : "Answer ") + q.title }))))),
      counts.unanswered + counts.note_only + counts.stale
        ? h("p", { class: "hint", text: "Questions you leave blank count as not right. You can still go back and answer them." })
        : null,
      h("p", { class: "hint", text: "After you submit you see your score and why each answer is right or wrong. You cannot change answers after that, but you can try the quiz again." }),
      h("div", { class: "finish-actions" },
        h("button", { type: "button", class: "btn", text: "I'm done for now", onclick: async () => {
          await flush();
          try { await api("/api/event", post({ type: "pause" })); msg.textContent = "Saved. Come back to this page any time; it opens where you left off."; }
          catch (e) { showBanner("Could not record that: " + e.message + "."); }
        } }),
        submit),
      msg));
  }

  const VERDICT = { right: "Right", wrong: "Not right", partial: "Part right", unanswered: "Not answered", pending: "Waiting for grading" };
  const pts = (n) => (Math.round(n * 10) / 10) + (n === 1 ? " point" : " points");
  function renderReview() {
    const rv = S.review;
    if (!rv) { main.replaceChildren(h("p", { text: "Loading your results…" })); return; }
    const sc = rv.score;
    const pct = sc.max ? Math.round((sc.earned / sc.max) * 100) : 0;
    const kids = [h("h1", { tabindex: "-1", text: "Your score" }),
      h("p", { class: "score-big" }, h("strong", { text: sc.earned + " / " + sc.max }), " (" + pct + "%)")];
    if (sc.pending_points) kids.push(h("p", { class: "notice-line", text: "Written answers worth " + pts(sc.pending_points) + " are waiting for grading. The score goes up when they are graded right." }));
    if (sc.bonus_max) kids.push(h("p", { text: "Bonus: " + sc.bonus_earned + " of " + sc.bonus_max + (rv.questions.some((q) => q.bonus && q.status === "pending") ? " (waiting for grading)" : "") }));
    const topics = Object.entries(sc.by_topic);
    if (topics.length > 1) {
      kids.push(h("h2", { text: "By topic" }), h("table", { class: "topics" },
        h("thead", null, h("tr", null, h("th", { scope: "col", text: "Topic" }), h("th", { scope: "col", text: "Score" }))),
        h("tbody", null, topics.map(([name, t]) => h("tr", null,
          h("th", { scope: "row" }, name, t.earned < t.max - t.pending ? h("span", { class: "weak", text: " · practice this" }) : null),
          h("td", null, t.earned + " / " + t.max + (t.pending ? " (" + t.pending + " waiting)" : ""),
            h("span", { class: "meter", "aria-hidden": "true" }, h("span", { style: null, "data-w": t.max ? Math.round((t.earned / t.max) * 100) : 0 }))))))));
    }
    const past = (S.studyInfo.attempts || []).filter((a) => a.n !== rv.n);
    if (past.length) kids.push(h("p", { class: "hint", text: "Earlier tries: " + past.map((a) => "attempt " + a.n + ": " + a.earned + " / " + a.max).join(", ") + "." }));
    const again = h("button", { type: "button", class: "btn primary", text: "Try again", onclick: async () => {
      again.disabled = true;
      try {
        await api("/api/retake", post({}));
        S.answers = {}; S.dirty.clear(); S.editing = {}; S.history = []; S.current = null; S.firstLoad = true; S.review = null;
        await load();
        render(true);
      } catch (e) { again.disabled = false; showBanner("Could not start a new try: " + e.message + "."); }
    } });
    const missed = rv.questions.filter((q) => q.status !== "right");
    const toggle = h("button", { type: "button", class: "btn", "aria-pressed": String(S.missedOnly), text: S.missedOnly ? "Show every question" : "Show only the ones to fix (" + missed.length + ")",
      onclick: () => { S.missedOnly = !S.missedOnly; render(false); } });
    kids.push(h("div", { class: "finish-actions" }, again, missed.length && missed.length < rv.questions.length ? toggle : null,
      S.continuePrompt ? h("button", { type: "button", class: "btn", id: "finish-copy", text: "Copy prompt to continue", onclick: copyPrompt }) : null));
    kids.push(h("h2", { text: "Every question" }));
    const list = S.missedOnly ? missed : rv.questions;
    kids.push(h("ol", { class: "review" }, list.map((q) => reviewItem(q, rv.questions.indexOf(q) + 1))));
    main.replaceChildren(...kids);
    main.querySelectorAll(".meter > span").forEach((s) => { s.style.width = s.dataset.w + "%"; });  // CSP allows no inline style attribute
  }
  function reviewItem(q, num) {
    const li = h("li", { class: "rv " + q.status, "data-rq": q.qid });
    li.append(h("p", { class: "caption", text: num + " · " + [q.topic, q.title].filter(Boolean).join(" · ") + (q.bonus ? " · bonus" : "") }),
      h("h3", { text: q.question }),
      h("p", { class: "verdict " + q.status, text: (q.status === "right" ? "✓ " : q.status === "pending" ? "… " : q.status === "unanswered" ? "– " : "✗ ") + VERDICT[q.status] +
        (q.kind === "text" && q.grade ? ": " + pts(q.grade.points) + " of " + q.points : "") }));
    if (q.kind === "text") {
      li.append(h("p", { class: "lbl", text: "Your answer" }), h("blockquote", { text: q.text || "(blank)" }));
      if (q.grade && q.grade.feedback) li.append(h("p", { class: "lbl", text: "Feedback" }), h("p", { text: q.grade.feedback }));
      if (q.model_answer) li.append(h("p", { class: "lbl", text: "A good answer" }), h("p", { text: q.model_answer }));
      return li;
    }
    const right = q.options.find((o) => o.correct);
    const picked = q.options.find((o) => o.id === q.picked);
    if (picked && !picked.correct) li.append(h("div", { class: "opt-rv mine" }, h("p", { class: "lbl", text: "Your answer" }), h("p", { class: "ans", text: picked.label }), h("p", { text: picked.why })));
    li.append(h("div", { class: "opt-rv right" }, h("p", { class: "lbl", text: picked && picked.correct ? "Your answer, and the right one" : "Right answer" }),
      h("p", { class: "ans", text: right.label }), h("p", { text: right.why })));
    const others = q.options.filter((o) => !o.correct && o.id !== q.picked);
    if (others.length) {
      li.append(h("details", { class: "others", open: q.status !== "right" }, h("summary", { text: "Why the other answers are wrong" }),
        h("ul", null, others.map((o) => h("li", null, h("strong", { text: o.label + ": " }), o.why)))));
    }
    return li;
  }

  // ------------------------------------------------------------ controls and keys
  $("#btn-next").addEventListener("click", () => {
    if (S.view === "question") leave(goNext);
    else if (S.view === "overview") { S.view = "finish"; render(true); }
  });
  $("#btn-back").addEventListener("click", () => leave(goBack));
  $("#btn-overview").addEventListener("click", () => leave(() => { S.view = "overview"; render(true); }));
  $("#btn-answered").addEventListener("click", () => { S.showAnswered = !S.showAnswered; topbar(); if (S.view === "overview") render(false); });
  $("#btn-keys").addEventListener("click", () => $("#keys").showModal());
  $("#btn-copy").addEventListener("click", () => { $("#more").open = false; copyPrompt(); });
  askNotify.control($("#btn-notify"), (text) => toast(text, true));
  // Narrow screens: the secondary links move into the More menu (same elements, so ids and handlers stay).
  // Below 56rem (phones, tablets, half a screen) the Show answered toggle goes into the menu as well.
  const narrow = window.matchMedia("(max-width: 70rem)");
  const phone = window.matchMedia("(max-width: 56rem)");
  const placeLinks = () => {
    const nav = $("#top-links"), menu = $("#more-menu"), more = $("#more");
    for (const el of document.querySelectorAll(".chip.secondary, .chip.phone-secondary")) {
      const inMenu = el.classList.contains("secondary") ? narrow.matches : phone.matches;
      if (inMenu) menu.append(el);
      else nav.insertBefore(el, el.id === "btn-answered" ? $("#btn-overview") : more);
    }
    more.hidden = !narrow.matches;
    if (!narrow.matches) more.open = false;
  };
  placeLinks();
  narrow.addEventListener("change", placeLinks);
  phone.addEventListener("change", placeLinks);
  document.addEventListener("click", (e) => { if (!$("#more").contains(e.target)) $("#more").open = false; });
  $("#keys-close").addEventListener("click", () => $("#keys").close());

  function typing() {
    const el = document.activeElement;
    return !!el && (el.tagName === "TEXTAREA" || el.isContentEditable || (el.tagName === "INPUT" && !["radio", "checkbox", "button", "file", "range"].includes(el.type)));
  }
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing() || $("#keys").open) return;
    const el = document.activeElement;
    const onControl = el && ["INPUT", "BUTTON", "VIDEO", "AUDIO", "A", "SUMMARY"].includes(el.tagName);
    const k = e.key;
    if (el?.tagName === "SELECT") return;
    // On a background tab the answer controls are hidden: only moving between questions still works.
    if (S.view === "question" && S.tabOff && !["n", "p", "ArrowLeft", "ArrowRight"].includes(k)) return;
    if (e.shiftKey && /^Digit[1-9]$/.test(e.code) && S.view === "question" && S.bench) {
      e.preventDefault();
      benchPlay(+e.code.slice(5) - 1);
    } else if (k === "b" && S.view === "question" && S.bench) { e.preventDefault(); abSwitch(); }
    else if (/^[1-9]$/.test(k) && S.view === "question") {
      const input = S.keyInputs[+k - 1];
      if (input && !input.disabled) { input.click(); input.focus(); e.preventDefault(); }
    } else if (k === "n" || (k === "ArrowRight" && !onControl)) { e.preventDefault(); $("#btn-next").click(); }
    else if (k === "p" || (k === "ArrowLeft" && !onControl)) { e.preventDefault(); $("#btn-back").click(); }
    else if (k === "u" && S.view === "question") {
      const m = $("#extra", main);
      if (m && !m.matches(":disabled") && [...m.options].some((o) => o.value === "unsure")) {
        m.value = m.value === "unsure" ? "" : "unsure"; m.dispatchEvent(new Event("change")); e.preventDefault();
      }
    } else if (k === "/" && S.view === "question") { const n = $("#note", main); if (n && !n.disabled) { e.preventDefault(); openNote(true); } }
    else if (k === " " && !onControl && S.view === "question") {
      const m = primary();
      if (m) { e.preventDefault(); m.paused ? m.play().catch(() => {}) : m.pause(); }
    } else if ((k === "j" || k === "l") && S.view === "question") {
      const m = primary();
      if (m) m.currentTime = Math.max(0, m.currentTime + (k === "l" ? 1 : -1));
    } else if ((k === "[" || k === "]") && S.lookTimes.length) {
      S.lookIdx = (S.lookIdx + (k === "]" ? 1 : -1) + S.lookTimes.length) % S.lookTimes.length;
      seek(S.lookTimes[S.lookIdx], true);
    } else if (k === "m" && !volBox.hidden) { e.preventDefault(); muteBtn.click(); }
    else if ((k === "-" || k === "=") && !volBox.hidden) {
      e.preventDefault();
      VOL.level = Math.min(1, Math.max(0, Math.round((VOL.level + (k === "=" ? 0.1 : -0.1)) * 20) / 20)); VOL.muted = false; applyVolume();
    } else if (k === "o") { e.preventDefault(); $("#btn-overview").click(); }
    else if (k === "?") { e.preventDefault(); $("#keys").showModal(); }
  });

  function firstLoad() {
    main.setAttribute("aria-busy", "true");
    load().catch((e) => {
      const retry = h("button", { type: "button", class: "retry", text: "Retry" });
      retry.addEventListener("click", () => { main.replaceChildren(h("p", { role: "status", text: "Loading…" })); firstLoad(); });
      main.replaceChildren(h("h1", { tabindex: "-1", text: "The questions could not be loaded" }),
        h("p", { text: e.message + ". Retry, or ask the agent to run ask.py serve again and open the new link." }), retry);
    }).finally(() => main.removeAttribute("aria-busy"));
  }
  firstLoad();
  // ------------------------------------------------------------ hover a small picture: a large copy floats beside it
  // Any picture gets one when there is room to show it 1.3x larger; it never takes the pointer, so clicks still pick.
  const zoom = h("img", { id: "hover-zoom", alt: "", "aria-hidden": "true" });
  zoom.hidden = true;
  document.body.append(zoom);
  function placeZoom(img) {
    const r = img.getBoundingClientRect(), gap = 16, vw = innerWidth, vh = innerHeight;
    const ratio = img.naturalWidth / img.naturalHeight || 1;
    const room = Math.max(vw - r.right, r.left) - gap * 2;
    // Small files (a 96 px card icon) are scaled up to at least 480 px, pixel-sharp.
    const w = Math.min(Math.max(img.naturalWidth, 480), room, (vh - gap * 2) * ratio, 900);
    if (w < r.width * 1.3) { zoom.hidden = true; return; }
    zoom.style.imageRendering = img.naturalWidth < w ? "pixelated" : "";
    const ht = w / ratio;
    const left = vw - r.right >= r.left ? r.right + gap : r.left - gap - w;
    const top = Math.min(Math.max(gap, r.top + r.height / 2 - ht / 2), vh - gap - ht);
    Object.assign(zoom.style, { width: w + "px", height: ht + "px", left: left + "px", top: top + "px" });
    zoom.hidden = false;
  }
  main.addEventListener("mouseover", (e) => {
    const img = e.target.closest && e.target.closest("img");
    if (!img || !img.complete || !img.naturalWidth) return;
    zoom.src = img.currentSrc || img.src;
    placeZoom(img);
  });
  main.addEventListener("mouseout", (e) => { if (e.target.tagName === "IMG") zoom.hidden = true; });
  window.addEventListener("scroll", () => { zoom.hidden = true; }, { passive: true });
  setInterval(() => { load().catch(() => {}); }, 20000);
  window.addEventListener("focus", () => { if (!S.firstLoad) load().catch(() => {}); });
})();
