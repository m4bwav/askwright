"""Browser tests for the askwright page (Playwright with installed Chrome or Edge, for H.264). Development only.

Run from the repository root: python tests/test_page.py
Point the generic tests at a real set (they run on a temp copy, so its answers are never touched):
    ASKW_SET=<set dir> python tests/test_page.py GenericPageTests
Skips with a message when Playwright or a branded browser is missing.
"""
# harvestwright: plannotator-new-question-notify https://github.com/backnotprop/plannotator/tree/main/packages/inbox tier - 2026-12-05

import base64
import json
import urllib.error
import urllib.request
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "skills" / "askwright" / "scripts"))
sys.path.insert(0, str(ROOT / "tests"))
import ask  # noqa: E402

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None

AXE = ROOT / "tests" / "vendor" / "axe.min.js"
FIX = ROOT / "tests" / "fixtures"
PNG = (FIX / "media" / "swatch.png").read_bytes()
_pw = _browser = None
_why_skip = None
_home = _env = None


def setUpModule():
    global _pw, _browser, _why_skip, _home, _env
    _home = tempfile.TemporaryDirectory(prefix="askw-page-registry-")
    _env = mock.patch.dict(os.environ, {"ASKWRIGHT_HOME": _home.name})
    _env.start()
    if sync_playwright is None:
        _why_skip = "playwright is not installed (pip install playwright); page tests skipped"
        return
    _pw = sync_playwright().start()
    for channel in ("chrome", "msedge"):
        try:
            _browser = _pw.chromium.launch(channel=channel)
            return
        except Exception:  # noqa: BLE001 - try the next browser
            continue
    _why_skip = "neither Chrome nor Edge is installed; page tests need one for H.264"


def tearDownModule():
    if _browser:
        _browser.close()
    if _pw:
        _pw.stop()
    _env.stop()
    _home.cleanup()


def copy_set(src_dir):
    """Copy questions.json to a temp folder, pointing media_roots back at the original files."""
    d, data = ask.load_set(src_dir)
    tmp = Path(tempfile.mkdtemp(prefix="askw-page-"))
    roots = [str(r) for r in ask.media_roots(d, data)]
    data["media_roots"] = roots
    (tmp / "questions.json").write_text(json.dumps(data), encoding="utf-8")
    return tmp


def more_menu(p):
    """Under 70rem the secondary top-bar links sit in the More menu: open it when it is shown."""
    if p.locator("#more").is_visible():
        p.click("#more > summary")


# A stand-in for the browser's Notification API: counts permission requests and notices, and can fake a hidden tab.
NOTIFY_STUB = """(() => {
  const start = %s;
  window.__asks = 0; window.__notes = []; window.__hidden = start.hidden;
  let perm = start.perm;
  class Stub {
    constructor(title, opts) { window.__notes.push({title, body: opts.body, tag: opts.tag}); }
    close() {}
    static get permission() { return perm; }
    static requestPermission() { window.__asks++; perm = start.answer; return Promise.resolve(perm); }
  }
  window.Notification = Stub;
  Object.defineProperty(document, "hidden", {configurable: true, get: () => window.__hidden});
  Object.defineProperty(document, "visibilityState", {configurable: true, get: () => window.__hidden ? "hidden" : "visible"});
  if (start.optedIn) { try { localStorage.setItem("askwright-notify", "1"); } catch (e) {} }
})();"""


def stub_notifications(ctx, perm="default", answer="granted", hidden=False, opted_in=False):
    ctx.add_init_script(NOTIFY_STUB % json.dumps({"perm": perm, "answer": answer, "hidden": hidden, "optedIn": opted_in}))


def add_late_question(folder, qid="late"):
    """Add a copy of title-card under a new id with the real CLI, as an agent would to a served set."""
    _, data = ask.load_set(folder)
    q = json.loads(json.dumps(next(x for x in data["questions"] if x["id"] == "title-card")))
    q.update(id=qid, title="A late question (%s)" % qid, question="Is there a late question (%s)?" % qid)
    f = Path(tempfile.mkdtemp(prefix="askw-add-")) / "late.json"
    f.write_text(json.dumps(q), encoding="utf-8")
    r = subprocess.run([sys.executable, str(ask.__file__), "add", str(folder), str(f), "--no-probe"],
                       capture_output=True, text=True, timeout=60)
    shutil.rmtree(f.parent, ignore_errors=True)
    assert json.loads(r.stdout)["ok"], r.stdout + r.stderr


class PageCase(unittest.TestCase):
    SET = FIX / "good"

    def setUp(self):
        if _why_skip:
            self.skipTest(_why_skip)
        self.dir = copy_set(self.SET)
        self.srv = ask.make_server(self.dir, port=0)
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.url = "http://127.0.0.1:%d/" % self.srv.server_address[1]
        self.errors = []
        self.ctx = _browser.new_context(bypass_csp=True, viewport={"width": 1100, "height": 900})
        self.page = self.ctx.new_page()
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("console", lambda m: m.type == "error" and self.errors.append(m.text))
        self.page.set_default_timeout(10000)

    def tearDown(self):
        if getattr(self, "ctx", None):
            self.ctx.close()
        if getattr(self, "srv", None):
            self.srv.shutdown()
            self.srv.server_close()
            shutil.rmtree(self.dir, ignore_errors=True)

    def open(self):
        self.page.goto(self.url)
        self.page.wait_for_selector("[data-q], h1")
        return self.page

    def qid(self):
        return self.page.get_attribute("[data-q]", "data-q")

    def answers(self):
        return ask.load_answers(self.dir)["answers"]

    def wait_saved(self):
        self.page.wait_for_function("document.querySelector('#save-status').textContent.startsWith('Saved')")

    def axe(self, label):
        if not AXE.exists():
            self.skipTest("tests/vendor/axe.min.js is missing")
        self.page.add_script_tag(path=str(AXE))
        res = self.page.evaluate("async () => (await axe.run(document, {resultTypes: ['violations']})).violations"
                                 ".map(v => ({id: v.id, impact: v.impact, nodes: v.nodes.length}))")
        bad = [v for v in res if v["impact"] in ("serious", "critical")]
        self.assertEqual(bad, [], "%s: axe found %s" % (label, bad))

    def kind(self):
        return next(q for q in ask.load_set(self.dir)[1]["questions"] if q["id"] == self.qid())["kind"]


class DashboardPageTests(PageCase):
    def setUp(self):
        super().setUp()
        self.srv.shutdown()
        self.srv.server_close()
        self.home = tempfile.TemporaryDirectory(prefix="askw-inbox-")
        self.env = mock.patch.dict(os.environ, {"ASKWRIGHT_HOME": self.home.name})
        self.env.start()
        self.srv = ask.make_dashboard_server()
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.url = "http://127.0.0.1:%d/" % self.srv.server_address[1]
        self.other = copy_set(FIX / "good")
        for folder, title, product in ((self.dir, "Film review", "Copilot"), (self.other, "Site review", "Codex")):
            _, data = ask.load_set(folder)
            data.update(title=title, product=product, session="review-session")
            ask.write_json_atomic(folder / "questions.json", data)
            ask.register_set(folder)

    def tearDown(self):
        for folder in (self.dir, self.other):
            subprocess.run([sys.executable, str(ask.__file__), "stop", str(folder)], capture_output=True, timeout=30)
        shutil.rmtree(self.other, ignore_errors=True)
        super().tearDown()
        self.env.stop()
        self.home.cleanup()

    def test_project_filter_and_status_column(self):
        _, data = ask.load_set(self.other)
        data["project"] = "Site work"
        ask.write_json_atomic(self.other / "questions.json", data)
        ask.register_set(self.other)
        ask.ensure_project("Site work", direction="Which hero image?")
        p = self.page
        p.goto(self.url + "sessions")
        p.wait_for_selector("#project-filter option[value=site-work]", state="attached")
        p.check("#show-all")
        p.select_option("#project-filter", "site-work")
        self.assertEqual(p.locator("#sessions .toggle .name").all_inner_texts(), ["Site review"])
        p.select_option("#project-filter", "test-project")
        self.assertEqual(p.locator("#sessions .toggle .name").all_inner_texts(), ["Film review"])
        p.reload()
        p.wait_for_selector("#sessions tbody")
        self.assertEqual(p.locator("#project-filter").input_value(), "test-project")  # remembered per browser
        p.goto(self.url + "sessions?project=site-work")
        p.wait_for_selector("#sessions tbody")
        self.assertEqual(p.locator("#project-filter").input_value(), "site-work")
        p.click("#tab-projects")
        p.wait_for_selector("#projects .status:has-text('Needs direction')")

    def test_projects_show_from_the_browser_copy_and_follow_changes(self):
        _, data = ask.load_set(self.other)
        data["project"] = "Site work"
        ask.write_json_atomic(self.other / "questions.json", data)
        ask.register_set(self.other)
        p = self.page
        p.goto(self.url + "sessions#projects")
        p.wait_for_selector("#projects a[href='/projects/site-work']")
        stored = "() => JSON.parse(localStorage.getItem('askwright-projects')).projects.map(x => x.slug + ':' + x.status)"
        self.assertIn("site-work:active", p.evaluate(stored))
        # The server does not answer: the tab and the menu still list the projects from this browser's copy.
        for api in ("**/api/projects", "**/api/sessions"):
            p.route(api, lambda r: r.abort())
        p.reload()
        p.wait_for_selector("#projects a[href='/projects/site-work']")
        p.click("#menu-btn")
        p.wait_for_selector("#side-menu a[href='/projects/site-work']")
        self.assertEqual(p.locator("#sessions tbody").count(), 0)  # only the projects come from the copy
        # A change on the server reaches the open menu, the tab and the stored copy without a reload.
        p.unroute("**/api/projects")
        p.unroute("**/api/sessions")
        ask.ensure_project("Site work", direction="Which hero image?")
        ask.ensure_project("New work", description="No sets yet")
        p.keyboard.press("Escape")
        p.click("#menu-btn")
        p.wait_for_selector("#side-menu a[href='/projects/new-work']")
        p.wait_for_selector("#projects .status:has-text('Needs direction')")
        self.assertEqual(p.locator("#projects a[href='/projects/new-work']").count(), 0)  # the tab lists projects with sets
        self.assertIn("site-work:needs-direction", p.evaluate(stored))
        self.assertIn("new-work:active", p.evaluate(stored))

    def test_settings_switch_turns_remote_access_on_and_off(self):
        ask.write_json_atomic(Path(self.home.name, "remote.json"),
                              {"enabled": False, "host": "pc.example.ts.net", "owner": "o@example.com",
                               "people": ["f@example.com"]})
        p = self.page
        with mock.patch.object(ask, "tailscale", return_value=""):
            p.goto(self.url + "sessions")
            p.click("#menu-btn")
            p.locator("#side-menu a[href='/settings']").click()
            p.wait_for_selector("#remote-on:not([disabled])")
            self.assertFalse(p.is_checked("#remote-on"))
            p.check("#remote-on")
            p.wait_for_function("document.querySelector('#remote-status').textContent.startsWith('On')")
            self.assertIn("https://pc.example.ts.net:%d/" % self.srv.server_address[1], p.inner_text("#remote-facts"))
            self.assertIn("f@example.com", p.inner_text("#remote-facts"))  # who else On lets back in
            self.assertTrue(ask.load_remote() and self.srv.remote_hub)
            p.uncheck("#remote-on")  # at the computer: no confirm
            p.wait_for_function("document.querySelector('#remote-status').textContent.startsWith('Off')")
        self.assertIsNone(ask.load_remote())
        self.assertEqual(ask.remote_record()["people"], ["f@example.com"])
        self.assertFalse(self.srv.remote_hub)
        self.assertEqual(self.errors, [])
        self.axe("settings page")

    def test_settings_switch_shows_why_turning_on_failed(self):
        ask.write_json_atomic(Path(self.home.name, "remote.json"),
                              {"enabled": False, "host": "pc.example.ts.net", "owner": "o@example.com", "people": []})
        p = self.page
        with mock.patch.object(ask, "tailscale", side_effect=ask.AskError("tailscale serve is waiting on a person")):
            p.goto(self.url + "settings")
            p.wait_for_selector("#remote-on:not([disabled])")
            p.check("#remote-on")
            p.wait_for_selector("#error:not([hidden])")
            self.assertIn("waiting on a person", p.inner_text("#error"))
            self.assertFalse(p.is_checked("#remote-on"))
        self.assertIsNone(ask.load_remote())
        p.reload()
        p.wait_for_selector("#remote-on:not([disabled])")
        self.assertFalse(p.is_checked("#remote-on"))

    def test_settings_switch_off_from_another_device_asks_first(self):
        ask.write_json_atomic(Path(self.home.name, "remote.json"),
                              {"enabled": True, "host": "pc.example.ts.net", "owner": "o@example.com", "people": []})
        self.srv.remote_hub = True
        p = self.page

        def as_remote(route):
            r = route.fetch()
            route.fulfill(response=r, body=json.dumps(dict(r.json(), here=True)))
        p.route("**/api/remote", lambda route: as_remote(route) if route.request.method == "GET" else route.continue_())
        answers = [False, True]
        p.on("dialog", lambda d: d.accept() if answers.pop(0) else d.dismiss())
        with mock.patch.object(ask, "tailscale", return_value=""):
            p.goto(self.url + "settings")
            p.wait_for_selector("#remote-on:not([disabled])")
            p.click("#remote-on")  # dismissed: stays on
            self.assertTrue(p.is_checked("#remote-on"))
            self.assertTrue(ask.load_remote())
            p.click("#remote-on")
            p.wait_for_function("document.querySelector('#remote-status').textContent.includes('Off')")
        self.assertIsNone(ask.load_remote())
        self.assertEqual(self.errors, [])

    def test_hover_underlines_only_the_words(self):
        p = self.page
        p.goto(self.url + "sessions")
        p.wait_for_selector("#sessions .toggle")
        line = "s => getComputedStyle(document.querySelector(s)).textDecorationLine"
        for button, words in (("#sessions .toggle", "#sessions .toggle .name"), ("#sessions .sort", "#sessions .sort .label")):
            p.locator(button).first.hover()
            self.assertEqual(p.evaluate(line, button), "none", button)  # the arrow or chevron gets no underline
            self.assertEqual(p.evaluate(line, words), "underline", words)

    def test_sessions_header_shows_the_icon_beside_the_menu_unlinked(self):
        # The icon sits right of the menu button, before the name; on the sessions page it links nowhere, so it
        # takes the name's blue rather than the teal that marks links and buttons.
        p = self.page
        p.goto(self.url + "sessions")
        icon = p.locator("header .brand > .menu-btn + svg.brand-icon")
        self.assertEqual(p.locator("header .brand a:has(.brand-icon)").count(), 0)
        tile, mark, dot, card, name = p.evaluate("""() => { const c = s => getComputedStyle(document.querySelector(s));
            return [c('.brand-icon .tile').fill, c('.brand-icon .mark').stroke, c('.brand-icon .dot').fill,
                    c('.brand-icon .card').fill, c('header .brand').color]; }""")
        self.assertEqual([tile, mark, dot], [name] * 3)
        self.assertNotEqual(card, tile)
        b, i = p.locator("#menu-btn").bounding_box(), icon.bounding_box()
        self.assertGreaterEqual(i["x"], b["x"] + b["width"])
        self.assertLess(abs((i["y"] + i["height"] / 2) - (b["y"] + b["height"] / 2)), 2)

    def test_unconsumed_tab_lists_read_unused_sets(self):
        ask.append_event(self.other, {"type": "answer"})
        ask.log_use(self.other, "read", "s1")
        p = self.page
        p.goto(self.url + "sessions#unconsumed")
        p.wait_for_selector("#unconsumed tbody")
        self.assertEqual(p.locator("#tab-unconsumed").inner_text(), "Unprocessed (1)")
        self.assertEqual(p.locator("#unconsumed tbody strong").all_inner_texts(), ["Site review"])
        self.assertTrue(p.locator("#stale-warning").is_hidden())  # answered just now: no week warning
        # The action cell stays a table cell, so a hovered row is one colour from edge to edge.
        p.locator("#unconsumed tbody tr.row").hover()
        cells = p.evaluate("""() => [...document.querySelectorAll('#unconsumed tbody tr.row td')]
            .map(td => [getComputedStyle(td).display, getComputedStyle(td).backgroundColor])""")
        self.assertEqual({d for d, _ in cells}, {"table-cell"})
        self.assertEqual(len({bg for _, bg in cells}), 1)
        ask.log_use(self.other, "consumed", "s1", "used")
        p.reload()
        p.wait_for_selector("#unconsumed .empty")
        self.assertEqual(p.locator("#tab-unconsumed").inner_text(), "Unprocessed (0)")

    def expand(self, title):
        toggle = self.page.get_by_role("button", name=title, exact=True)
        if toggle.get_attribute("aria-expanded") != "true":
            toggle.click()

    def open(self):
        self.page.goto(self.url)
        self.page.wait_for_selector("#sessions tbody")
        return self.page

    def test_filters_counts_accessibility_and_phone(self):
        p = self.open()
        self.assertEqual(p.locator("#sessions tbody").count(), 2)
        p.locator("#product").select_option("Codex")
        self.assertEqual(p.locator("#sessions .name").all_text_contents(), ["Site review"])
        p.locator("#product").select_option("")
        p.locator("#search").fill("Film")
        self.assertEqual(p.locator("#sessions .name").all_text_contents(), ["Film review"])
        p.locator("#search").fill("")
        for folder in (self.dir, self.other):
            _, data = ask.load_set(folder)
            for q in data["questions"]:
                q["status"] = "closed"
            ask.write_json_atomic(folder / "questions.json", data)
        p.locator("#refresh").click()
        p.wait_for_selector("#sessions tbody", state="detached")
        p.locator("#show-all").check()
        self.assertEqual(p.locator("#sessions tbody").count(), 2)
        p.locator("#sessions .toggle").first.click()
        self.assertIn("0 need attention", p.locator("#sessions tbody").first.inner_text())
        self.axe("dashboard light")
        p.emulate_media(color_scheme="dark")
        self.axe("dashboard dark")
        p.set_viewport_size({"width": 390, "height": 844})
        self.assertTrue(p.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
        self.assertEqual(self.errors, [])

    def test_links_and_buttons_follow_the_teal_icon(self):
        # Links, the Open questions button and the pressed view take the icon's teal, from CSS variables, in both schemes.
        for scheme, accent in (("light", "rgb(26, 112, 112)"), ("dark", "rgb(127, 209, 207)")):
            self.page.emulate_media(color_scheme=scheme)
            p = self.open()
            p.wait_for_selector("#views button[aria-pressed=true]:not([disabled])")
            got = p.evaluate("""() => {
              const a = document.createElement("a"); a.href = "#"; a.textContent = "x"; document.querySelector("main").append(a);
              const bg = s => getComputedStyle(document.querySelector(s)).backgroundColor;
              return [getComputedStyle(a).color, bg("button.open"), bg("#views button[aria-pressed=true]")]; }""")
            self.assertEqual(got, [accent] * 3, scheme)

    def test_columns_sort_newest_first_by_default(self):
        for folder, when in ((self.dir, "2026-01-01T00:00:00Z"), (self.other, "2026-06-01T00:00:00Z")):
            _, data = ask.load_set(folder)
            data["updated"] = when
            for q in data["questions"]:
                q["updated"] = when
            ask.write_json_atomic(folder / "questions.json", data)
        p = self.open()
        names = lambda: p.locator("#sessions .name").all_text_contents()
        self.assertEqual(names(), ["Site review", "Film review"])
        self.assertEqual(p.locator("th[aria-sort=descending] button").get_attribute("data-sort"), "updated")
        p.click("[data-sort=updated]")
        self.assertEqual(names(), ["Film review", "Site review"])
        p.click("[data-sort=title]")
        self.assertEqual(names(), ["Film review", "Site review"])
        p.click("[data-sort=title]")
        self.assertEqual(names(), ["Site review", "Film review"])
        self.assertEqual(p.locator("th[aria-sort=descending] button").get_attribute("data-sort"), "title")
        p.reload()
        p.wait_for_selector("#sessions tbody")
        self.assertEqual(names(), ["Site review", "Film review"], "sort is remembered")
        p.set_viewport_size({"width": 390, "height": 844})
        self.assertTrue(p.locator("[data-sort=updated]").is_visible(), "sort bar on a phone")
        self.assertTrue(p.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
        self.assertEqual(self.errors, [])

    def test_done_set_quick_action_copies_prompt(self):
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.url.rstrip("/"))
        p = self.open()
        rows = ask.list_sessions()["sessions"]
        for row in rows:
            row.update(pending=0, answered=3, unsure=0, note_only=0, continue_prompt="Continue " + row["title"])
        body = json.dumps({"ok": True, "sessions": rows})
        p.route("**/api/sessions", lambda route: route.fulfill(status=200, content_type="application/json", body=body))
        p.locator("#show-all").check()
        p.locator("#refresh").click()
        p.wait_for_function("document.querySelector('td.action button').textContent === 'Copy prompt'")
        self.assertEqual(p.locator("#sessions .badge").first.inner_text(), "done")
        self.assertEqual(p.locator("#sessions tr.detail:visible").count(), 0)
        p.locator("td.action button").first.click()
        p.wait_for_selector("#toast:not([hidden])")
        self.assertIn("Copied the continue prompt", p.locator("#toast").inner_text())
        self.assertIn("0 not answered, 0 stale (answered before the question changed: not answered, each needs a new answer).",
                      p.evaluate("() => navigator.clipboard.readText()"))
        self.assertEqual(self.errors, [])

    def test_next_five_preview_stays_expanded_after_refresh(self):
        p = self.open()
        card = p.locator("#sessions tbody").filter(has=p.get_by_role("button", name="Film review", exact=True))
        self.expand("Film review")
        preview = card.locator(".preview")
        self.assertFalse(preview.evaluate("el => el.open"))
        preview.locator("summary").focus()
        p.keyboard.press("Enter")
        self.assertTrue(preview.evaluate("el => el.open"))
        row = next(row for row in ask.list_sessions()["sessions"] if row["title"] == "Film review")
        self.assertEqual(preview.locator("li").all_text_contents(), [q["question"] for q in row["next_questions"]])
        self.assertEqual(preview.locator("li").count(), 5)
        self.assertEqual(preview.locator("summary").inner_text(), "Next 5 open questions")
        self.axe("expanded question preview")
        _, data = ask.load_set(self.other)
        data["title"] = "Updated other session"
        ask.write_json_atomic(self.other / "questions.json", data)
        p.locator("#refresh").click()
        p.wait_for_selector("#sessions .name:has-text('Updated other session')")
        self.assertTrue(preview.evaluate("el => el.open"))
        self.assertEqual(self.errors, [])

    def test_snooze_archive_and_restore_persist_across_reload(self):
        p = self.open()
        film = p.locator("#sessions tbody").filter(has=p.get_by_role("button", name="Film review", exact=True))
        self.expand("Film review")
        film.locator(".snooze > summary").click()
        self.assertEqual(film.locator(".snooze-menu button").all_text_contents(),
                         ["1 hour", "4 hours", "1 day", "3 days", "1 week"])
        p.keyboard.press("Escape")
        self.assertFalse(film.locator(".snooze").evaluate("el => el.open"))
        film.locator(".snooze > summary").click()
        film.get_by_role("button", name="1 hour: Film review", exact=True).click()
        p.wait_for_function("!Array.from(document.querySelectorAll('#sessions .name')).some(el => el.textContent === 'Film review')")
        p.locator("#show-all").check()
        self.assertEqual(p.locator("#sessions tbody").count(), 1)
        p.reload()
        p.wait_for_selector("#sessions tbody")
        self.assertEqual(p.locator("#sessions .name").all_text_contents(), ["Site review"])
        p.locator('[data-view="snoozed"]').click()
        self.expand("Film review")
        self.assertTrue(film.get_by_text("Snoozed until", exact=False).is_visible())
        self.axe("snoozed sessions")
        film.get_by_role("button", name="Unsnooze: Film review", exact=True).click()
        p.wait_for_selector("#sessions tbody", state="detached")
        p.locator('[data-view="inbox"]').click()
        film.get_by_role("button", name="Archive: Film review", exact=True).click()
        p.wait_for_function("document.querySelectorAll('#sessions tbody').length === 1")
        p.locator("#show-all").check()
        self.assertEqual(p.locator("#sessions .name").all_text_contents(), ["Site review"])
        p.locator('[data-view="archived"]').click()
        self.assertEqual(p.locator("#sessions .name").all_text_contents(), ["Film review"])
        self.axe("archived sessions")
        film.get_by_role("button", name="Unarchive: Film review", exact=True).click()
        p.wait_for_selector("#sessions tbody", state="detached")
        p.locator('[data-view="inbox"]').click()
        self.assertEqual(p.locator("#sessions tbody").count(), 2)
        self.assertEqual(self.errors, [])

    def test_snooze_expiry_returns_without_reload_and_errors_keep_card(self):
        p = self.open()
        film = p.locator("#sessions tbody").filter(has=p.get_by_role("button", name="Film review", exact=True))
        self.expand("Film review")
        p.route("**/api/session-state", lambda route: route.fulfill(
            status=500, content_type="application/json", body='{"ok":false,"error":"cannot save state"}'))
        film.get_by_role("button", name="Archive: Film review", exact=True).click()
        p.wait_for_selector("#error:visible")
        self.assertIn("cannot save state", p.locator("#error").inner_text())
        self.assertEqual(p.locator("#sessions tbody").count(), 2)
        self.assertTrue(film.get_by_role("button", name="Archive: Film review", exact=True).is_enabled())
        p.unroute("**/api/session-state")
        film.locator(".snooze > summary").click()
        film.get_by_role("button", name="4 hours: Film review", exact=True).click()
        p.wait_for_function("document.querySelectorAll('#sessions tbody').length === 1")
        sid = ask.register_set(self.dir)
        ask.write_json_atomic(ask.state_dir() / "session-state" / (sid + ".json"),
                              {"state": "snoozed", "snoozed_until": time.time() + .2})
        p.wait_for_selector("#sessions .name:has-text('Film review')", timeout=12000)
        self.assertEqual(p.locator("#sessions tbody").count(), 2)

    def test_live_refresh_and_open_stopped_session(self):
        p = self.open()
        _, data = ask.load_set(self.other)
        data["title"] = "Updated title"
        ask.write_json_atomic(self.other / "questions.json", data)
        p.wait_for_selector("#sessions .name:has-text('Updated title')", timeout=12000)
        p.get_by_role("button", name="Open questions: Film review", exact=True).click()
        p.wait_for_selector("[data-q]", timeout=60000)
        self.assertIn("/s/%s/" % ask.set_key(self.dir.resolve()), p.url)  # 0.28.0: same server, same port
        self.assertEqual(self.errors, [])
        more_menu(p)
        p.get_by_role("link", name="All sessions", exact=True).click()
        p.wait_for_selector("#sessions tbody")
        self.assertEqual(p.locator("#sessions tbody").count(), 2)

    def test_empty_missing_and_failed_requests(self):
        p = self.open()
        (self.dir / "questions.json").unlink()
        p.locator("#refresh").click()
        p.wait_for_selector("#show-broken")  # unavailable sessions are hidden until asked for
        p.wait_for_function("() => document.querySelector('#broken-count').textContent === '1'")
        self.assertEqual(p.locator(".session-error").count(), 0)
        p.check("#show-broken")
        p.locator("tr.broken .toggle").click()
        p.wait_for_selector(".session-error")
        self.assertIn("no questions.json", p.locator(".session-error").inner_text())
        p.route("**/api/open", lambda route: route.fulfill(
            status=400, content_type="application/json", body='{"ok":false,"error":"lint failed"}'))
        p.get_by_role("button", name="Open questions: Site review", exact=True).click()
        p.wait_for_selector("#error:visible")
        self.assertIn("lint failed", p.locator("#error").inner_text())
        self.assertTrue(p.get_by_role("button", name="Open questions: Site review", exact=True).is_enabled())
        p.route("**/api/sessions", lambda route: route.fulfill(
            status=200, content_type="application/json", body='{"ok":true,"sessions":[]}'))
        p.locator("#refresh").click()
        p.wait_for_selector("#sessions:has-text('No sessions registered yet')")


    def fake_sessions(self, n):
        now = "2026-11-23T10:00:00Z"
        return [{"id": "s%02d" % i, "title": "Set %02d" % i, "path": "/x/%d" % i, "pending": 1, "answered": 0,
                 "created": now, "last_worked": now, "state": "inbox", "unprocessed": True, "waiting_days": 1,
                 "project": {"slug": "p%d" % (i % 30), "name": "Project %02d" % (i % 30)}} for i in range(n)]

    def test_paging_keeps_place_in_url(self):
        fake = self.fake_sessions(60)
        body = json.dumps({"ok": True, "sessions": fake})
        self.page.route("**/api/sessions", lambda r: r.fulfill(status=200, content_type="application/json", body=body))
        listed = json.dumps(ask.list_projects([dict(r, project=dict(r["project"], path="")) for r in fake]))
        self.page.route("**/api/projects", lambda r: r.fulfill(status=200, content_type="application/json", body=listed))
        p = self.open()
        self.assertEqual(p.locator("#sessions tbody").count(), 25)
        nav = p.locator("#sessions .pager")
        self.assertIn("Showing 1-25 of 60", nav.inner_text())
        nav.get_by_role("button", name="Next").click()
        p.wait_for_selector("#sessions .pager:has-text('Showing 26-50 of 60')")
        self.assertIn("sessions-page=2", p.url)
        p.reload()
        p.wait_for_selector("#sessions .pager:has-text('Showing 26-50 of 60')")
        nav = p.locator("#sessions .pager")
        nav.get_by_label("Rows per page").select_option("100")
        p.wait_for_function("() => document.querySelectorAll('#sessions tbody').length === 60")
        p.click("#tab-projects")
        self.assertEqual(p.locator("#projects .pager").count(), 1)
        self.assertIn("Showing 1-25 of 30", p.locator("#projects .pager").inner_text())
        self.assertEqual(self.errors, [])

    def test_first_load_failure_offers_retry(self):
        state = {"fail": True}
        good = json.dumps({"ok": True, "sessions": self.fake_sessions(2)})
        self.page.route("**/api/sessions", lambda r: r.fulfill(status=500, content_type="application/json",
                        body='{"ok":false,"error":"server down"}') if state["fail"] else
                        r.fulfill(status=200, content_type="application/json", body=good))
        self.page.goto(self.url)
        self.page.wait_for_selector("#error:visible")
        self.assertIn("Cannot load sessions: server down", self.page.locator("#error").inner_text())
        self.assertIsNone(self.page.locator("#sessions").get_attribute("aria-busy"))
        state["fail"] = False
        for sel in ("#search", "#project-filter", "#product", "#show-all", "#show-broken", "#refresh", "[data-view='inbox']"):
            self.assertTrue(self.page.locator(sel).is_disabled(), sel + " is usable before any sessions loaded")
        self.page.locator("#error .retry").click()
        self.page.wait_for_selector("#sessions tbody")
        self.page.wait_for_selector("#error", state="hidden")
        for sel in ("#search", "#project-filter", "#product", "#show-all", "#show-broken", "#refresh", "[data-view='inbox']"):
            self.assertTrue(self.page.locator(sel).is_enabled(), sel + " stayed disabled after the load")

    def test_every_script_and_style_is_served(self):
        # A server older than its page files 404s a script the HTML names, and the page silently stops drawing.
        p = self.open()
        for src in p.locator("script[src], link[rel=stylesheet]").evaluate_all(
                "els => els.map(e => e.src || e.href)"):
            self.assertEqual(p.request.get(src).status, 200, src)

    def test_main_area_is_86rem_wide_on_a_large_screen(self):
        self.page.set_viewport_size({"width": 1800, "height": 900})
        p = self.open()
        rem = p.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)")
        self.assertAlmostEqual(p.evaluate("document.querySelector('main').getBoundingClientRect().width"), 86 * rem, delta=1)

    def test_stale_server_shows_restart_line(self):
        body = json.dumps({"ok": True, "sessions": self.fake_sessions(2), "server_version": "0.1.0", "stale": "9.9.9"})
        self.page.route("**/api/sessions", lambda r: r.fulfill(status=200, content_type="application/json", body=body))
        p = self.open()
        p.wait_for_selector("#stale:visible")
        self.assertIn("ask.py dashboard", p.locator("#stale").inner_text())

    def test_title_sums_inbox_pending_and_notifies_once(self):
        # Seven open questions in each fixture copy; the tab shows the Inbox total and rises after ask.py add.
        stub_notifications(self.ctx, perm="granted", hidden=True, opted_in=True)
        p = self.page
        p.goto(self.url + "sessions")
        p.wait_for_function("document.title === '(14) askwright | All sessions'")
        self.assertTrue(p.locator("#notify").is_visible())
        self.assertEqual(p.locator("#notify").inner_text(), "Notifications on")
        self.axe("dashboard with the notify button")
        self.assertEqual(p.evaluate("window.__notes.length"), 0)  # never on the first load
        add_late_question(self.dir)
        p.wait_for_function("document.title === '(15) askwright | All sessions'", timeout=15000)
        notes = p.evaluate("window.__notes")
        self.assertEqual(len(notes), 1, notes)
        self.assertEqual(notes[0]["body"], "1 new question in Film review")
        self.assertEqual(notes[0]["tag"], "askwright-sessions")
        p.wait_for_timeout(6000)  # the next 5 s poll finds nothing new
        self.assertEqual(p.evaluate("window.__notes.length"), 1)
        self.assertEqual(self.errors, [])

    def test_notify_button_hidden_when_blocked(self):
        stub_notifications(self.ctx, perm="denied")
        p = self.page
        p.goto(self.url + "sessions")
        p.wait_for_function("document.title.startsWith('(14) ')")
        self.assertTrue(p.locator("#notify").is_hidden())
        self.assertIn("blocked", p.locator("#notify").get_attribute("title"))

    def test_project_title_counts_open_questions(self):
        self.serve(sets=3, answered=2)
        p = self.page
        p.wait_for_selector("#sets .set-card")
        self.assertEqual(p.title(), "(3) askwright | Reel")
        p.goto("about:blank")
        self.serve(answered=2)
        p.wait_for_selector("#sets:has-text('No open questions')")
        self.assertEqual(p.title(), "askwright | Reel")

    def project(self, sets, answered=0, links=None):
        # `sets` sets with an open question, then `answered` sets with none.
        now = "2026-11-23T10:00:00Z"
        return {"name": "Reel", "slug": "reel", "status": "active", "description": "", "goals": [], "timeline": [],
                "prompt_files": [], "handoffs": [], "repos": [], "dirs": [], "created": now, "last_worked": now,
                "first_prompt": None, "last_prompt": None, "prompt_runs": 0, "pending": sets, "answered": answered,
                "links": links or {}, "sets": [{"id": "s%d" % i, "title": "Set %d" % i, "pending": int(i < sets),
                                                "answered": 1, "created": now, "last_worked": now}
                                               for i in range(sets + answered)]}

    def serve(self, fail=None, sets=0, answered=0, links=None):
        state = {"fail": fail}
        def handler(route):
            if state["fail"]:
                return route.fulfill(status=500, content_type="application/json", body='{"ok":false,"error":"%s"}' % state["fail"])
            route.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "project": self.project(sets, answered, links)}))
        self.page.route("**/api/project?*", handler)
        self.page.goto(self.url + "projects/reel")
        return state

    def test_breadcrumb_starts_with_the_askwright_icon(self):
        self.serve(sets=1)
        p = self.page
        p.wait_for_selector("#sets .set-card")
        home = p.locator("nav.crumbs a").first
        self.assertEqual(home.get_attribute("href"), "/sessions")
        self.assertEqual(home.get_attribute("aria-label"), "All sessions")
        self.assertEqual(home.locator("img").get_attribute("src"), "/favicon.svg")
        self.assertTrue(p.evaluate("document.querySelector('nav.crumbs .home img').naturalWidth > 0"))
        self.assertNotIn("All sessions", p.locator("nav.crumbs").inner_text())

    def test_sets_page_and_empty_state(self):
        self.serve(sets=30)
        p = self.page
        p.wait_for_selector("#sets .pager:has-text('Showing 1-25 of 30')")
        self.assertEqual(p.locator("#sets .set-card").count(), 25)
        p.locator("#sets .pager").get_by_role("button", name="Next").click()
        p.wait_for_function("() => document.querySelectorAll('#sets .set-card').length === 5")
        self.assertIn("sets-page=2", p.url)

    def test_breadcrumb_ends_with_this_project_and_no_grindwright_link(self):
        # A bare "grindwright" link right after "Projects" read as the name of the current project.
        self.serve(sets=1, links={"grindwright": "/grind/reel/"})
        p = self.page
        p.wait_for_selector("#sets .set-card")
        p.wait_for_function("document.querySelector('#crumb-name').textContent === 'Reel'")
        crumbs = p.locator("nav.crumbs")
        self.assertTrue(" ".join(crumbs.inner_text().split()).endswith("/ Projects / Reel"))  # the first step may be an icon
        self.assertEqual(crumbs.locator("[aria-current=page]").inner_text(), "Reel")
        self.assertEqual(crumbs.locator("a").count(), 2)
        self.assertEqual(p.locator("a[href='/grind/reel/']").count(), 0)
        self.assertEqual(p.locator("a", has_text="grindwright").count(), 0)

    def test_completed_sets_hidden_until_show_completed(self):
        self.serve(sets=2, answered=3)
        p = self.page
        p.wait_for_selector("#sets .set-card")
        self.assertEqual(p.locator("#sets .set-card").count(), 2)
        toggle = p.locator("#show-answered")
        head = p.locator(".section-head h2").bounding_box()
        box = toggle.bounding_box()
        self.assertLess(abs((box["y"] + box["height"] / 2) - (head["y"] + head["height"] / 2)), 3)  # one line, centred
        self.assertGreater(box["x"], head["x"] + head["width"])  # at the right
        self.assertEqual(toggle.inner_text().strip(), "Show Completed")
        self.assertTrue(toggle.locator(".eye-open").is_visible())
        self.assertTrue(toggle.locator(".eye-closed").is_hidden())
        toggle.click()
        self.assertEqual(p.locator("#sets .set-card").count(), 5)
        self.assertEqual(toggle.inner_text().strip(), "Hide Completed")
        self.assertTrue(toggle.locator(".eye-closed").is_visible())
        self.assertTrue(toggle.locator(".eye-open").is_hidden())
        p.wait_for_timeout(16000)  # the 15 s refresh redraws the list and keeps the choice
        self.assertEqual(p.locator("#sets .set-card").count(), 5)
        toggle.click()
        self.assertEqual(p.locator("#sets .set-card").count(), 2)

    def test_only_completed_sets_says_so_and_none_completed_hides_the_toggle(self):
        self.serve(answered=2)
        p = self.page
        p.wait_for_selector("#sets:has-text('No open questions')")
        self.assertIn("2 completed sets are hidden", p.locator("#sets").inner_text())
        p.click("#show-answered")
        self.assertEqual(p.locator("#sets .set-card").count(), 2)
        p.goto("about:blank")
        self.serve(sets=1)
        p.wait_for_selector("#sets .set-card")
        self.assertTrue(p.locator("#show-answered").is_hidden())

    def test_tabs_keyboard_and_address(self):
        self.serve(sets=1)
        p = self.page
        p.wait_for_selector("#sets .set-card")
        self.assertEqual(p.locator("[role=tab][aria-selected=true]").inner_text(), "Questions")
        self.assertTrue(p.locator("#panel-agents").is_hidden())
        self.assertTrue(p.locator("#panel-tracking").is_hidden())
        p.focus("#tab-questions")
        p.keyboard.press("ArrowRight")
        self.assertEqual(p.evaluate("document.activeElement.id"), "tab-agents")
        self.assertTrue(p.locator("#running-h").is_visible())
        self.assertTrue(p.locator("#panel-questions").is_hidden())
        p.keyboard.press("ArrowLeft")
        p.keyboard.press("ArrowLeft")
        self.assertEqual(p.evaluate("document.activeElement.id"), "tab-tracking")
        self.assertTrue(p.locator("#goals-h").is_visible())
        self.assertTrue(p.url.endswith("#tracking"))
        p.goto("about:blank")
        p.goto(self.url + "projects/reel#agents")
        p.wait_for_selector("#panel-agents:visible")
        self.assertEqual(p.locator("[role=tab][aria-selected=true]").inner_text(), "Agents")

    def test_empty_and_error_with_retry(self):
        state = self.serve(fail="boom")
        p = self.page
        p.wait_for_selector("#error .retry")
        self.assertIn("boom", p.locator("#error").inner_text())
        self.assertEqual(p.locator("#name").inner_text(), "Project could not be loaded")
        state["fail"] = None
        p.locator("#error .retry").click()
        p.wait_for_selector("#sets:has-text('No question sets yet')")
        self.assertTrue(p.locator("#error").is_hidden())


class GenericPageTests(PageCase):
    """Hold for any valid set: the fixture by default, or ASKW_SET."""

    SET = Path(os.environ["ASKW_SET"]) if os.environ.get("ASKW_SET") else FIX / "good"

    def test_one_question_per_screen_nothing_preselected(self):
        p = self.open()
        self.assertEqual(p.locator("[data-q]").count(), 1)
        self.assertEqual(p.locator("input[type=radio]:checked, input[type=checkbox]:checked").count(), 0)
        self.assertTrue(p.locator("h1").inner_text().strip().endswith("?"))
        self.assertEqual(self.errors, [])

    def test_keyboard_only_to_all_done(self):
        p = self.open()
        study = ask.is_study(ask.load_set(self.dir)[1])
        p.locator("h1").focus()
        seen = []
        for _ in range(40):
            if p.locator("[data-q]").count() == 0:
                break
            seen.append(self.qid())
            if study and self.kind() == "text":
                p.locator("#ans-text").focus()
                p.keyboard.type("An answer typed with the keyboard.")
            else:
                p.keyboard.press("u" if self.kind() in ("rank", "text") else "1")
            p.locator("h1").focus()
            p.keyboard.press("n")
            p.wait_for_timeout(150)
        self.assertEqual(p.locator("h1").inner_text(), "Check your answers")
        # A hint left out when everything is answered must not reach the page as the text "null".
        self.assertNotIn("null", p.locator("main").inner_text())
        if not study:
            self.assertEqual(p.locator("#finish-copy").inner_text(), "Copy prompt to continue")
        self.wait_saved()
        p.get_by_role("button", name="Submit my answers" if study else "All done").focus()
        p.keyboard.press("Enter")
        p.wait_for_selector("h1:has-text('Your score')" if study else ".done-msg:has-text('Thank you')")
        st = ask.summarize(self.dir)
        self.assertTrue(st["done"])
        self.assertEqual(st["unanswered"], [], st)
        self.assertEqual(len(seen), len(set(seen)), "a question came round twice: %s" % seen)

    def test_media_plays(self):
        _, data = ask.load_set(self.dir)
        if not any(ask.media_type(m.get("src", ""), m.get("type")) == "video"
                   for q in data["questions"] for m in q.get("media") or []):
            self.skipTest("no video in this set")
        p = self.open()
        for _ in range(40):
            if p.locator("[data-q] .media video").count():
                break
            if p.locator("[data-q]").count() == 0:
                self.skipTest("no video in this set")
            p.click("#btn-next")
            p.wait_for_timeout(100)
        else:
            self.skipTest("no video in this set")  # Next cycles through unanswered questions, so it never ends
        v = p.locator("[data-q] .media video").first
        p.wait_for_function("document.querySelector('.media video').readyState >= 2")
        t0 = v.evaluate("v => v.currentTime")
        v.evaluate("v => { v.muted = true; return v.play(); }")
        p.wait_for_function("t => document.querySelector('.media video').currentTime > t + 0.2", arg=t0)

    def test_primary_button_follows_the_teal_icon(self):
        for scheme, accent in (("light", "rgb(26, 112, 112)"), ("dark", "rgb(127, 209, 207)")):
            self.page.emulate_media(color_scheme=scheme)
            p = self.open()
            self.assertEqual(p.evaluate("getComputedStyle(document.querySelector('#btn-next')).backgroundColor"), accent, scheme)

    def test_axe_each_screen_both_themes(self):
        for scheme in ("light", "dark"):
            self.page.emulate_media(color_scheme=scheme)
            p = self.open()
            self.axe(scheme + " question")
            p.keyboard.press("o")
            p.wait_for_selector("h1:has-text('All questions')")
            self.axe(scheme + " overview")
            p.click("#btn-next")
            p.wait_for_selector("h1:has-text('Check your answers')")
            self.axe(scheme + " finish")


class FixturePageTests(PageCase):
    def go(self, qid):
        p = self.page
        for _ in range(20):
            if self.qid() == qid:
                return
            p.click("#btn-next")
            p.wait_for_timeout(100)
        self.fail("never reached %s" % qid)

    def test_one_page_width_for_text_media_and_bars(self):
        # The question page lines up on its widest part (72rem): no column narrower than the media or the top bar.
        self.page.set_viewport_size({"width": 1800, "height": 1000})
        p = self.open()
        rem = p.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)")
        boxes = p.evaluate("""() => Object.fromEntries(['.wrap', '.top .bar', '.bottom .bar', '[data-q] .media'].map(s => {
            const el = document.querySelector(s); if (!el) return [s, null];
            const r = el.getBoundingClientRect(); return [s, [r.left, r.right]]; }))""")
        left, right = boxes[".wrap"]
        self.assertAlmostEqual(right - left, 72 * rem, delta=1)
        for sel in (".top .bar", ".bottom .bar"):
            self.assertAlmostEqual(boxes[sel][0], left, delta=1, msg=sel)
            self.assertAlmostEqual(boxes[sel][1], right, delta=1, msg=sel)
        self.assertIsNotNone(boxes["[data-q] .media"])
        m = boxes["[data-q] .media"]
        self.assertGreaterEqual(m[0], left - 1)
        self.assertLessEqual(m[1], right + 1)

    def walk_to_finish(self, skip_first=False):
        # Answers each question in turn (leaving the first blank if asked) and returns the order they were seen.
        p, seen, first = self.page, [], self.qid()
        for _ in range(40):
            if p.locator("[data-q]").count() == 0:
                break
            if not (skip_first and self.qid() == first):
                p.keyboard.press("u" if self.kind() in ("rank", "text") else "1")
            if self.qid() not in seen:
                seen.append(self.qid())
            p.locator("h1").focus()
            p.keyboard.press("n")
            p.wait_for_timeout(150)
        self.assertEqual(p.locator("h1").inner_text(), "Check your answers")
        return seen

    def test_back_from_finish_retraces_the_order_seen(self):
        p = self.open()
        p.locator("h1").focus()
        seen = self.walk_to_finish()
        for want in reversed(seen[-3:]):
            p.click("#btn-back")
            self.assertEqual(self.qid(), want)
        self.assertEqual(self.errors, [])

    def test_back_from_finish_goes_to_a_missed_question_first(self):
        p = self.open()
        p.locator("h1").focus()
        seen = self.walk_to_finish(skip_first=True)
        p.click("#btn-back")
        self.assertEqual(self.qid(), seen[0])  # the blank one, though others were seen after it
        p.click("#btn-back")
        self.assertEqual(self.qid(), seen[-1])
        self.assertEqual(self.errors, [])

    def test_compare_sides_revealed_after_pick(self):
        p = self.open()
        self.assertEqual(self.qid(), "arrow")
        self.assertEqual(p.locator(".opt[data-oid=t2] .label").inner_text(), "Left")
        self.assertIn("My guess: Right", p.locator(".guess").inner_text())
        p.keyboard.press("1")
        p.wait_for_selector(".opt[data-oid=t2] .label:has-text('Left (Take 2)')")
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "t2")

    def test_answered_leave_the_line_and_come_back(self):
        p = self.open()
        p.keyboard.press("1")
        self.wait_saved()
        p.click("#btn-next")
        p.click("#btn-next")
        p.click("#btn-back")
        p.click("#btn-back")
        self.assertEqual(self.qid(), "arrow")  # Back still reaches it, read-only
        self.assertTrue(p.locator("#ans input").first.is_disabled())
        p.click("text=Change")
        self.assertFalse(p.locator("#ans input").first.is_disabled())
        for _ in range(12):  # Next never comes back round to the answered question
            p.click("#btn-next")
            p.wait_for_timeout(80)
            if p.locator("[data-q]").count() == 0:
                break
            self.assertNotEqual(self.qid(), "arrow")
        p.click("#btn-answered")
        p.keyboard.press("o")
        p.click(".tasks a:has-text('The arrow shot')")
        self.assertEqual(self.qid(), "arrow")

    def test_show_if(self):
        p = self.open()
        p.keyboard.press("4")  # Neither: redo the shot
        self.wait_saved()
        self.assertIn("redo", p.locator("#btn-next").inner_text().lower())
        p.click("#btn-next")
        self.assertEqual(self.qid(), "redo-how")

    def test_low_guess_hidden_and_reveal_recorded(self):
        p = self.open()
        self.go("music")
        self.assertEqual(p.locator("#guess-line").count(), 0)
        p.click("text=Show my guess")
        p.wait_for_selector("#guess-line")
        self.wait_saved()
        p.keyboard.press("2")
        self.wait_saved()
        r = {a["qid"]: a for a in ask.read_answers(self.dir)["answers"]}
        self.assertTrue(r["music"]["guess_revealed_before_pick"])
        self.assertTrue(r["music"]["matched_guess"])

    def test_note_without_choice_is_note_only(self):
        p = self.open()
        self.go("music")
        p.click(".note summary")
        p.fill("#note", "the tone clips at the end")
        self.wait_saved()
        p.click("#btn-next")
        p.wait_for_selector(".prompt")
        p.click("text=Go on without picking")
        p.wait_for_timeout(200)
        self.assertNotEqual(self.qid(), "music")
        self.assertEqual(self.answers()["music"]["state"], "note_only")
        self.assertIn("music", ask.summarize(self.dir)["note_only"])

    def test_paste_image_lands_in_attachments(self):
        p = self.open()
        p.evaluate("""b64 => {
            const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
            const dt = new DataTransfer();
            dt.items.add(new File([bytes], 'shot.png', {type: 'image/png'}));
            document.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true}));
        }""", base64.b64encode(PNG).decode())
        p.wait_for_selector(".atts img")
        self.wait_saved()
        self.assertEqual((self.dir / "attachments" / "arrow-1.png").read_bytes(), PNG)
        self.assertEqual(self.answers()["arrow"]["attachments"], ["attachments/arrow-1.png"])
        p.set_input_files(".note input[type=file]", str(FIX / "media" / "swatch.png"))
        p.wait_for_selector(".atts figure:nth-child(2) img")

    def test_timecoded_note(self):
        p = self.open()
        p.wait_for_function("document.querySelector('.media video').readyState >= 2")
        p.evaluate("() => { const v = document.querySelector('.media video'); v.muted = true; return v.play(); }")
        p.wait_for_function("document.querySelector('.media video').currentTime > 0.7")
        p.click(".note summary")
        p.click("#note")
        p.keyboard.type("x")
        self.assertTrue(p.evaluate("document.querySelector('.media video').paused"))
        p.click("text=Tie this note to")
        self.wait_saved()
        self.assertGreater(self.answers()["arrow"]["timecodes"][0]["t"], 0.5)

    def test_resume_line_names_what_is_left(self):
        p = self.open()
        p.keyboard.press("1")
        self.wait_saved()
        time.sleep(1.1)
        p.reload()
        p.wait_for_selector("#notice:not([hidden])")
        txt = p.locator("#notice").inner_text()
        self.assertIn("Welcome back", txt)
        self.assertIn("Music under the intro", txt)
        self.assertNotIn("The arrow shot,", txt)
        self.assertEqual(self.qid(), "music")

    def stale_arrow(self):
        """The fixture's arrow question is at rev 2: an answer given to rev 1 answered its earlier version."""
        ask.write_json_atomic(self.dir / "answers.json", {"askwright": 1, "rev": 2, "answers": {
            "arrow": {"choice": "t5", "note": "the second take reads better", "q_rev": 1, "rev": 1, "state": "answered"},
            "music": {"choice": "tone", "q_rev": 1, "rev": 2, "state": "answered"}}})

    def test_answer_to_an_earlier_version_needs_a_new_answer(self):
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.url.rstrip("/"))
        self.stale_arrow()
        for scheme in ("light", "dark"):
            self.page.emulate_media(color_scheme=scheme)
            p = self.open()
            self.assertEqual(self.qid(), "arrow")  # back in the line, first
            self.axe(scheme + " earlier answer")
        self.assertEqual(p.locator("#ans input:checked").count(), 0)  # nothing of the earlier answer is filled in
        self.assertEqual(p.locator("#note").input_value(), "")
        box = p.locator(".earlier").inner_text()
        self.assertIn("YOUR ANSWER TO THE EARLIER VERSION OF THIS QUESTION", box.upper())
        self.assertIn("You answered: Take 5", box)
        self.assertIn("Your note: the second take reads better", box)
        self.assertEqual(p.locator("#progress .counts").get_attribute("aria-label"), "1 answered, 6 left")
        p.keyboard.press("o")
        self.assertEqual(p.locator(".tasks li:has(a:text-is('The arrow shot')) .tag").inner_text(), "Changed, needs a new answer")
        p.click("#btn-next")
        p.wait_for_selector("h1:has-text('Check your answers')")
        self.assertIn("1 changed since you answered", p.locator("main > p").first.inner_text())
        self.assertIn("1 question changed after you answered it and needs a new answer: The arrow shot.",
                      p.locator("#stale-line").inner_text())
        self.assertNotIn("primary", p.get_attribute("#all-done", "class"))  # not offered as complete
        self.axe("finish with a changed question")
        p.click("#finish-copy")
        p.wait_for_selector("#toast:not([hidden])")
        self.assertIn("1 answered, 0 not sure, 0 note only, 5 not answered, 1 stale (answered before the question changed: "
                      "not answered, each needs a new answer).", p.evaluate("() => navigator.clipboard.readText()"))
        p.click("#answer-stale")
        self.assertEqual(self.qid(), "arrow")
        p.keyboard.press("1")
        self.wait_saved()
        new = self.answers()["arrow"]
        self.assertEqual((new["choice"], new["q_rev"], new["note"]), ("t2", 2, ""))  # the new answer starts empty
        self.assertTrue(p.locator(".earlier").is_visible())  # still there to read while answering
        p.keyboard.press("o")
        p.click("#btn-next")
        p.wait_for_selector("h1:has-text('Check your answers')")
        self.assertEqual(p.locator("#stale-line").count(), 0)
        self.assertIn("primary", p.get_attribute("#all-done", "class"))
        self.assertEqual(ask.summarize(self.dir)["stale"], [])
        self.assertEqual(self.errors, [])

    def test_welcome_back_says_a_question_changed(self):
        self.stale_arrow()
        self.open()
        for _ in range(50):  # the first visit is recorded before the page is opened again
            if any(e.get("type") == "visit" for e in ask.load_events(self.dir)):
                break
            time.sleep(0.1)
        p = self.open()
        p.wait_for_selector("#notice:not([hidden])")
        txt = p.locator("#notice").inner_text()
        self.assertIn("6 left: The arrow shot,", txt)
        self.assertIn("1 of them changed after you answered it and needs a new answer.", txt)

    def test_question_replaced_while_open_asks_again(self):
        p = self.open()
        p.keyboard.press("1")
        self.wait_saved()
        _, data = ask.load_set(self.dir)
        q = json.loads(json.dumps(next(x for x in data["questions"] if x["id"] == "arrow")))
        q["options"][0]["label"] = "The regraded take"
        f = Path(tempfile.mkdtemp(prefix="askw-add-")) / "arrow.json"
        f.write_text(json.dumps(q), encoding="utf-8")
        r = subprocess.run([sys.executable, str(ask.__file__), "add", str(self.dir), str(f), "--replace", "--no-probe"],
                           capture_output=True, text=True, timeout=60)
        shutil.rmtree(f.parent, ignore_errors=True)
        self.assertTrue(json.loads(r.stdout)["ok"], r.stdout + r.stderr)
        p.evaluate("() => window.dispatchEvent(new Event('focus'))")
        p.wait_for_selector("#notice:has-text('1 question you answered was changed and needs a new answer')", timeout=25000)
        self.assertEqual(self.qid(), "arrow")
        self.assertEqual(p.locator("#ans input:checked").count(), 0)
        self.assertFalse(p.locator("#ans input").first.is_disabled())  # open to answer, not read-only
        box = p.locator(".earlier").inner_text()
        self.assertIn("You answered: Take 2", box)  # by the label it had when it was picked
        self.assertNotIn("regraded", box)
        self.assertEqual(self.errors, [])

    def test_one_pager_and_rank_and_text(self):
        p = self.open()
        self.go("render")
        self.assertFalse(p.locator("details.onepager").evaluate("el => el.open"))
        p.locator("details.onepager summary").click()
        self.assertTrue(p.locator("details.onepager[open] table").first.is_visible())
        self.assertIn("every", p.locator(".onepager strong").first.inner_text())
        p.keyboard.press("o")
        p.click(".tasks a:has-text('Running order')")
        p.click("[aria-label='Move The field report up']")
        p.click("text=Use this order")
        self.wait_saved()
        self.assertEqual(self.answers()["order"]["order"], ["field", "news", "weather"])
        p.keyboard.press("o")
        p.click(".tasks a:has-text('Title card')")
        p.fill("#ans-text", "The Test Reel")
        self.wait_saved()
        self.assertEqual(self.answers()["title-card"]["state"], "answered")

    def test_poll_shows_added_questions(self):
        p = self.open()
        d, data = ask.load_set(self.dir)
        q = json.loads(json.dumps(next(x for x in data["questions"] if x["id"] == "title-card")))
        q.update(id="late", title="A late question", question="Is there a late question?")
        data["questions"].append(q)
        ask.write_json_atomic(self.dir / "questions.json", data)
        p.evaluate("() => window.dispatchEvent(new Event('focus'))")
        p.wait_for_selector("#notice:has-text('1 question was added')", timeout=25000)

    def test_bars_whole_at_laptop_and_phone_width(self):
        # 0.2.0's score meter reused the class "bar" and squashed both bars to an 8 px clipped pill.
        p = self.open()
        for width in (1100, 390):
            p.set_viewport_size({"width": width, "height": 800})
            p.wait_for_function("w => document.querySelector('#more').hidden === (w > 1120)", arg=width)  # 70rem
            got = p.evaluate("""() => [...document.querySelectorAll('.top .bar, .bottom .bar')].map(b => ({
                h: b.getBoundingClientRect().height, clipped: b.scrollHeight > b.clientHeight + 1,
                kids: [...b.querySelectorAll('button:not([hidden])')].filter(k => getComputedStyle(k).display !== 'none' && k.checkVisibility())
                  .map(k => k.getBoundingClientRect()).every(r => r.height >= 36 && r.right <= innerWidth)}))""")
            self.assertEqual(len(got), 2)
            for bar in got:
                self.assertGreaterEqual(bar["h"], 44, "width %d: %s" % (width, got))
                self.assertFalse(bar["clipped"], "width %d: %s" % (width, got))
                self.assertTrue(bar["kids"], "width %d: a button is squashed or off screen" % width)
            line = p.evaluate("() => { const t = document.querySelector('#set-title');"
                              " return t.getBoundingClientRect().height <= parseFloat(getComputedStyle(t).lineHeight) + 1; }")
            self.assertTrue(line, "width %d: the set title wrapped" % width)

    def test_question_page_load_failure_offers_retry(self):
        state = {"fail": True}
        self.page.route("**/api/set", lambda r: r.fulfill(status=503, content_type="application/json",
                        body='{"ok":false,"error":"busy"}') if state["fail"] else r.continue_())
        self.page.goto(self.url)
        self.page.wait_for_selector("h1:has-text('could not be loaded')")
        self.assertIsNone(self.page.locator("#main").get_attribute("aria-busy"))
        state["fail"] = False
        self.page.locator("#main .retry").click()
        self.page.wait_for_selector("[data-q]")

    def test_no_console_errors_with_csp(self):
        self.csp_clean()

    def csp_clean(self):
        ctx = _browser.new_context()
        page = ctx.new_page()
        errs = []
        page.on("console", lambda m: m.type == "error" and errs.append(m.text))
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(self.url)
        page.wait_for_selector("[data-q]")
        page.keyboard.press("o")
        page.wait_for_timeout(300)
        ctx.close()
        self.assertEqual(errs, [])

class SideMenuTests(PageCase):
    def test_menu_opens_lists_links_and_recent_and_closes(self):
        p = self.open()
        p.wait_for_function("document.querySelector('#set-title').textContent !== 'Loading the questions\u2026'")
        title = p.inner_text("#set-title")
        self.assertEqual(p.get_attribute("#menu-btn", "aria-expanded"), "false")
        p.click("#menu-btn")
        menu = p.locator("#side-menu")
        menu.wait_for(state="visible")
        self.assertEqual(p.get_attribute("#menu-btn", "aria-expanded"), "true")
        self.assertEqual(p.evaluate("getComputedStyle(document.querySelector('#side-menu')).transitionProperty"), "transform")
        for href in ("/sessions", "/sessions#projects", "/sessions#unconsumed"):
            self.assertEqual(menu.locator('a[href="%s"]' % href).count(), 1, href)
        self.assertEqual(menu.get_by_role("button", name="All questions").count(), 1)
        self.assertEqual(menu.locator("section:has(h2:text('Projects')) a[href='/sessions#projects']").count(), 1)
        heights = menu.locator("li > a, li > button").evaluate_all("els => els.map(e => e.getBoundingClientRect().height)")
        self.assertTrue(all(h <= 36 for h in heights), heights)  # one line per item
        recent = menu.locator("section:has(h2:text('Recent')) a")
        self.assertTrue(recent.first.inner_text().startswith(title))
        self.assertEqual(recent.first.get_attribute("aria-current"), "page")
        p.wait_for_function("!document.querySelector('#side-menu').textContent.includes('Loading')")
        self.axe("side menu open")
        p.keyboard.press("o")  # single-key shortcuts stay off while the menu is open
        self.assertTrue(menu.is_visible())
        p.keyboard.press("Escape")
        menu.wait_for(state="hidden")
        self.assertEqual(p.evaluate("document.activeElement.id"), "menu-btn")
        p.click("#menu-btn")
        menu.get_by_role("button", name="All questions").click()
        menu.wait_for(state="hidden")
        self.assertEqual(self.errors, [])

    def test_menu_api_lists_only_tools_that_exist(self):
        with mock.patch.object(ask, "steerwright_script", return_value=None), mock.patch.object(ask, "steerwright_url", return_value=None):
            self.assertEqual(ask.menu_tools(True), {"tools": [], "settings": "/settings"})
            self.assertEqual(ask.menu_tools(False)["settings"], "")
        req = urllib.request.Request(self.url + "api/menu", headers={"X-Ask-Token": self.srv.token})
        self.assertIn("tools", json.loads(urllib.request.urlopen(req, timeout=10).read()))
        with self.assertRaises(urllib.error.HTTPError):
            urllib.request.urlopen(self.url + "api/menu", timeout=10)

    def test_remote_menu_hides_the_owners_pages(self):
        def add_flag(route):
            r = route.fetch()
            route.fulfill(response=r, body=json.dumps(dict(r.json(), remote=True)))
        self.page.route("**/api/set", add_flag)
        p = self.open()
        p.wait_for_function("document.body.dataset.remote === '1'")
        p.click("#menu-btn")
        menu = p.locator("#side-menu")
        menu.wait_for(state="visible")
        self.assertEqual(menu.locator('a[href^="/sessions"]').count(), 0)
        self.assertEqual(menu.locator("h2:text('Tools')").count(), 0)


class RemotePageTests(PageCase):
    def test_remote_page_hides_links_to_the_owners_other_work(self):
        def add_flag(route):
            r = route.fetch()
            route.fulfill(response=r, body=json.dumps(dict(r.json(), remote=True, project={"name": "Some project"})))
        self.page.route("**/api/set", add_flag)
        p = self.open()
        self.assertEqual(self.errors, [])
        self.assertFalse(p.locator('a[href="/sessions"]').first.is_visible())
        self.assertIsNone(p.get_attribute("#project-line", "href"))

    def test_held_answer_tells_the_person(self):
        p = self.open()
        p.route("**/api/answer", lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps(
            {"ok": True, "rev": 1, "answer": {"state": "held", "rev": 1, "held": ["secrets"]}})))
        p.locator("[data-q] input[type=radio]").first.check(force=True)
        p.wait_for_function("document.body.textContent.includes('look at this answer')")


class GalleryPageTests(PageCase):
    def setUp(self):
        super().setUp()
        if not getattr(self, "srv", None):
            return
        image = self.dir / "case.svg"
        image.write_text(
            '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1600">'
            '<rect width="1000" height="1600" fill="teal"/></svg>', encoding="utf-8")
        _, data = ask.load_set(self.dir)
        question = data["questions"][0]
        question.update(kind="choice", media=[
            {"src": "case.svg", "alt": "Example %d" % i, "label": "Example %d: " % i + "Long case label " * 8,
             "caption": "Comparison case %d" % i} for i in range(1, 4)
        ], one_pager=[{"type": "text", "text": "Extra context for the decision."}])
        ask.write_json_atomic(self.dir / "questions.json", data)

    def test_gallery_navigation_does_not_answer_or_change_question(self):
        p = self.open()
        gallery = p.get_by_role("region", name="Review cases")
        self.assertEqual(gallery.locator("img").count(), 1)
        self.assertIn("Case 1 of 3", gallery.inner_text())
        self.assertTrue(p.get_by_role("button", name="Previous case").is_disabled())
        p.get_by_role("button", name="Next case").click()
        self.assertEqual(gallery.locator("img").get_attribute("alt"), "Example 2")
        gallery.focus()
        p.keyboard.press("ArrowRight")
        self.assertIn("Case 3 of 3", gallery.inner_text())
        self.assertTrue(p.get_by_role("button", name="Next case").is_disabled())
        p.keyboard.press("ArrowRight")
        self.assertEqual(self.qid(), "arrow")
        p.keyboard.press("ArrowLeft")
        self.assertIn("Case 2 of 3", gallery.inner_text())
        p.get_by_label("Go to case").select_option("0")
        self.assertIn("Case 1 of 3", gallery.inner_text())
        self.assertEqual(self.answers(), {})
        self.assertEqual(p.locator("#ans input:checked").count(), 0)
        self.assertEqual(self.errors, [])

    def test_hover_shows_large_copy_beside_small_picture(self):
        p = self.open()
        img = p.locator("#main img").first
        img.evaluate("i => { i.style.width = '20px'; i.style.height = 'auto'; }")
        p.wait_for_function("document.querySelector('#main img').complete")
        zoom = p.locator("#hover-zoom")
        self.assertTrue(zoom.is_hidden())
        img.hover()
        self.assertTrue(zoom.is_visible())
        zb, ib = zoom.bounding_box(), img.bounding_box()
        self.assertGreater(zb["width"], ib["width"] * 1.3)
        self.assertTrue(zb["x"] >= ib["x"] + ib["width"] or zb["x"] + zb["width"] <= ib["x"])
        p.mouse.move(1, 1)
        self.assertTrue(zoom.is_hidden())
        self.assertEqual(self.errors, [])

    def test_enlarge_button_opens_picture_in_modal_without_picking(self):
        p = self.open()
        p.wait_for_function("document.querySelector('#main img').complete")
        fig = p.locator("#main figure.zoomable").first
        fig.evaluate("f => f.classList.remove('small')")
        fig.locator(".enlarge").click()
        box = p.locator("#lightbox")
        self.assertTrue(box.is_visible())
        self.assertTrue(p.evaluate("document.querySelector('#lightbox').open"))
        self.assertEqual(p.locator("#ans input:checked").count(), 0)
        p.keyboard.press("Escape")
        self.assertFalse(p.evaluate("document.querySelector('#lightbox').open"))
        p.locator("#main figure.zoomable img").first.dblclick()
        self.assertTrue(box.is_visible())
        box.click()
        self.assertFalse(p.evaluate("document.querySelector('#lightbox').open"))
        self.assertEqual(self.errors, [])

    def test_gallery_position_survives_question_navigation(self):
        p = self.open()
        p.get_by_label("Go to case").select_option("2")
        p.click("#btn-next")
        self.assertNotEqual(self.qid(), "arrow")
        p.click("#btn-back")
        self.assertEqual(self.qid(), "arrow")
        self.assertIn("Case 3 of 3", p.locator(".gallery-count").inner_text())

    def test_background_collapses_and_remembers_expansion(self):
        p = self.open()
        background = p.locator("details.onepager")
        self.assertFalse(background.evaluate("el => el.open"))
        background.locator("summary").focus()
        p.keyboard.press("Enter")
        self.assertTrue(background.evaluate("el => el.open"))
        p.click("#btn-next")
        p.click("#btn-back")
        self.assertTrue(p.locator("details.onepager").evaluate("el => el.open"))
        p.locator("details.onepager summary").click()
        self.assertFalse(p.locator("details.onepager").evaluate("el => el.open"))

    def test_gallery_is_bounded_and_accessible_on_desktop_and_phone(self):
        for width, height in ((1100, 900), (390, 844)):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": height})
                p = self.open()
                p.wait_for_function("document.querySelector('.gallery img').naturalWidth > 0")
                image = p.locator(".gallery img").bounding_box()
                self.assertLessEqual(image["height"], height * .58 + 1)
                self.assertLessEqual(p.evaluate("document.documentElement.scrollWidth"), width)
                self.assertLess(p.locator("#ans").bounding_box()["y"], height * 1.6)
                self.axe("gallery at %d" % width)

    def test_explicit_stack_preserves_simultaneous_images(self):
        _, data = ask.load_set(self.dir)
        data["questions"][0]["media_layout"] = "stack"
        ask.write_json_atomic(self.dir / "questions.json", data)
        p = self.open()
        self.assertEqual(p.locator(".gallery").count(), 0)
        self.assertEqual(p.locator(".media img").count(), 3)

    def test_two_image_gallery_can_be_requested(self):
        _, data = ask.load_set(self.dir)
        data["questions"][0]["media"] = data["questions"][0]["media"][:2]
        data["questions"][0]["media_layout"] = "gallery"
        ask.write_json_atomic(self.dir / "questions.json", data)
        p = self.open()
        self.assertIn("Case 1 of 2", p.locator(".gallery-count").inner_text())

    def test_grid_shows_every_image_at_once(self):
        _, data = ask.load_set(self.dir)
        data["questions"][0]["media_layout"] = "grid"
        ask.write_json_atomic(self.dir / "questions.json", data)
        p = self.open()
        self.assertEqual(p.locator(".gallery").count(), 0)
        self.assertEqual(p.locator(".media-grid img").count(), len(data["questions"][0]["media"]))

    def test_single_frame_keeps_full_size_access(self):
        _, data = ask.load_set(self.dir)
        data["questions"][0]["media"] = data["questions"][0]["media"][:1]
        ask.write_json_atomic(self.dir / "questions.json", data)
        p = self.open()
        self.assertEqual(p.locator(".gallery").count(), 0)
        self.assertEqual(p.locator(".media img").count(), 1)
        link = p.get_by_role("link", name="Open full-size image", exact=True)
        self.assertTrue(link.is_visible())
        self.assertEqual(link.get_attribute("target"), "_blank")


class RefsAndTabsTests(PageCase):
    def setUp(self):
        super().setUp()
        path = self.dir / "questions.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        q = next(x for x in data["questions"] if x["id"] == "music")
        data["questions"] = [q]
        q["refs"] = [{"label": "Test here", "path": ".", "note": "Press `Play`."},
                     {"label": "Gone", "path": "no/such/dir"},
                     {"label": "Repo", "url": "https://github.com/o/r"}]
        data["tabs"] = [{"label": "Balance data", "blocks": [{"type": "text", "text": "Numbers here"},
                                                            {"type": "image", "src": "swatch.png", "alt": "Swatch"}]}]
        path.write_text(json.dumps(data), encoding="utf-8")

    def test_refs_list_folder_and_link(self):
        p = self.open()
        refs = p.locator(".refs li")
        self.assertEqual(refs.count(), 3)
        self.assertIn(str(self.dir.resolve()), refs.nth(0).locator(".ref-path").inner_text())
        self.assertEqual(refs.nth(0).locator("button:has-text('Open folder')").count(), 1)
        self.assertEqual(refs.nth(1).locator("button:has-text('Open folder')").count(), 0)
        self.assertIn("not found here", refs.nth(1).inner_text())
        self.assertEqual(refs.nth(2).locator("a").get_attribute("href"), "https://github.com/o/r")
        self.assertEqual(refs.nth(2).locator("a").get_attribute("rel"), "noopener noreferrer")

    def test_tab_switch_keeps_draft_and_blocks_digit_keys(self):
        p = self.open()
        p.click(".note summary")
        p.fill("#note", "half a thought")
        p.click("role=tab[name='Balance data']")
        self.assertTrue(p.locator("text=Numbers here").is_visible())
        self.assertFalse(p.locator("#ans").is_visible())
        p.wait_for_function("document.querySelector('.tab-panel img')?.naturalWidth > 0")
        self.assertTrue(p.locator("h1").is_visible())
        p.locator("[role=tabpanel]:not([hidden])").focus()
        p.keyboard.press("1")
        self.assertEqual(p.locator("#ans input:checked").count(), 0)
        p.locator("role=tab[name='Balance data']").focus()
        p.keyboard.press("ArrowLeft")
        self.assertTrue(p.locator("#ans").is_visible())
        self.assertEqual(p.input_value("#note"), "half a thought")
        p.locator("h1").focus()
        p.keyboard.press("1")
        self.assertEqual(p.locator("#ans input:checked").count(), 1)


class GitHubPageTests(PageCase):
    def test_github_set_offers_post_answers_on_finish(self):
        # 0.26.0: a set pulled from a GitHub comment can post its answers back from the finish screen.
        _, data = ask.load_set(self.dir)
        ask.write_json_atomic(self.dir / "answers.json", {"askwright": 1, "rev": 1, "answers": {
            q["id"]: {"choice": "unsure", "rev": 1} for q in data["questions"]}})
        ask.write_json_atomic(self.dir / "github.json", {"repo": "o/r", "number": 7})
        p = self.open()
        self.assertEqual(p.locator("h1").inner_text(), "Check your answers")
        self.assertEqual(p.locator("#gh-reply").inner_text(), "Post answers to GitHub")
        self.assertIn("o/r#7", p.locator("main").inner_text())
        self.assertEqual(self.errors, [])


class ContinueAgentPageTests(PageCase):
    """The "Continue with agent" box on the finish screen: ticked when the agent can be reached, disabled with the
    reason when it cannot, and its state sent with All done."""

    def finish(self, state=None):
        _, data = ask.load_set(self.dir)
        ask.write_json_atomic(self.dir / "answers.json", {"askwright": 1, "rev": 1, "answers": {
            q["id"]: {"choice": "unsure", "rev": 1} for q in data["questions"]}})
        if state:
            for name, fake in (("agent_state", lambda d, data: state),
                               ("continue_agent", lambda d: dict(state, continued=True,
                                                                 detail='The agent\'s session "s" is continuing.'))):
                p = mock.patch.object(ask, name, fake)
                p.start()
                self.addCleanup(p.stop)
        p = self.open()
        self.assertEqual(p.locator("h1").inner_text(), "Check your answers")
        p.wait_for_function("!document.querySelector('#continue-agent-why').textContent.startsWith('Looking')")
        return p

    def last_done(self):
        for _ in range(50):
            ev = [e for e in ask.load_events(self.dir) if e.get("type") == "done"]
            if ev:
                return ev[-1]
            time.sleep(0.1)
        self.fail("no All done recorded")

    def test_unlinked_set_disables_the_box_with_the_reason(self):
        p = self.finish()
        box = p.locator("#continue-agent")
        self.assertTrue(box.is_disabled())
        self.assertFalse(box.is_checked())
        self.assertIn("does not record", p.locator("#continue-agent-why").inner_text())
        p.get_by_role("button", name="All done").click()
        p.wait_for_selector(".done-msg:has-text('Thank you')")
        self.assertNotIn("continue", self.last_done())
        self.assertEqual(self.errors, [])

    def test_ticked_by_default_and_continues_the_agent(self):
        p = self.finish({"ok": True, "available": True, "how": "resume", "detail": "All done resumes it."})
        box = p.get_by_label("Continue with agent")
        self.assertTrue(box.is_checked())
        self.assertFalse(box.is_disabled())
        p.get_by_role("button", name="All done").click()
        p.wait_for_selector(".done-msg:has-text('is continuing')")
        self.assertIs(self.last_done()["continue"], True)
        self.axe("finish with the agent box")
        self.assertEqual(self.errors, [])

    def test_unticking_leaves_the_agent_to_the_person(self):
        p = self.finish({"ok": True, "available": True, "how": "resume", "detail": "All done resumes it."})
        p.get_by_label("Continue with agent").uncheck()
        p.get_by_role("button", name="All done").click()
        p.wait_for_selector(".done-msg:has-text('continue the agent yourself')")
        self.assertIs(self.last_done()["continue"], False)
        self.assertEqual(self.errors, [])

    def test_open_in_vscode_opens_the_session_with_the_prompt(self):
        sid = "c16ce6d2-66d4-4d06-8503-eb755ba28fed"
        sent = []
        p = mock.patch.object(ask, "open_in_vscode", lambda d, prompt: sent.append(prompt) or {"ok": True, "opened": True})
        p.start()
        self.addCleanup(p.stop)
        p = self.finish({"ok": True, "available": False, "vscode": sid, "detail": "It is open in its tab."})
        btn = p.get_by_role("button", name="Open in VS Code")
        self.assertTrue(btn.is_visible())
        btn.click()
        p.wait_for_selector("#toast:has-text('Opening the session in VS Code')")
        self.assertIn(str(ask.load_set(self.dir)[0].name), sent[0])  # the continue prompt, pointing at the set
        p.get_by_role("button", name="All done").click()
        p.wait_for_selector(".done-msg:has-text('Press Open in VS Code below')")
        self.axe("finish with Open in VS Code")
        self.assertEqual(self.errors, [])

    def test_no_vscode_link_for_other_sessions(self):
        p = self.finish({"ok": True, "available": True, "how": "resume", "detail": "All done resumes it."})
        self.assertTrue(p.locator("#open-vscode").is_hidden())
        self.assertTrue(p.locator("#open-desktop").is_hidden())
        self.assertEqual(self.errors, [])

    def remote_as(self, owner):
        def flag(route):
            r = route.fetch()
            route.fulfill(response=r, body=json.dumps(dict(r.json(), remote=True, owner=owner)))
        self.page.route("**/api/set", flag)

    def test_remote_owner_gets_the_box_and_others_do_not(self):
        self.remote_as(True)
        p = self.finish({"ok": True, "available": True, "how": "resume", "detail": "All done continues the agent on your computer."})
        self.assertTrue(p.get_by_label("Continue with agent").is_checked())
        self.assertIn("on your computer", p.locator("#continue-agent-why").inner_text())
        self.assertEqual(self.errors, [])

    def test_remote_person_who_is_not_the_owner_sees_why_not(self):
        self.remote_as(False)
        _, data = ask.load_set(self.dir)
        ask.write_json_atomic(self.dir / "answers.json", {"askwright": 1, "rev": 1, "answers": {
            q["id"]: {"choice": "unsure", "rev": 1} for q in data["questions"]}})
        p = self.open()
        self.assertTrue(p.locator("#continue-agent").is_disabled())
        self.assertIn("Only the computer that asked", p.locator("#continue-agent-why").inner_text())
        self.assertEqual(self.errors, [])

    def test_open_in_claude_desktop_copies_the_prompt(self):
        opened = []
        p = mock.patch.object(ask, "open_in_desktop", lambda d: opened.append(d) or {"ok": True, "opened": True})
        p.start()
        self.addCleanup(p.stop)
        p = self.finish({"ok": True, "available": False, "desktop": "c16ce6d2-66d4-4d06-8503-eb755ba28fed",
                         "detail": "It is open in its window."})
        self.assertTrue(p.locator("#open-vscode").is_hidden())
        p.get_by_role("button", name="Open in Claude Desktop").click()
        p.wait_for_selector("#toast:has-text('Opening the session in Claude Desktop')")
        self.assertEqual(len(opened), 1)
        p.get_by_role("button", name="All done").click()
        p.wait_for_selector(".done-msg:has-text('Press Open in Claude Desktop below')")
        self.assertEqual(self.errors, [])


    def test_open_in_terminal_unticks_the_box(self):
        opened = []
        p = mock.patch.object(ask, "open_in_terminal", lambda d, prompt: opened.append(prompt) or {"ok": True, "opened": True})
        p.start()
        self.addCleanup(p.stop)
        p = self.finish({"ok": True, "available": True, "how": "resume", "terminal": "c16ce6d2-66d4-4d06-8503-eb755ba28fed",
                         "detail": "All done resumes it."})
        self.assertTrue(p.locator("#continue-agent").is_checked())
        p.get_by_role("button", name="Open in Claude CLI").click()
        p.wait_for_selector("#toast:has-text('Opening the session in Claude Code')")
        self.assertEqual(len(opened), 1)
        self.assertIn("ask.py", opened[0])  # the continue prompt goes with it
        self.assertFalse(p.locator("#continue-agent").is_checked())
        p.get_by_role("button", name="All done").click()
        p.wait_for_selector(".done-msg:has-text('Press Open in Claude CLI below')")
        self.assertNotIn("continue", self.last_done())  # the box was off: All done starts nothing
        self.assertEqual(self.errors, [])


class SkipOptionTests(PageCase):
    def test_skip_options_answer_without_a_note(self):
        # "Question irrelevant or obsolete" and "Won't answer" close a question; "Not sure" leaves it open.
        p = self.open()
        self.assertEqual(p.locator("#ans input[value=unsure]").count(), 0)  # one menu, not a row each
        self.assertFalse(p.locator("details.note").get_attribute("open") is not None)
        p.select_option("#extra", "other")
        self.assertTrue(p.locator("#note").is_visible())  # Something else opens the note pane
        p.select_option("#extra", "decline")
        for _ in range(50):
            ans = ask.read_answers(self.dir)["answers"]
            if any(r["choice"] == "decline" and r["state"] == "answered" for r in ans):
                break
            time.sleep(0.1)
        else:
            self.fail("decline was not saved as answered")
        self.assertEqual(self.errors, [])


class ClickMediaTests(PageCase):
    """0.9.0: click a picture, or the Pick button under a clip or sound, to pick the option it stands for."""

    def with_arrow(self, **fields):
        _, data = ask.load_set(self.dir)
        q = next(x for x in data["questions"] if x["id"] == "arrow")
        q.update(fields)
        ask.write_json_atomic(self.dir / "questions.json", data)
        return self.open()

    def test_hover_scales_up_a_picture_whose_file_is_small(self):
        # 96 px card icons drawn at their own size still get a large copy (0.25.2).
        p = self.with_arrow(media=[{"src": "swatch.png", "alt": "take A"}])
        img = p.locator("#main img").first
        p.wait_for_function("document.querySelector('#main img').complete")
        self.assertEqual(img.evaluate("i => i.naturalWidth"), 64)
        img.hover()
        zoom = p.locator("#hover-zoom")
        self.assertTrue(zoom.is_visible())
        self.assertGreater(zoom.bounding_box()["width"], img.bounding_box()["width"] * 1.3)
        self.assertEqual(self.errors, [])

    def test_click_image_picks_its_side(self):
        p = self.with_arrow(media=[{"src": "swatch.png", "alt": "take A"}, {"src": "swatch.png", "alt": "take B"}])
        figs = p.locator("figure.pickable")
        self.assertEqual(figs.count(), 2)
        figs.nth(1).locator("img").click()
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "t5")  # sides.right
        self.assertIn("picked", figs.nth(1).get_attribute("class"))
        figs.nth(0).locator("img").click()
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "t2")

    def test_click_half_of_side_by_side_image_picks_that_side(self):
        p = self.with_arrow(media=[{"src": "swatch.png", "alt": "both takes"}])
        img = p.locator("figure.side-pickable img")
        # measure only after the image has decoded: a box taken before layout is narrow,
        # so 80% of it landed in the left half (flaky 't2' != 't5' in CI)
        img.evaluate("el => el.decode ? el.decode() : null")
        p.wait_for_function("el => el.complete && el.naturalWidth > 0", arg=img.element_handle())

        def click_at(frac):
            box = img.bounding_box()
            img.click(position={"x": box["width"] * frac, "y": box["height"] / 2})

        click_at(0.8)
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "t5")  # sides.right
        click_at(0.2)
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "t2")

    def test_side_by_side_clip_gets_left_and_right_pick_buttons(self):
        p = self.open()
        self.assertEqual(p.locator(".side-picks .media-pick").count(), 2)
        p.click(".side-picks .media-pick >> nth=1")
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "t5")

    def test_media_option_field_and_answered_question(self):
        p = self.with_arrow(sides=None, media=[{"src": "tone.wav", "label": "A", "option": "tie"},
                                               {"src": "tone.wav", "label": "B", "option": "redo"}])
        p.click(".bench-row >> nth=1 >> .media-pick")
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "redo")
        p.reload()
        p.wait_for_selector("[data-q]")
        p.keyboard.press("o")
        p.click(".tasks a >> text=The arrow shot")
        p.click(".bench-row >> nth=0 >> .media-pick")  # an answered question reopens for editing
        self.wait_saved()
        self.assertEqual(self.answers()["arrow"]["choice"], "tie")

    def test_no_pick_targets_on_plain_media(self):
        p = self.open()
        p.keyboard.press("o")
        p.click(".tasks a >> text=%s" % next(q["title"] for q in ask.load_set(self.dir)[1]["questions"] if q["id"] == "pace"))
        p.wait_for_selector("[data-q=pace]")
        self.assertEqual(p.locator(".pickable, .media-pick").count(), 0)


class ListenPageTests(PageCase):
    """0.7.0: the listen bench, audio on options, the project label and the copy-continue-prompt button."""

    def setUp(self):
        super().setUp()
        if not getattr(self, "srv", None):
            return
        import math
        import struct
        import wave
        for name, hz in (("v1.wav", 330), ("v2.wav", 440), ("v3.wav", 550)):
            with wave.open(str(self.dir / name), "wb") as w:  # 4 s quiet tones: long enough to switch mid-clip
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(8000)
                w.writeframes(b"".join(struct.pack("<h", int(800 * math.sin(2 * math.pi * hz * i / 8000)))
                                       for i in range(8000 * 4)))
        _, data = ask.load_set(self.dir)
        data["project"] = {"name": "Test reel", "path": "/work/reel"}
        q = next(x for x in data["questions"] if x["id"] == "arrow")
        q.update(kind="choice", sides=None, media_layout="listen", look_for=["Which voice sounds tired at 2.0 s?"],
                 media=[{"src": "v1.wav", "label": "Voice one", "text": "We ride at dawn."},
                        {"src": "v2.wav", "label": "Voice two", "caption": "Slower read"},
                        {"src": "v3.wav", "label": "Voice three"}])
        q.pop("sides")
        q["options"][0]["media"] = [{"src": "v1.wav", "label": "Take 2 voice"}]
        ask.write_json_atomic(self.dir / "questions.json", data)

    def paused(self):
        return self.page.evaluate("() => [...document.querySelectorAll('.bench audio')].map(a => a.paused)")

    def test_bench_rows_and_one_clip_at_a_time(self):
        p = self.open()
        bench = p.get_by_role("region", name="Listen and compare")
        self.assertEqual(bench.locator(".bench-row").count(), 3)
        self.assertEqual(p.locator(".bench audio[controls]").count(), 0)
        self.assertIn("We ride at dawn.", bench.inner_text())
        self.assertIn("What to listen for", p.locator(".look h2").text_content())
        p.get_by_role("button", name="Play Voice one").click()
        p.wait_for_function("() => !document.querySelectorAll('.bench audio')[0].paused")
        p.get_by_role("button", name="Play Voice two").click()
        p.wait_for_function("() => !document.querySelectorAll('.bench audio')[1].paused")
        self.assertEqual(self.paused(), [True, False, True])
        self.assertEqual(p.get_by_role("button", name="Pause Voice two").get_attribute("aria-pressed"), "true")
        self.assertEqual(self.answers(), {})
        self.assertEqual(self.errors, [])

    def test_shift_number_and_ab_switch_keep_position(self):
        p = self.open()
        p.locator("h1").focus()
        p.keyboard.press("Shift+Digit1")
        p.wait_for_function("() => document.querySelectorAll('.bench audio')[0].currentTime > 1")
        self.assertEqual(p.locator("#ans input:checked").count(), 0)  # Shift+1 plays, it does not pick option 1
        p.keyboard.press("b")
        p.wait_for_function("() => !document.querySelectorAll('.bench audio')[1].paused")
        t = p.evaluate("() => document.querySelectorAll('.bench audio')[1].currentTime")
        self.assertGreater(t, 0.9)
        self.assertEqual(self.paused(), [True, False, True])
        p.wait_for_selector(".bench-row.playing[data-clip='1']")
        p.locator(".bench-seek").nth(2).fill("500")
        self.assertAlmostEqual(p.evaluate("() => document.querySelectorAll('.bench audio')[2].currentTime"), 2.0, delta=0.2)

    def test_option_sound_plays_without_picking(self):
        p = self.open()
        btn = p.get_by_role("button", name="Play the sample for this option: Take 2 voice")
        btn.click()
        p.wait_for_function("() => !document.querySelector('.opt-sound audio').paused")
        self.assertEqual(p.locator("#ans input:checked").count(), 0)
        p.get_by_role("button", name="Play Voice three").click()
        p.wait_for_function("() => document.querySelector('.opt-sound audio').paused")

    def test_compare_bench_hides_takes_until_pick(self):
        _, data = ask.load_set(self.dir)
        q = next(x for x in data["questions"] if x["id"] == "arrow")
        q.update(kind="compare", sides={"left": "t2", "right": "t5", "randomized": True},
                 media=[{"src": "v1.wav", "option": "t2"}, {"src": "v2.wav", "option": "t5"}])
        ask.write_json_atomic(self.dir / "questions.json", data)
        p = self.open()
        self.assertEqual(p.locator(".bench-label").all_inner_texts(), ["Left", "Right"])
        p.click(".opt[data-oid='t5']")
        self.wait_saved()
        self.assertEqual(p.locator(".bench-label").all_inner_texts(), ["Left (Take 2)", "Right (Take 5)"])

    def test_askwright_icon_left_of_the_project_name_replaces_all_sessions(self):
        p = self.open()
        home = p.locator("#home-link")
        self.assertEqual(home.get_attribute("href"), "/sessions")
        self.assertEqual(home.get_attribute("aria-label"), "All sessions")
        self.assertTrue(home.is_visible())
        line, icon = p.locator("#project-line").bounding_box(), home.locator("img").bounding_box()
        self.assertLessEqual(icon["x"] + icon["width"], line["x"])
        self.assertLess(abs((icon["y"] + icon["height"] / 2) - (line["y"] + line["height"] / 2)), 1)
        menu = p.locator("#menu-btn").bounding_box()  # the menu button leads the row, the icon follows it
        self.assertLess(abs(menu["x"] - p.locator("#set-title").bounding_box()["x"]), 1)
        self.assertLessEqual(menu["x"] + menu["width"], icon["x"])
        self.assertEqual(p.locator("#top-links a[href='/sessions'], #more-menu a[href='/sessions']").count(), 0)
        self.assertEqual(p.get_by_text("All sessions", exact=True).count(), 0)

    def test_project_label_and_copy_prompt(self):
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.url.rstrip("/"))
        plans = self.dir / "ai-docs" / "plans"
        plans.mkdir(parents=True)
        nxt = plans / "2026-10-31-reel-continue-prompt.md"
        nxt.write_text("Carry on.", encoding="utf-8")
        p = self.open()
        self.assertEqual(p.locator("#project-line").inner_text().lower(), "project: test reel")
        self.assertIn("Test reel · Pick the takes", p.locator(".context-line").inner_text())
        p.click(".opt[data-oid='t5']")
        self.wait_saved()
        more_menu(p)
        p.get_by_role("button", name="Copy continue prompt").click()
        p.wait_for_selector("#toast:not([hidden])")
        text = p.evaluate("() => navigator.clipboard.readText()")
        self.assertIn("Continue Test reel (project folder: /work/reel)", text)
        self.assertIn('read "%s"' % self.dir.resolve(), text)
        self.assertIn("1 answered", text)
        self.assertTrue(text.endswith("\nExecute " + nxt.resolve().as_posix()), text[-200:])

    def test_copy_falls_back_without_clipboard_api(self):
        p = self.open()
        p.evaluate("() => { Object.defineProperty(navigator, 'clipboard', {value: {writeText: () => Promise.reject(new Error('no'))}});"
                   " window.__copied = null; document.execCommand = (c) => { window.__copied = document.activeElement.value; return true; }; }")
        more_menu(p)
        p.get_by_role("button", name="Copy continue prompt").click()
        p.wait_for_selector("#toast:not([hidden])")
        self.assertIn("Continue Test reel", p.evaluate("() => window.__copied"))
        self.assertNotIn("Could not", p.locator("#toast").inner_text())

    def test_dashboard_card_shows_project_and_copies(self):
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.url.rstrip("/"))
        ask.register_set(self.dir)
        p = self.page
        p.goto(self.url + "sessions")
        card = p.locator("#sessions tbody").first
        card.wait_for()
        self.assertIn("Test reel", card.locator(".proj").text_content())
        card.locator(".toggle").click()
        card.get_by_role("button", name="Copy continue prompt").first.click()
        p.wait_for_selector("#toast:not([hidden])")
        self.assertIn("Continue Test reel", p.evaluate("() => navigator.clipboard.readText()"))

    def test_bench_fits_and_passes_axe_on_phone(self):
        for width, height in ((1100, 900), (390, 844)):
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": height})
                p = self.open()
                self.assertLessEqual(p.evaluate("document.documentElement.scrollWidth"), width)
                for box in (p.locator(".bench-play").nth(i).bounding_box() for i in range(3)):
                    self.assertGreaterEqual(box["height"], 44)
                self.axe("listen bench at %d" % width)


class StudyPageTests(PageCase):
    """Study mode (a quiz): no key before submit, the review after it, grading shown at the next poll, try again."""

    SET = FIX / "study"

    def pick(self, qid, label):
        p = self.page
        p.keyboard.press("o")
        p.click(".tasks a >> text=%s" % next(q["title"] for q in ask.load_set(self.dir)[1]["questions"] if q["id"] == qid))
        p.click(".opt:has-text('%s')" % label)
        self.wait_saved()

    def submit(self):
        p = self.page
        p.locator("h1").focus()  # keys do nothing while the answer box has focus
        p.keyboard.press("o")
        p.click("#btn-next")
        p.wait_for_selector("h1:has-text('Check your answers')")
        p.click("text=Submit my answers")
        p.wait_for_selector("h1:has-text('Your score')")

    def test_no_key_extras_guess_or_note_before_submit(self):
        p = self.open()
        html = p.content()
        for secret in ("Half of 8 is 8 divided by 2", "The sun heats sea water", "Splitting into fewer pieces"):
            self.assertNotIn(secret, html)
        self.assertEqual(p.locator("#extra, .guess, #note").count(), 0)
        values = p.eval_on_selector_all("input[type=radio]", "els => els.map(e => e.value)")
        self.assertEqual(sorted(values), ["o1", "o2", "o3", "o4"])  # real ids ("four") would hint at the answer
        self.assertIn("Fractions", p.locator(".caption").inner_text())
        self.assertEqual(p.locator("input[type=radio]:checked").count(), 0)
        self.assertEqual(self.errors, [])

    def test_submit_review_grade_and_try_again(self):
        p = self.open()
        self.pick("frac-half", "4 slices")
        self.pick("water-cond", "Water leaks through the glass")
        p.keyboard.press("o")
        p.click(".tasks a >> text=Explain the cycle")
        p.fill("#ans-text", "The sun evaporates sea water and it rains.")
        self.wait_saved()
        self.submit()
        self.assertIn("1 / 6", p.locator(".score-big").inner_text())
        self.assertIn("waiting for grading", p.locator(".notice-line").inner_text())
        self.assertEqual(p.locator(".topics tbody tr").count(), 2)
        self.assertEqual(p.locator(".topics .weak").count(), 2)
        wrong = p.locator(".rv[data-rq=water-cond]")
        self.assertIn("Not right", wrong.locator(".verdict").inner_text())
        self.assertIn("Water leaks through the glass", wrong.locator(".opt-rv.mine").inner_text())
        self.assertIn("Glass does not let water through", wrong.locator(".opt-rv.mine").inner_text())
        self.assertIn("cools, and its water vapor", wrong.locator(".opt-rv.right").inner_text())
        self.assertTrue(wrong.locator("details.others[open]").is_visible())
        self.assertIn("Waiting for grading", p.locator(".rv[data-rq=water-explain] .verdict").inner_text())
        right = p.locator(".rv[data-rq=frac-half]")
        self.assertIn("Your answer, and the right one", right.inner_text())
        p.click("text=Show only the ones to fix")
        self.assertEqual(p.locator(".rv[data-rq=frac-half]").count(), 0)
        p.click("text=Show every question")
        for scheme in ("light", "dark"):
            p.emulate_media(color_scheme=scheme)
            self.axe(scheme + " review")
        p.reload()  # the review survives a reload: the attempt is submitted on disk
        p.wait_for_selector("h1:has-text('Your score')")
        res = ask.load_results(self.dir)
        att = res["attempts"][-1]
        att["grades"] = {"water-explain": {"points": 1, "feedback": "Say where the vapor condenses."}}
        att["score"] = ask.study_score(ask.load_set(self.dir)[1], att["answers"], att["grades"])
        ask.write_json_atomic(self.dir / "results.json", res)
        p.evaluate("() => window.dispatchEvent(new Event('focus'))")
        p.wait_for_selector(".rv[data-rq=water-explain] .verdict:has-text('Part right')")
        self.assertIn("Say where the vapor condenses.", p.locator(".rv[data-rq=water-explain]").inner_text())
        self.assertIn("2 / 6", p.locator(".score-big").inner_text())
        p.click("text=Try again")
        p.wait_for_selector("[data-q]")
        self.assertEqual(p.locator("input[type=radio]:checked").count(), 0)
        self.assertEqual([a["n"] for a in ask.load_results(self.dir)["attempts"]], [1, 2])
        self.assertEqual(self.answers(), {})
        self.assertEqual(self.errors, [])

    def test_figure_draws_under_the_csp(self):
        ctx = _browser.new_context()  # the real CSP, not bypassed: figures are data URLs the policy allows
        page = ctx.new_page()
        page.goto(self.url)
        page.wait_for_selector("[data-q]")
        page.keyboard.press("o")
        page.click(".tasks a >> text=The bigger fraction")
        page.wait_for_selector("[data-q] .media img")
        ok = page.evaluate("() => { const i = document.querySelector('[data-q] .media img'); "
                           "return i.complete && i.naturalWidth > 0 && i.alt.length > 0; }")
        ctx.close()
        self.assertTrue(ok)

    def test_review_fits_a_phone(self):
        self.ctx.close()
        self.ctx = _browser.new_context(bypass_csp=True, viewport={"width": 375, "height": 740}, is_mobile=True)
        self.page = self.ctx.new_page()
        p = self.open()
        self.pick("frac-compare", "1/8")
        self.submit()
        wide = p.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        self.assertLessEqual(wide, 0)
        self.assertTrue(p.locator(".rv[data-rq=frac-compare] .opt-rv.right").is_visible())

    def test_no_console_errors_with_csp(self):
        FixturePageTests.csp_clean(self)


class PixelsPageTests(PageCase):
    SET = FIX / "pixels"

    def px(self, x, y):
        box = self.page.locator(".px-canvas").bounding_box()
        return box["x"] + x * 8 + 4, box["y"] + y * 8 + 4

    def test_click_drag_erase_undo_and_save(self):
        p = self.open()
        p.wait_for_function("document.querySelector('.px-canvas').width === 64 * 8")
        self.assertEqual(p.evaluate("getComputedStyle(document.querySelector('.px-canvas')).imageRendering"), "pixelated")
        p.mouse.click(*self.px(1, 2))
        p.mouse.move(*self.px(40, 5))
        p.mouse.down()
        p.mouse.move(*self.px(42, 5), steps=6)
        p.mouse.up()
        p.check("input[name='px-tool-snow'][value='remove']")
        p.mouse.click(*self.px(10, 10))
        p.mouse.click(*self.px(10, 10), button="right")
        self.wait_saved()
        a = self.answers()["snow"]
        self.assertEqual(a["pixels"], {"add": [[1, 2], [40, 5], [41, 5], [42, 5]]})
        self.assertEqual(a["regions"]["barn"]["add"], [[8, 5], [9, 5], [10, 5]])
        p.click("button:has-text('Undo')")
        p.wait_for_timeout(700)
        self.wait_saved()
        self.assertEqual(self.answers()["snow"]["pixels"]["remove"], [[10, 10]])
        self.assertIn("x 10, y 10", p.locator(".px-coord").inner_text())
        self.assertEqual(self.errors, [])


class PixelLayersPageTests(PageCase):
    SET = FIX / "layers"

    def rgba(self, x, y):
        return self.page.evaluate("([x, y]) => [...document.querySelector('.px-canvas').getContext('2d')"
                                  ".getImageData(x * 16 + 8, y * 16 + 8, 1, 1).data]", [x, y])

    def test_reveal_fill_show_marks_and_compare(self):
        p = self.open()
        p.wait_for_function("document.querySelector('.px-canvas').width === 16 * 16")
        p.wait_for_timeout(200)
        self.assertEqual(self.rgba(2, 2), [255, 255, 255, 255])  # snow over the roof
        box = p.locator(".px-canvas").bounding_box()
        at = lambda x, y: (box["x"] + x * 16 + 8, box["y"] + y * 16 + 8)
        p.mouse.click(*at(10, 12))  # add: fill white over bare roof
        p.check("input[name='px-tool-snow'][value='remove']")
        p.mouse.click(*at(2, 2))  # remove: reveal the base
        self.wait_saved()
        self.assertEqual(self.answers()["snow"]["pixels"], {"add": [[10, 12]], "remove": [[2, 2]]})
        self.assertEqual(self.rgba(2, 2), [90, 60, 40, 255])
        self.assertEqual(self.rgba(10, 12), [255, 255, 255, 255])
        corner = lambda: self.page.evaluate("[...document.querySelector('.px-canvas').getContext('2d')"
                                            ".getImageData(2 * 16, 2 * 16, 1, 1).data]")
        self.assertNotEqual(corner(), [90, 60, 40, 255])  # the corner dot
        p.uncheck("text=Show marks")
        self.assertEqual(corner(), [90, 60, 40, 255])
        btn = p.locator("button:has-text('Hold to compare')").bounding_box()
        p.mouse.move(btn["x"] + 5, btn["y"] + 5)
        p.mouse.down()
        self.assertEqual(self.rgba(2, 2), [255, 255, 255, 255])
        p.mouse.up()
        self.assertEqual(self.rgba(2, 2), [90, 60, 40, 255])
        self.assertEqual(self.errors, [])

    def test_view_rectangle_and_wand(self):
        p = self.open()
        p.wait_for_function("document.querySelector('.px-canvas').width === 16 * 16")
        p.wait_for_timeout(200)
        p.select_option("select[aria-label='View']", "bare")
        self.assertEqual(self.rgba(2, 2), [90, 60, 40, 255])  # snow hidden
        p.select_option("select[aria-label='View']", "fixed")
        self.assertEqual(self.rgba(2, 2), [255, 255, 255, 255])
        box = p.locator(".px-canvas").bounding_box()
        at = lambda x, y: (box["x"] + x * 16 + 8, box["y"] + y * 16 + 8)
        p.check("input[name='px-tool-snow'][value='remove']")
        p.select_option("select[aria-label='Selection tool']", "rect")
        p.mouse.move(*at(1, 1)); p.mouse.down(); p.mouse.move(*at(2, 3)); p.mouse.up()
        self.wait_saved()
        self.assertEqual(sorted(self.answers()["snow"]["pixels"]["remove"]),
                         [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3]])
        p.select_option("select[aria-label='Selection tool']", "wand")
        p.mouse.click(*at(5, 5), button="right")  # wand erase clears a same-colour patch
        self.wait_saved()
        self.assertEqual(self.errors, [])


class PaintPageTests(PageCase):
    SET = FIX / "paint"

    def px(self, x, y):
        c = self.page.locator(".px-canvas")
        c.scroll_into_view_if_needed()
        box = c.bounding_box()
        z = box["width"] / 64
        return box["x"] + x * z + z / 2, box["y"] + y * z + z / 2

    def rgba(self, x, y):
        return self.page.evaluate("([x, y]) => { const c = document.querySelector('.px-canvas'), z = c.width / 64;"
                                  " return [...c.getContext('2d').getImageData(x * z + z / 2, y * z + z / 2, 1, 1).data]; }", [x, y])

    def test_pick_paint_erase_fill_undo_and_save(self):
        p = self.open()
        p.wait_for_function("document.querySelector('.px-canvas').width === 64 * 8")
        src = self.rgba(5, 5)
        p.check("input[name='paint-tool-touchup'][value='pick']")
        p.mouse.click(*self.px(5, 5))
        p.check("input[name='paint-tool-touchup'][value='pencil']")
        p.mouse.click(*self.px(30, 30))
        self.assertEqual(self.rgba(30, 30)[:3], src[:3])
        p.mouse.click(*self.px(31, 30), button="right")
        self.assertEqual(self.rgba(31, 30)[3], 0)
        p.click("button[aria-label='Undo']")
        self.assertNotEqual(self.rgba(31, 30)[3], 0)
        p.click("button[aria-label='Transparent']")
        p.check("input[name='paint-tool-touchup'][value='replace']")
        p.mouse.click(*self.px(5, 5))
        self.assertEqual(self.rgba(5, 5)[3], 0)
        self.assertIn("Unsaved", p.locator(".paint-status").inner_text())
        self.assertEqual(p.get_attribute("button[aria-label='Undo']", "title"), "Undo")
        p.click("button[aria-label='Save edited image']")
        p.wait_for_function("document.querySelector('.paint-status').textContent.startsWith('Saved edit')")
        self.wait_saved()
        a = self.answers()["touchup"]
        self.assertTrue(a["edited"].startswith("attachments/touchup-"))
        self.assertTrue((self.dir / a["edited"]).read_bytes().startswith(b"\x89PNG"))
        self.page.reload()
        p.wait_for_selector("text=Edited image saved")
        p.click("text=Change")
        p.wait_for_selector(".paint-status")
        self.assertIn("Saved edit", p.locator(".paint-status").inner_text())
        p.wait_for_function("document.querySelector('.px-canvas').width === 64 * 8")
        p.wait_for_timeout(300)
        self.assertEqual(self.rgba(5, 5)[3], 0)
        self.assertEqual(self.errors, [])

    def test_zoom_where_clicked_pan_line_mirror_and_keys(self):
        p = self.open()
        p.wait_for_function("document.querySelector('.px-canvas').width === 64 * 8")
        width = lambda: p.evaluate("document.querySelector('.px-canvas').width")
        for _ in range(4):
            p.keyboard.press("=")
        self.assertEqual(width(), 64 * 16)
        p.check("input[name='paint-tool-touchup'][value='zoom']")
        p.locator(".px-wrap").scroll_into_view_if_needed()
        r = p.locator(".px-wrap").bounding_box()
        x, y = r["x"] + r["width"] * 0.7, r["y"] + r["height"] * 0.6
        spot = lambda: p.locator(".px-coord").inner_text().split(" #")[0]
        p.mouse.move(x, y)
        here = spot()
        p.mouse.click(x, y)
        self.assertEqual(width(), 64 * 18)
        p.mouse.move(x, y + 1)  # the clicked pixel stays under the pointer
        self.assertEqual(spot(), here)
        p.mouse.click(x, y, button="right")
        self.assertEqual(width(), 64 * 16)
        p.click("button[aria-label^='Fit']")
        p.keyboard.press("d")  # back to the pencil: zoom clicks never painted
        self.assertTrue(p.is_checked("input[name='paint-tool-touchup'][value='pencil']"))
        self.assertEqual(p.evaluate("document.querySelector('.paint-status').textContent"), "No saved edit yet")
        p.click("button[aria-label^='Transparent']")
        p.keyboard.press("l")
        p.mouse.move(*self.px(2, 40)); p.mouse.down(); p.mouse.move(*self.px(10, 40), steps=4); p.mouse.up()
        self.assertEqual([self.rgba(i, 40)[3] for i in (2, 6, 10)], [0, 0, 0])
        self.assertNotEqual(self.rgba(11, 40)[3], 0)
        p.keyboard.press("m"); p.keyboard.press("d")
        p.mouse.click(*self.px(3, 44))
        self.assertEqual((self.rgba(3, 44)[3], self.rgba(60, 44)[3]), (0, 0))
        p.keyboard.press("Control+z"); p.keyboard.press("Control+z")
        self.assertNotEqual(self.rgba(6, 40)[3], 0)
        p.keyboard.press("Control+y")
        self.assertEqual(self.rgba(6, 40)[3], 0)
        fit = width()
        p.keyboard.press("=")
        self.assertGreater(width(), fit)
        self.assertEqual(self.errors, [])

    def test_pinch_cancels_the_stroke_and_zooms(self):
        p = self.open()
        p.wait_for_function("document.querySelector('.px-canvas').width === 64 * 8")
        before = self.rgba(20, 20)
        cdp = p.context.new_cdp_session(p)
        a, b = self.px(20, 20), self.px(30, 30)
        touch = lambda kind, pts: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})
        touch("touchStart", [a])
        touch("touchStart", [a, b])
        touch("touchMove", [(a[0] - 40, a[1] - 40), (b[0] + 40, b[1] + 40)])
        touch("touchEnd", [])
        self.assertGreater(p.evaluate("document.querySelector('.px-canvas').width"), 64 * 8)
        p.click("button[aria-label^='Fit']")
        self.assertEqual(self.rgba(20, 20), before)  # the first finger's dab was taken back
        self.assertEqual(p.evaluate("document.querySelector('.paint-status').textContent"), "No saved edit yet")
        self.assertEqual(self.errors, [])


class NotifyTests(PageCase):
    """The open count in the tab title and the opt-in desktop notice on the set page."""
    TITLE = "Pick the takes for the test reel · askwright"

    def wait_title(self, n, timeout=10000):
        want = ("(%d) " % n if n else "") + self.TITLE
        self.page.wait_for_function("t => document.title === t", arg=want, timeout=timeout)

    def poll(self):
        self.page.evaluate("() => window.dispatchEvent(new Event('focus'))")

    def test_title_counts_waiting_questions(self):
        p = self.open()
        self.wait_title(7)  # eight open, one hidden behind show_if
        add_late_question(self.dir)
        self.poll()
        self.wait_title(8)
        self.poll()
        p.wait_for_timeout(500)
        self.wait_title(8)  # a second poll does not double the prefix
        p.keyboard.press("1")  # answering lowers it at once
        self.wait_saved()
        self.wait_title(7)
        _, data = ask.load_set(self.dir)
        for q in data["questions"]:
            q["status"] = "closed"
        ask.write_json_atomic(self.dir / "questions.json", data)
        self.poll()
        self.wait_title(0)
        self.assertEqual(self.errors, [])

    def test_permission_only_on_click(self):
        stub_notifications(self.ctx, perm="default", hidden=True)
        p = self.open()
        self.wait_title(7)
        self.assertEqual(p.evaluate("[window.__asks, window.__notes.length]"), [0, 0])
        more_menu(p)
        btn = p.locator("#btn-notify")
        self.assertEqual(btn.inner_text(), "Notify me")
        btn.click()
        p.wait_for_function("document.querySelector('#btn-notify').textContent === 'Notifications on'")
        self.assertEqual(p.evaluate("window.__asks"), 1)
        self.assertEqual(p.evaluate("localStorage.getItem('askwright-notify')"), "1")
        for scheme in ("light", "dark"):
            p.emulate_media(color_scheme=scheme)
            self.axe(scheme + " question with the notify button")
        if not p.evaluate("document.querySelector('#more').open"):
            more_menu(p)
        btn.click()  # a second press turns it off without asking again
        p.wait_for_function("document.querySelector('#btn-notify').textContent === 'Notify me'")
        self.assertEqual(p.evaluate("[window.__asks, localStorage.getItem('askwright-notify')]"), [1, None])

    def test_refused_permission_hides_the_button(self):
        stub_notifications(self.ctx, perm="default", answer="denied")
        p = self.open()
        more_menu(p)
        p.click("#btn-notify")
        p.wait_for_selector("#toast:has-text('blocked for this address')")
        self.assertTrue(p.locator("#btn-notify").is_hidden())
        self.assertIsNone(p.evaluate("localStorage.getItem('askwright-notify')"))

    def test_one_notice_when_hidden_and_a_question_is_added(self):
        stub_notifications(self.ctx, perm="granted", hidden=True, opted_in=True)
        p = self.open()
        self.wait_title(7)
        self.assertEqual(p.evaluate("window.__notes.length"), 0)  # never on the first load
        add_late_question(self.dir)
        self.poll()
        self.wait_title(8)
        notes = p.evaluate("window.__notes")
        self.assertEqual(len(notes), 1, notes)
        self.assertEqual(notes[0]["title"], "askwright")
        self.assertEqual(notes[0]["body"], "1 new question in Pick the takes for the test reel")
        self.assertEqual(notes[0]["tag"], "askwright-fixture-good")
        self.poll()
        p.wait_for_timeout(500)
        self.assertEqual(p.evaluate("window.__notes.length"), 1)  # nothing new, nothing more

    def test_no_notice_without_opt_in_or_when_visible(self):
        for hidden, opted_in in ((True, False), (False, True)):
            ctx = _browser.new_context(bypass_csp=True, viewport={"width": 1100, "height": 900})
            stub_notifications(ctx, perm="granted", hidden=hidden, opted_in=opted_in)
            p = ctx.new_page()
            p.goto(self.url)
            p.wait_for_selector("[data-q]")
            add_late_question(self.dir, "late-%s" % hidden)
            p.evaluate("() => window.dispatchEvent(new Event('focus'))")
            p.wait_for_selector("#notice:has-text('1 question was added')")
            self.assertEqual(p.evaluate("window.__notes.length"), 0, "hidden=%s opted_in=%s" % (hidden, opted_in))
            ctx.close()


if __name__ == "__main__":
    unittest.main(verbosity=1)
