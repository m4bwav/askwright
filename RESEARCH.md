# Research: askwright

Findings that back [README.md](README.md) and the skill in [skills/askwright/](skills/askwright/SKILL.md). Changes they caused are logged in [CHANGELOG.md](CHANGELOG.md); procedural lessons live in [LEARNINGS.md](LEARNINGS.md); test runs and their evidence in [TESTS.md](TESTS.md); schedule and state in `evergreen.json`. Protocol: MAINTENANCE.md. The full tables of the creation pass (ids R-A, R-F, R-T, R-W) are in [ai-docs/research/](ai-docs/research/index.md).

Topic: Agents asking people to decide: question sets served as one-question-per-screen local pages with media, guesses, notes and pasted images, answers read back from disk; question wording, form practice, local media serving and browser testing. Tier `fast`. Last refresh 2026-11-28; next due 2026-12-05.

## Current understanding

- **One close alternative now exists; nothing seen does the whole job** (R-20261024-2, R-20261128-1, R-20261128-3). Built-in question tools are chat pickers with hard caps: AskUserQuestion takes 1-4 questions of 2-4 options with a 12-character header, hides the analysis above it, and is missing in subagents (unchanged in November 2026); Gemini's ask_user and Cursor's AskQuestion are similar or less reliable. MCP elicitation forms are flat (strings, numbers, enums) and the 2026-07-28 spec reworks them again. MCP Apps live inside one conversation; Cursor renders them since 2.6 (March 2026), Claude Code and Codex do not. Plannotator's Inbox (backnotprop/plannotator, from late October 2026) is the nearest: agents post choice and picture-choice cards to a local 127.0.0.1 page and keep working, with a note, attached files and "record as project decision", and replies wake the asking session through plugins or an MCP server. mcp-feedback-enhanced is one feedback box per call and has a security history (an unauthenticated-WebSocket command-execution bug; cross-origin `/api` writes and stored XSS fixed in 2.8.2). askwright's niche, not yet compared hands-on with Plannotator: video and audio in the question, pasted images and files in the answer, long sets with a check-answers page, answers as files on disk read over hours, from any harness.
- **Vendors are moving to "ask, then keep working"**: Codex's `request_user_input` is asynchronous and survives reconnects (R-A01), and Claude Code now runs MCP elicitation forms and links, with Esc on a background task's question meaning "answer later" (2.1.325, R-20261128-2). A file on disk with a revision counter is the portable version of that.
- **Answers must be keyed by a stable id**, never by position or question text; both break when a question is edited (R-A12). Silence is never an answer: AskUserQuestion once auto-continued after 60 s and was walked back (R-T06).
- **Form practice is settled** (R-20261024-3): one question per page with the question as the heading, nothing pre-selected, a check-answers page with Change links and "Not provided", a task list with status, buttons that name the next step, save-and-return (GOV.UK, GDS, NN/g). Survey method adds: split double-barrelled questions, avoid leading words, vary option order (primacy), keep a no-opinion option, and hide model identities until after a pairwise vote (Chatbot Arena). Defaults and visible advice anchor people even after they have judged (R-F11, R-F12), which is why a low-confidence guess waits behind a button.
- **Question quality can be checked, weakly, by a model** (R-20261024-4, R-20261128-6): LLMs applying QAS-99 agree with experts 63% of the time and under-flag clarity, so the 11-point rubric is a self-review step and an eval with a 3-run majority, not a lint rule. Simulated cognitive testing (a model answering as a respondent) found 75% of planted flaws and catches different ones than expert review (Essex WP15, 2026), so a "simulate a respondent" pass beside the rubric is worth trying.
- **The stdlib server needs three fixes** (R-20261024-5): `SimpleHTTPRequestHandler` never answers Range (Safari will not play video without a 206; Chrome plays but cannot seek), `HTTPServer` sets `SO_REUSEADDR` so on Windows a second server can take a busy port (use `allow_reuse_address = False` plus `SO_EXCLUSIVEADDRUSE`), and the handler follows symlinks out of its folder. `http://127.0.0.1:PORT` is a secure context; use the literal IP. The `paste` event with `clipboardData` needs no permission in any browser. H.264/AAC in MP4 plays everywhere.
- **Browser tests work with branded Chrome or Edge** (R-20261024-6, R-20261128-4, R-20261128-7): Playwright drives installed Chrome (H.264 plays), a synthetic `ClipboardEvent` carrying a `DataTransfer` delivers a pasted PNG (not in Firefox, which drops `clipboardData` from the constructor), and vendored axe-core runs once the context bypasses the page's CSP. The vendored axe is 4.10.2; 4.14 turns on `label-content-name-mismatch` by default, which matters for a page with many `aria-label`s.

## Open questions

- A hands-on comparison with Plannotator's Inbox (R-20261128-1): what it does with long sets, media and answers read later, before askwright claims its niche again.
- Upgrading the vendored axe-core from 4.10.2 to 4.14.x and fixing whatever `label-content-name-mismatch` reports (R-20261128-4).
- Codex's official `request_user_input` schema (only third-party copies found); it matters only for a later native front-end. Claude Code's MCP elicitation is answered: it is supported (R-20261128-2).
- Synthetic paste under Playwright in WebKit; Firefox's constructor route fails (Mozilla bug 2027025), so a Firefox run needs `set_input_files` or a plain Event with `clipboardData` defined on it.
- Safari playback of the served media (Range is implemented and tested at the HTTP level; no Safari run yet).

## Search plan

Four tracks; every refresh runs at least one query on each (scope each to the period since the last refresh; add the year). Protocol §4 explains the tracks and how tooling, practice and testing findings are judged.

Subject (the goal and the latest thinking on reaching it):

- `AskUserQuestion changelog <month> <year>` on code.claude.com (tools reference, Agent SDK user input) and the claude-code issues mirror (claudeissues.com, which failed DNS in November 2026). The changelog page is over a million characters: read it in 100k-character offsets back to the last check.
- `MCP elicitation OR "multi round-trip" specification <year>` on modelcontextprotocol.io (changelog first); the client matrix from the raw `docs/extensions/client-matrix.mdx` on GitHub (the rendered page drops the check marks)
- `codex "request_user_input" changelog <year>` (learn.chatgpt.com/docs/changelog is Codex's primary changelog); `cursor AskQuestion forum <year>`
- `site:design-system.service.gov.uk` question pages, check answers, task list, radios (page updates)
- `python http.server Range OR SO_REUSEADDR changelog <year>` (CPython `Lib/http/server.py` and `Lib/socketserver.py` on main; the docs say nothing)
- Official forums: Claude Code issues (github.com/anthropics/claude-code/issues, mirrored at claudeissues.com), Cursor forum (forum.cursor.com, announcements), MCP specification discussions (github.com/modelcontextprotocol/modelcontextprotocol/discussions). Search announcements first, then known issues, since the last check.

Tooling (skills, plugins, MCP servers, scripts):

- `path:SKILL.md "decision page" OR "ask the user" OR "questions page"` on GitHub code search, recently updated; `npx skills find "ask user"`, skills.sh installs for "interview", "feedback", "review"
- `https://registry.modelcontextprotocol.io/v0/servers?search=ask%20user` and `?search=elicitation` (`feedback` and `human` returned SaaS noise in November 2026); fallback `"human in the loop" mcp server site:glama.ai`
- mcp-feedback-enhanced and askboard-mcp releases (security fixes, new answer types); Plannotator releases and its Inbox (`api.github.com/repos/backnotprop/plannotator/releases` and newreleases.io give dates the repo page does not)
- Supersession sweep: `"interactive feedback" mcp deprecated OR archived <year>`

Most discussed and the converged thinking:

- `hn.algolia.com/api/v1/search_by_date?query=AskUserQuestion` and `query=agent%20asks%20too%20many%20questions`
- Reddit r/ClaudeAI and r/ClaudeCode via RSS only (WebFetch is refused): "AskUserQuestion", "decision page"

Practice (how others use agents on this goal):

- `"AskUserQuestion" OR "ask_user" workflow blog <year>`; `"agent asks" clarifying questions too many OR too few <year>`
- `site:arxiv.org clarifying questions agent benchmark <year>` (AskBench, ClarEval and successors, R-T13)
- `site:frame.io OR site:help.frame.io commenting timecode` (review-tool conventions); Prodigy and Label Studio docs for answer keys

Testing (how this is verified):

- `playwright python release notes <year>` (playwright.dev/python/docs/release-notes) and `axe-core release <year>` (github.com/dequelabs/axe-core/releases)
- `"QAS-99" OR "question appraisal" LLM <year>` (Essex Survey Futures and successors)
- `path:SKILL.md "AskUserQuestion" evals OR benchmark` on GitHub

Best sources (primary first): code.claude.com docs and the claude-code issue mirror; modelcontextprotocol.io specification changelogs; CPython source on main; GOV.UK Design System; MDN; W3C WCAG 2.2; playwright.dev; dequelabs/axe-core. Sources that proved noisy: SEO form-builder listicles (swamp NN/g results; fetch nngroup.com URLs directly), Frame.io listicles, pewresearch.org (403 to WebFetch), skills.sh `?q=` (renders nothing).

## Findings log

Newest first. One entry per material finding; a quiet refresh gets one entry saying so. `Track` is subject, tooling, practice, or testing.

### R-20261128-1 · 2026-11-28 · Plannotator's Inbox takes asynchronous agent questions on a local page
- Summary: backnotprop/plannotator (about 15.5k stars, releases almost daily) added an Inbox around v0.28.8 (late October 2026): a local 127.0.0.1 window, data under `~/.plannotator/inbox`, where agents post `:::question` cards (choice and picture choice, an optional note, attached files, "record as project decision") and keep working; v0.29.7 (2026-11-28) adds "Decide these N". Replies wake the asking session through Claude Code, Pi or OpenCode plugin tools or `plannotator inbox mcp`. Its plannotator-inbox skill (301 installs) tells agents not to also ask through a blocking chat tool. Not seen there: video or audio in questions, pasted images in answers, long one-question-per-screen sets with check-answers. Its remote mode binds all interfaces with no login. Answers the open question on its repository and weakens "no existing tool does the whole job".
- Track: tooling
- Sources: [plannotator](https://github.com/backnotprop/plannotator), [releases API](https://api.github.com/repos/backnotprop/plannotator/releases?per_page=8), [v0.28.8](https://newreleases.io/project/github/backnotprop/plannotator/release/v0.28.8), [plannotator-inbox skill](https://www.skills.sh/backnotprop/plannotator/plannotator-inbox)
- Magnitude: 0.6 (point: README "Works with" names it as the nearest alternative; a hands-on comparison is an open question)
- Applied: C-20261128-1

### R-20261128-2 · 2026-11-28 · Claude Code runs MCP elicitation, with "answer later"
- Summary: The Claude Code changelog shows MCP elicitation forms and link prompts working: form and link cards in cloud sessions (2.1.316, 2026-10-31; 2.1.317, 2026-11-03), tab order and required fields fixed (2.1.326, 2026-11-16), and Esc on a background MCP task's question means "answer later": it waits in `/tasks` and Claude is told a task is waiting (2.1.325, 2026-11-13). The MCP client matrix marks Tasks for Claude Code. Forms are still flat. Answers the open question R-A04.
- Track: subject
- Sources: [Claude Code changelog](https://code.claude.com/docs/en/changelog), [MCP client matrix source](https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/extensions/client-matrix.mdx)
- Magnitude: 0.35
- Applied: RESEARCH.md only (Current understanding, Open questions); no change to the skill, which does not rely on elicitation

### R-20261128-3 · 2026-11-28 · Cursor renders MCP Apps (since 2.6), missed at creation
- Summary: Cursor 2.6 (2026-03-03) renders MCP Apps in agent chats and the client matrix marks it; Claude Code has none, Codex has no row. Cursor has had elicitation since 1.5/1.6. Corrects "MCP Apps are not in Claude Code, Codex or Cursor" (R-A08).
- Track: subject
- Sources: [Cursor 2.6 changelog](https://cursor.com/changelog/2-6), [MCP client matrix](https://modelcontextprotocol.io/extensions/client-matrix)
- Magnitude: 0.3
- Applied: RESEARCH.md only (Current understanding)

### R-20261128-4 · 2026-11-28 · axe-core 4.14 enables label-content-name-mismatch by default
- Summary: axe-core 4.14.0 (2026-10-05) turns on `label-content-name-mismatch` and reports case-sensitive ARIA attributes; 4.14.1 (2026-11-16) changes color-contrast and target-size handling of absolute and fixed positioning. askwright vendors 4.10.2 (`tests/vendor/axe.min.js`), and the page scripts set `aria-label` about 75 times, so an upgrade may report labels whose accessible name does not contain the visible text.
- Track: testing
- Sources: [axe-core releases](https://github.com/dequelabs/axe-core/releases)
- Magnitude: 0.3 (adopt, deferred: the upgrade and any fixes are an open question, since they change the page and need a browser run)
- Applied: RESEARCH.md only (Current understanding, Open questions)

### R-20261128-5 · 2026-11-28 · mcp-feedback-enhanced 2.8.2: cross-origin API writes and stored XSS
- Summary: mcp-feedback-enhanced 2.8.2 fixed cross-origin pages writing to `/api/*` (including turning on auto-submit) and stored history fields rendered as HTML; 2.8.4 (2026-10-25) keeps sessions across restarts. Both attack classes apply to a local answer page. askwright already refuses a foreign Origin and a missing token (`test_api_needs_token_and_origin` and the dashboard Origin tests), and its page scripts never parse text as HTML; a new static test keeps it that way.
- Track: testing
- Sources: [mcp-feedback-enhanced releases](https://github.com/Minidoracat/mcp-feedback-enhanced/releases)
- Magnitude: 0.3 (adopt)
- Applied: C-20261128-2

### R-20261128-6 · 2026-11-28 · Simulated cognitive testing finds 75% of question flaws (Essex WP15)
- Summary: Sturgis, Roberts and Robinson (Essex Survey Futures working paper 15, April 2026) compared guided simulated cognitive testing by an LLM with expert review on 20 flawed questions: the best setup found 75% of the flaws with few false positives, and the two methods catch different problems, so they recommend both. Complements the QAS-99 result (63%).
- Track: testing
- Sources: [ISER, Essex](https://www.iser.essex.ac.uk/?p=233691)
- Magnitude: 0.2
- Applied: RESEARCH.md only (Current understanding)

### R-20261128-7 · 2026-11-28 · Firefox drops clipboardData from the ClipboardEvent constructor
- Summary: Mozilla bug 2027025 (unconfirmed, Firefox 149): `new ClipboardEvent('paste', {clipboardData})` carries no data, so the synthetic-paste test cannot run as written under Firefox. Partly answers the open question; WebKit is untested.
- Track: testing
- Sources: [Mozilla bug 2027025](https://bugzilla.mozilla.org/show_bug.cgi?id=2027025)
- Magnitude: 0.15
- Applied: RESEARCH.md only (Open questions)

### R-20261128-8 · 2026-11-28 · Quiet on the rest (subject, tooling, practice, testing)
- Summary: AskUserQuestion is unchanged (1-4 questions, 2-4 options, 12-character header, not in subagents); Claude Code 2.1.321 refuses the undocumented `afkTimeoutMs` and 2.1.328 ends the turn when a question is closed unanswered. Codex 0.172.0 (2026-11-24) pages long async choices; no official `request_user_input` schema found. Cursor AskQuestion is still off for some models. CPython `Lib/http/server.py` has no commits since 2026-08-10 (no Range, symlinks and SO_REUSEADDR unchanged). GOV.UK Frontend 6.6.0 changed only the character count. MCP 2026-07-28 unchanged. Tooling: AskUserQuestionPlus (a 1-20 question browser page, no media, no token) and ask-user-questions-mcp are small; askboard-mcp is still tiny. Practice: a common workaround routes subagent questions through the main agent, and people still complain that the AskUserQuestion modal hides the output above it; no new clarification benchmark since June 2026. Testing: Playwright 1.64 and 1.65 move to Chrome 157 and Edge 156 with no clipboard or CSP changes.
- Track: subject, tooling, practice, testing
- Sources: [Agent SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input), [Codex changelog](https://learn.chatgpt.com/docs/changelog), [Cursor forum](https://forum.cursor.com/t/agents-unable-to-use-the-ask-tool/168032), [AskUserQuestionPlus](https://github.com/JoJoJotarou/AskUserQuestionPlus), [CPython http.server commits](https://github.com/python/cpython/commits/main/Lib/http/server.py), [GOV.UK what's new](https://design-system.service.gov.uk/community/whats-new/), [Playwright release notes](https://playwright.dev/python/docs/release-notes), [HN search](https://hn.algolia.com/api/v1/search_by_date?query=AskUserQuestion)
- Magnitude: 0.1
- Applied: RESEARCH.md only

### R-20261024-6 · 2026-10-24 · Build verification (session 2)
- Summary: Playwright 1.63.0 with installed Chrome 155 and Edge 156 on Windows 11: H.264 fixture plays (readyState ≥ 2, currentTime advances); `new ClipboardEvent('paste', {clipboardData: dt})` with a `File` in a `DataTransfer` reaches a `document` paste listener and uploads; `set_input_files` covers the file-input fallback; axe-core 4.10.2 injected with `add_script_tag` needs `bypass_csp=True` because the page's CSP allows only same-origin scripts. Answers one open question from R-W14 (Chromium only).
- Track: testing
- Sources: tests/test_page.py runs in [TESTS.md](TESTS.md)
- Magnitude: n/a (initial)
- Applied: C-20261024-2

### R-20261024-5 · 2026-10-24 · Web platform and media (creation pass)
- Summary: http.server has no Range support and follows symlinks; `HTTPServer` sets SO_REUSEADDR (Windows port theft); Safari needs 206 for `bytes=0-1`; 127.0.0.1 is a secure context; the `paste` event is the dependable image route; H.264/AAC everywhere, HEVC and AV1 not; WCAG 2.2 AA targets. Entries R-W01 to R-W14.
- Track: subject
- Sources: [ai-docs/research/2026-10-24-web-platform-and-media.md](ai-docs/research/2026-10-24-web-platform-and-media.md) (CPython server.py and socketserver.py, MDN Clipboard API, WebKit bug 221622, WCAG 2.2)
- Magnitude: n/a (initial)
- Applied: C-20261024-2

### R-20261024-4 · 2026-10-24 · Review tools and testing (creation pass)
- Summary: review tools converge on one task per screen with keys for each answer, explicit tie and neither, and timecoded notes that pause playback (Prodigy, Label Studio, Chatbot Arena, Frame.io). AskUserQuestion's limits and its auto-continue incident. LLM question checkers under-flag clarity (QAS-99, 63% agreement); the 11-point rubric and the harness (Playwright, axe, judge with 3-run majority). Entries R-T01 to R-T13.
- Track: testing
- Sources: [ai-docs/research/2026-10-24-review-tools-and-testing.md](ai-docs/research/2026-10-24-review-tools-and-testing.md)
- Magnitude: n/a (initial)
- Applied: C-20261024-2

### R-20261024-3 · 2026-10-24 · Forms and survey practice (creation pass)
- Summary: GOV.UK one-thing-per-page, radios never pre-selected, check answers, task list, save progress; NN/g wizards name the next step; survey method on double-barrelled and leading questions, primacy, no-opinion options; default and advice anchoring; pairwise comparison with hidden identities; MADR and two-way-door decisions shape the one-pager. Entries R-F01 to R-F19.
- Track: practice
- Sources: [ai-docs/research/2026-10-24-forms-practice.md](ai-docs/research/2026-10-24-forms-practice.md)
- Magnitude: n/a (initial)
- Applied: C-20261024-2

### R-20261119-1 · 2026-11-19 · Conditional (follow-up) questions in survey tools
- Summary: SurveyJS `visibleIf` keeps hidden values by default, so a changed top-level answer does not propagate down a chain unless `clearInvisibleValues: "onHidden"` wipes them (which loses the answer if the person switches back, and has edge cases when data loads async). Qualtrics display logic shows per-question conditions; its progress bar can exclude a branch. askwright takes the middle road: keep the stored answer, evaluate visibility through the whole chain, and leave hidden answers out of status counts and `read`.
- Track: practice
- Sources: [SurveyJS conditional logic](https://surveyjs.io/form-library/examples/implement-conditional-logic-to-change-question-visibility/documentation), [SurveyJS onHidden issue](https://lightrun.com/answers/surveyjs-survey-library-clearinvisiblevalues-onhidden-makes-survey-nullify-some-question-values-while-loading-data), [Qualtrics branch logic](https://www.qualtrics.com/support/edit-survey/survey-flow/standard-elements/branch-logic/), [Qualtrics skip logic](https://www.qualtrics.com/support/edit-survey/question-options/skip-logic/)
- Magnitude: minor
- Applied: C-20261119-1

### R-20261024-2 · 2026-10-24 · Agent question tools and prior art (creation pass)
- Summary: AskUserQuestion, MCP elicitation and Apps, Codex, Cursor, Gemini and VS Code question tools, and the human-in-the-loop MCP servers. Nothing in wide use covers many questions with media, images in answers and answers read over hours; mcp-feedback-enhanced's security history sets the server's guards (127.0.0.1, Host and Origin checks, a token, no command execution). Entries R-A01 to R-A13.
- Track: tooling
- Sources: [ai-docs/research/2026-10-24-agent-question-tools.md](ai-docs/research/2026-10-24-agent-question-tools.md)
- Magnitude: n/a (initial)
- Applied: C-20261024-2

### R-20261024-1 · 2026-10-24 · Creation pass
- Summary: four researchers in parallel on 2026-10-24 (subject, tooling, practice, testing) plus a post-mortem of the best hand-made decision page so far (failures F1 to F12, [ai-docs/notes/2026-10-24-hand-made-page-postmortem.md](ai-docs/notes/2026-10-24-hand-made-page-postmortem.md)). The plan built from them is [ai-docs/plans/2026-10-24-askwright-v0-plan.md](ai-docs/plans/2026-10-24-askwright-v0-plan.md). cost: searches 45 · fetches 79 · tool calls not recorded.
- Track: subject
- Sources: entries R-20261024-2 to R-20261024-5
- Magnitude: n/a (initial)
- Applied: C-20261024-1
