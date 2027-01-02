# Research: askwright

Findings that back [README.md](README.md) and the skill in [skills/askwright/](skills/askwright/SKILL.md). Changes they caused are logged in [CHANGELOG.md](CHANGELOG.md); procedural lessons live in [LEARNINGS.md](LEARNINGS.md); test runs and their evidence in [TESTS.md](TESTS.md); schedule and state in `evergreen.json`. Protocol: MAINTENANCE.md. The full tables of the creation pass (ids R-A, R-F, R-T, R-W) are in [ai-docs/research/](ai-docs/research/index.md).

Topic: Agents asking people to decide: question sets served as one-question-per-screen local pages with media, guesses, notes and pasted images, answers read back from disk; question wording, form practice, local media serving and browser testing. Tier `moderate`. Last refresh 2026-12-05; next due 2026-12-18.

## Current understanding

- **One other tool now does most of the job: Plannotator's Inbox** (R-20261205-1). Since v0.28.8 (October 2026) agents leave questions there and keep working: single, multi and free-text questions with Other, a note and a visible "Recommended" pick, pictures and media in the question, files in replies, threads as files on disk, 127.0.0.1 with Tailscale for phones, and replies that arrive as a new turn in Claude Code (through a mod, not on Windows) and Codex, or over MCP elsewhere. What it lacks, and askwright keeps as its niche: the agent's guess hidden behind a button until the person opens it, answers keyed by stable ids (Plannotator anchors them to the question text), compare, rank, scale and pixel kinds, lint, study mode, a token on the local API (Plannotator's is unauthenticated) and no telemetry (Plannotator sends usage totals by default). Built-in question tools are still chat pickers with hard caps: AskUserQuestion takes 1-4 questions of 2-4 options with a 12-character header and is missing in subagents (R-20261205-9); Cursor's AskQuestion is unavailable for some models. Claude Code answers MCP elicitation in interactive terminal sessions, including the 2026-07-28 revision through MCP tasks, but the forms are still flat (R-20261205-3). MCP Apps run in Cursor, VS Code, ChatGPT and Claude web and Desktop, not in Claude Code or Codex (R-20261205-4). mcp-feedback-enhanced now has Host, token and origin guards but is still one feedback box per call (R-20261205-6).
- **Vendors are moving to "ask, then keep working"**: Codex's `request_user_input` is now asynchronous and survives reconnects (R-A01). A file on disk with a revision counter is the portable version of that.
- **Answers must be keyed by a stable id**, never by position or question text; both break when a question is edited (R-A12). Silence is never an answer: AskUserQuestion once auto-continued after 60 s and was walked back (R-T06).
- **Form practice is settled** (R-20261024-3): one question per page with the question as the heading, nothing pre-selected, a check-answers page with Change links and "Not provided", a task list with status, buttons that name the next step, save-and-return (GOV.UK, GDS, NN/g). Survey method adds: split double-barrelled questions, avoid leading words, vary option order (primacy), keep a no-opinion option, and hide model identities until after a pairwise vote (Chatbot Arena). Defaults and visible advice anchor people even after they have judged (R-F11, R-F12), which is why a low-confidence guess waits behind a button.
- **Question quality can be checked, weakly, by a model** (R-20261024-4): LLMs applying QAS-99 agree with experts 63% of the time and under-flag clarity, so the 11-point rubric is a self-review step and an eval with a 3-run majority, not a lint rule.
- **The stdlib server needs three fixes** (R-20261024-5): `SimpleHTTPRequestHandler` never answers Range (Safari will not play video without a 206; Chrome plays but cannot seek), `HTTPServer` sets `SO_REUSEADDR` so on Windows a second server can take a busy port (use `allow_reuse_address = False` plus `SO_EXCLUSIVEADDRUSE`), and the handler follows symlinks out of its folder. `http://127.0.0.1:PORT` is a secure context; use the literal IP. The `paste` event with `clipboardData` needs no permission in any browser. H.264/AAC in MP4 plays everywhere.
- **Browser tests work with branded Chrome or Edge** (R-20261024-6): Playwright drives installed Chrome (H.264 plays), a synthetic `ClipboardEvent` carrying a `DataTransfer` delivers a pasted PNG, and vendored axe-core runs once the context bypasses the page's CSP.

## Open questions

- Can a Claude Code mod deliver askwright answers as the next turn on Windows, replacing Step 4's background `status --wait-done` (R-20261205-2)? Plannotator's mod does not run on Windows, `-p` or the SDK. Its "Send now" (one answer into the running turn) is not wanted: it breaks the round model, and PR #140 resumes the session on All done.
- Should askwright import or export Plannotator's `:::question` blocks, so a set can move between the two (R-20261205-1)? Mapping if built: choice, multi and text map directly, Recommended to the hidden guess, Stakes to `why`, Reversible to `reversible`, Shows to media. Build only if a user asks.
- Codex's `request_user_input` schema: `codex app-server generate-json-schema` is the official source; not yet generated (R-20261205-5). Matters only for a later native front-end.
- Synthetic paste under Playwright in Firefox and WebKit: expected to fail in Firefox (bug 2027025); the paste case stays Chromium-only (R-20261205-8).
- Safari playback of the served media (Range is implemented and tested at the HTTP level; no Safari run yet).
- Resolved this refresh: Plannotator was read (R-20261205-1); Claude Code does answer MCP elicitation (R-20261205-3).
- Plannotator's per-question "Stopped:" and "Holds up:" lines: not built, since none of 117 open local questions said the agent could not go on. A later option: a live "agent is waiting now" record written by `status --wait-done`.

## Search plan

Four tracks; every refresh runs at least one query on each (scope each to the period since the last refresh; add the year). Protocol §4 explains the tracks and how tooling, practice and testing findings are judged.

Subject (the goal and the latest thinking on reaching it):

- `AskUserQuestion changelog <month> <year>` on code.claude.com (tools reference, Agent SDK user input) and the claude-code issues mirror (claudeissues.com)
- `MCP elicitation OR "multi round-trip" specification <year>` on modelcontextprotocol.io (changelog first); `"MCP Apps" client matrix`
- `codex "request_user_input" changelog <year>`; `cursor AskQuestion forum <year>`
- `site:design-system.service.gov.uk` question pages, check answers, task list, radios (page updates)
- `python http.server Range OR SO_REUSEADDR changelog <year>` (CPython `Lib/http/server.py` and `Lib/socketserver.py` on main; the docs say nothing)
- Official forums: Claude Code issues (github.com/anthropics/claude-code/issues, mirrored at claudeissues.com), Cursor forum (forum.cursor.com, announcements), MCP specification discussions (github.com/modelcontextprotocol/modelcontextprotocol/discussions). Search announcements first, then known issues, since the last check.

Tooling (skills, plugins, MCP servers, scripts):

- `path:SKILL.md "decision page" OR "ask the user" OR "questions page"` on GitHub code search, recently updated; `npx skills find "ask user"`, skills.sh installs for "interview", "feedback", "review"
- `https://registry.modelcontextprotocol.io/v0/servers?search=feedback` and `?search=human`; fallback `"human in the loop" mcp server site:glama.ai`
- mcp-feedback-enhanced and askboard-mcp releases (security fixes, new answer types)
- Plannotator: github.com/backnotprop/plannotator/releases (near-daily), docs.plannotator.ai/llms.txt, the `plannotator-inbox` install count on skills.sh, and `hn.algolia.com/api/v1/search_by_date?query=plannotator&tags=story`
- Registry searches for "ask", "human" and "feedback" return SaaS boards and spam; search "inbox" and "question" instead
- Supersession sweep: `"interactive feedback" mcp deprecated OR archived <year>`

Most discussed and the converged thinking:

- `hn.algolia.com/api/v1/search_by_date?query=AskUserQuestion` and `query=agent%20asks%20too%20many%20questions`
- Reddit r/ClaudeAI and r/ClaudeCode via RSS only (WebFetch is refused): "AskUserQuestion", "decision page"

Practice (how others use agents on this goal):

- `"AskUserQuestion" OR "ask_user" workflow blog <year>`; `"agent asks" clarifying questions too many OR too few <year>`
- `site:arxiv.org clarifying questions agent benchmark <year>` (AskBench, ClarEval and successors, R-T13)
- `site:frame.io OR site:help.frame.io commenting timecode` (review-tool conventions); Prodigy and Label Studio docs for answer keys

Testing (how this is verified):

- `playwright python release notes <year>` (playwright.dev/python/docs/release-notes) and `axe-core release <year>` (github.com/dequelabs/axe-core/releases; `tests/vendor/axe.min.js` names its version in the first line)
- `ClipboardEvent clipboardData` on bugzilla.mozilla.org and bugs.webkit.org (synthetic paste outside Chromium)
- `"QAS-99" OR "question appraisal" LLM <year>` (Essex Survey Futures and successors)
- `path:SKILL.md "AskUserQuestion" evals OR benchmark` on GitHub

Best sources (primary first): code.claude.com docs and the claude-code issue mirror; modelcontextprotocol.io specification changelogs; CPython source on main; GOV.UK Design System; MDN; W3C WCAG 2.2; playwright.dev; dequelabs/axe-core. Reading notes: the Claude Code changelog (code.claude.com/docs/en/changelog.md) is about 1.5M characters, so read it in parts; Codex's changelog moved to learn.chatgpt.com/docs/changelog; fetch the MCP client matrix as raw `.mdx` (docs/extensions/client-matrix.mdx), since the rendered page loses its check marks. Sources that proved noisy: SEO form-builder listicles (swamp NN/g results; fetch nngroup.com URLs directly), Frame.io listicles, pewresearch.org (403 to WebFetch), skills.sh `?q=` (renders nothing).

## Findings log

Newest first. One entry per material finding; a quiet refresh gets one entry saying so. `Track` is subject, tooling, practice, or testing.

### R-20270101-1 · 2027-01-01 · About Face 3: confirmations that always get a yes, held against our own answers
- Track: practice. Cooper, Reimann and Cronin: a confirmation works only where people often say no; asked as a routine it is clicked away, also on the day it matters. Do the thing, make it reversible, show what was done (ch. 25). Ask less and remember what was answered (ch. 12).
- Our own data: 627 different answered choices and confirms on one machine. 42 asked leave for the agent's own plan ("May I ...", "Should I install X and test it?"); 39 got a go, 23 of 23 where it was an install, download or clone. In 7 the agent had guessed that it should wait; 6 of those got a go. 12 of the installs came on two days, and a standing rule for downloads followed eight days later.
- All other questions: the guess was picked in about half, so this person reads what he picks. The yes belongs to the kind of question, not to the person.
- Held out: 324 choices and confirms from 84 sets kept elsewhere (art and game reviews) hold no question of this kind, and the lint stays silent on all of them. Of the 42 it names 28; 2 already had an option that settled the kind, and 12 speak of money, publishing, sending, deleting, merging or something shared and are left to be asked each time.
- What the message may say (independent check, two local models, ten plans, temperature 0): a first wording told the agent to do what is free, local, easy to undo and not against a rule. Asked to choose between going ahead and asking, both models then went ahead in 10 of 10, eight of which should have waited: deleting files without a backup, publishing a private repository, a paid run, an install that the quoted rule forbade. With the shipped wording gemma4:26b went ahead in none, qwen3-coder:30b still in 8; that one mostly took whichever answer stood first when the list was turned round, so it says little. In free text neither went ahead under any wording. So the script sorts out the risky ones, and the message never tells an agent to act.
- Limits: one owner. How many of the 39 were harmless without asking was not counted; some were not (a force-push, an invitation to another person), so the lint warns, never blocks and never tells the agent to act. Two of the three that got no go were about the sound of a song: it cannot tell a plan from a matter of taste when one option keeps things as they are.
- Sources: Alan Cooper, Robert Reimann and David Cronin, About Face 3, 2007, ch. 10, 12 and 25
- Magnitude: 0.3 (one lint rule, one point in the reference)
- Applied: C-20270101-2

### R-20261229-1 · 2026-12-29 · Forms that Work: checkbox lists without a "none", and questions the agent could have answered
- Track: practice. Jarrett and Gaffney's category error (ch. 6): the choices on offer lack the answer the person has. People also read an unchecked list as "none of these" (ch. 5), while this page keeps it unanswered.
- Our own data: 758 different answered questions on one machine. 34 were checkbox lists; 21 of them had no option for none, and in 6 of those 21 the answer came through Something else (four said none, all fine or not now; two wrote about the items instead). With such an option it was 1 of 13. Six came from four sets, three of them from one, so this shows that it happens, not how often.
- Single choices and confirms: 24 of 635 went to Something else. In 4 of the 24 the question was an errand or a lookup, and the answer told the agent to do it itself (ch. 2: check first whether you already hold the answer).
- Also in the book and here already: one thing per question, no double negatives, natural order of options, say why you ask, say what is needed before the person starts.
- Sources: Caroline Jarrett and Gerry Gaffney, Forms that Work, 2009, ch. 2, 3, 5, 6
- Magnitude: 0.2 (one lint rule, one rubric point)
- Applied: C-20261229-1

### R-20261218-2 · 2026-12-18 · Plannotator: "Don't ask again" turns an answer into a rule; agents told to ask less
- Track: practice. Plannotator (v0.29.x, Dec 2026) adds a "Don't ask again" tick on an answered card: the agent writes one short rule so the question never returns (user-editable, with Undo), and its Inbox tool tells agents to take their own reversible recommendation and ask only about taste, intent, money or risk, outward-facing or irreversible calls. askwright already has `reversible` and the hidden guess; it has no answer-to-rule step.
- Sources: https://github.com/backnotprop/plannotator/releases (v0.29.30 to v0.29.46)
- Magnitude: 0.3 (a comparable feature worth pointing to)
- Applied: none yet; candidate: an `ask.py` sweep option that drafts a rule line from an answer marked "always", for the owner to keep.

### R-20261218-1 · 2026-12-18 · Scheduled refresh: Claude Code question and elicitation fixes; MCP spec unchanged
- Track: subject. Claude Code 2.1.349-2.1.353 fix MCP tool calls failing while waiting for the user's answer, a background session's second question disappearing, sessions staying "needs input" after an answer, and MCP forms vanishing on reload; 2.1.349 adds opt-in MCP event subscriptions (beta) and `$.mcp.call(..., { asApp: true })` for app-only tools. MCP spec: still 2026-07-28 (next target 2027-03-30). Codex: no stable release since the last check worth a schema change. Tooling beyond Plannotator and testing: nothing new.
- Sources: https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md, https://modelcontextprotocol.io/specification/latest/changelog
- Magnitude: 0.15
- Applied: none (note)

### R-20261208-1 · 2026-12-08 · Look choices shown at the size they have in use
- Summary: one game maker's account of a question round an agent runs before building: it reads the code, notes and reference first and asks only what is left; every question sits on one clickable page with lettered options, a small picture per option (drawing, screenshot or short animation), one suggested pick, a "neither" and a note box; the picks are copied word for word into the task record. askwright already has all of that except one rule the maker calls out: visual options are drawn at their real in-game size, so the pick is not made from an enlarged version. Added to writing-questions.md as one bullet. One person's practice, no measurement.
- Track: practice
- Sources: [r/aigamedev post 1ydy11g and the maker's reply on the question round](https://www.reddit.com/r/aigamedev/comments/1ydy11g/im_a_pathfinder_tabletop_game_master_not_a/) (read 2026-12-08 through a public archive)
- Magnitude: 0.1
- Applied: C-20261208-1

### R-20261205-10 · 2026-12-05 · Refresh baseline: what held, and the quiet tracks
- Summary: refresh pass for 2026-10-24 to 2026-12-05 (one researcher, four tracks). Held: CPython main still has no Range/206 handling, keeps `allow_reuse_address = True` and follows symlinks (3.15 only added `extra_response_headers` and `default_content_type`). Tooling: small local "agent inbox" tools exist (Agentdesk, AskUserQuestionPlus, askuserquestion-mcp), but none has media in questions, so they are noted only. Practice is quiet: the clarifying-question papers (ClarEval, HiL-Bench, Ask or Assume) predate the last check, and HN has had no AskUserQuestion stories since July. The New Stack warns that an agent asking asynchronously may build one option before the answer arrives; askwright's "say which part changes" rule covers that. Testing: no decision-page skill ships evals; Tessl hosts evals for "ask-questions-if-underspecified" (branch-eliminating, scannable questions), a lead for case wording. cost: searches 23 · fetches 37 · tool calls 67.
- Track: subject
- Sources: [CPython server.py](https://raw.githubusercontent.com/python/cpython/main/Lib/http/server.py), [What's new in 3.15](https://docs.python.org/3.15/whatsnew/3.15.html), [Agentdesk](https://raw.githubusercontent.com/Inndy/agentdesk/HEAD/README.md), [The New Stack](https://thenewstack.io/codex-async-developer-messaging/), [Tessl evals](https://tessl.io/registry/skills/github/Dicklesworthstone/pi_agent_rust/ask-questions-if-underspecified/evals)
- Magnitude: 0.1
- Applied: none

### R-20261205-9 · 2026-12-05 · AskUserQuestion limits unchanged
- Summary: still 1-4 questions, 2-4 options and a 12-character header, and not available in subagents; auto-continue is off by default, and `afkTimeoutMs` is now refused in `-p` and the SDK.
- Track: subject
- Sources: [Agent SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input.md), [tools reference](https://code.claude.com/docs/en/tools-reference.md)
- Magnitude: 0.1
- Applied: none (claim holds)

### R-20261205-8 · 2026-12-05 · Synthetic paste will fail in Firefox
- Summary: Mozilla bug 2027025 (unconfirmed): the `ClipboardEvent` constructor ignores `clipboardData`. In WebKit, `clipboardData` is null unless passed in. A reported workaround (construct with an empty DataTransfer, then fill it) is shown for text only, not files. The paste case stays Chromium-only.
- Track: testing
- Sources: [bugzilla 2027025](https://bugzilla.mozilla.org/show_bug.cgi?id=2027025), [workaround gist](https://gist.github.com/tanakahisateru/a9d875a9bfbda866c4a4e2d013a490f6)
- Magnitude: 0.2
- Applied: none (open question updated)

### R-20261205-7 · 2026-12-05 · axe-core 4.14 and Playwright 1.65
- Summary: axe-core 4.14.0 (2026-10-05) turns on `label-content-name-mismatch` (WCAG 2.5.3) by default; 4.14.1 (2026-11-16) changes `color-contrast` and `target-size` for positioned elements and tightens `meta-viewport-scale`. Injection and CSP are unchanged. The repository vendored 4.10.2. Playwright 1.64 and 1.65 (tested against Chrome 157 and Edge 156): actions wait until an element is no longer `inert`, elements in hidden iframes count as hidden, and text the browser does not render drops out of accessible names; nothing changed for clipboard, `bypass_csp` or `add_script_tag`.
- Track: testing
- Sources: [axe-core releases](https://github.com/dequelabs/axe-core/releases), [Deque on 4.14.0](https://www.deque.com/blog/find-label-in-name-issues-in-every-scan-with-axe-core-4-14-0/), [Playwright release notes](https://playwright.dev/python/docs/release-notes)
- Magnitude: 0.3
- Applied: C-20261205-21

### R-20261205-6 · 2026-12-05 · mcp-feedback-enhanced added the guards askwright already has
- Summary: v2.8.2 blocks cross-origin writes to `/api`; v2.9.0 and v2.9.1 (2026-11-30) add a Host check against DNS rebinding, a token made at each start and framing protection; v2.8.4 keeps session history across restarts. Still one feedback box per call.
- Track: tooling
- Sources: [releases](https://github.com/Minidoracat/mcp-feedback-enhanced/releases)
- Magnitude: 0.15
- Applied: none (noted in Current understanding)

### R-20261205-5 · 2026-12-05 · Codex question tool: where the schema comes from
- Summary: Codex 0.174.0 added numeric MCP elicitation fields and defers numbered TUI questions while the person is typing. `codex app-server generate-json-schema` is the official source of the `request_user_input` schema; a third-party SDK shows `id`, `header`, `question`, `options`, `isOther`, `isSecret`, with answers keyed by id.
- Track: subject
- Sources: [Codex changelog](https://learn.chatgpt.com/docs/changelog), [app-server](https://developers.openai.com/codex/app-server.md), [codex_sdk docs](https://hexdocs.pm/codex_sdk/Codex.Protocol.RequestUserInput.Question.html)
- Magnitude: 0.15
- Applied: none (open question updated)

### R-20261205-4 · 2026-12-05 · MCP Apps run in Cursor; not in Claude Code or Codex
- Summary: the official extension matrix lists MCP Apps in Cursor, ChatGPT, Claude web and Desktop, VS Code and Goose; Claude Code has only Tasks, and Codex is absent. Cursor shipped MCP Apps in 2.6 (2026-03-03), so "not in Cursor" was already wrong at creation. Cursor's AskQuestion is still unavailable for some models (staff reply on the forum).
- Track: subject
- Sources: [client matrix](https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/extensions/client-matrix.mdx), [Cursor 2.6](https://cursor.com/changelog/2-6), [Cursor forum](https://forum.cursor.com/t/agents-unable-to-use-the-ask-tool/168032)
- Magnitude: 0.3
- Applied: none (Current understanding corrected)

### R-20261205-3 · 2026-12-05 · Claude Code answers MCP elicitation
- Summary: `elicitation/create` reaches the person in interactive terminal sessions; Esc defers it to `/tasks`. VS Code and `-p`/SDK runs cancel it. With SDK v2 servers Claude Code negotiates the 2026-07-28 revision and serves `input_required` through MCP tasks (keys beyond 16 per task are ignored). Forms are still flat, so this does not replace a set. Resolves R-A04.
- Track: subject
- Sources: [MCP in Claude Code](https://code.claude.com/docs/en/mcp.md), [changelog](https://code.claude.com/docs/en/changelog.md)
- Magnitude: 0.3
- Applied: none (Current understanding and Open questions updated)

### R-20261205-2 · 2026-12-05 · Claude Code mods can submit a prompt as if typed
- Summary: mods (JS/TS handlers, terminal 2.1.287 or later) can draw panes, hold a tool call while they ask the person, and submit a prompt as if typed. Plannotator uses one to deliver Inbox answers as the next turn. The same mechanism could wake an agent when a set is done, in place of SKILL.md Step 4's background `status --wait-done`, but mods do not run in `-p` or the SDK, and Plannotator's does not run on Windows. Not built: an open question.
- Track: subject
- Sources: [mods overview](https://code.claude.com/docs/en/plugins/mods/overview.md), [changelog](https://code.claude.com/docs/en/changelog.md)
- Magnitude: 0.4
- Applied: none (open question)

### R-20261205-1 · 2026-12-05 · Plannotator's Inbox now covers most of askwright's niche
- Summary: Plannotator (backnotprop/plannotator; 16.6k stars; MIT/Apache-2.0; releases almost daily, v0.29.20 on 2026-12-05) gained an Inbox in v0.28.8, shown on HN on 2026-10-09. Agents leave questions and keep working: single choice, multi and free text with Other, a note, a visible "Recommended" pick and about 8 per round; picture choices and images in the question; sound and video in messages (v0.29.2); files and pictures attached to replies (v0.29.3). Threads are files under `~/.plannotator/inbox`, the server binds 127.0.0.1, and Tailscale reaches phones. Replies reach Claude Code as a new turn through a mod (2.1.287 or later; not on Windows, `-p` or the SDK) and Codex 0.149 or later; other harnesses use `read_thread` and `wait_for_reply` over MCP. The `plannotator-inbox` skill has 389 installs on skills.sh since 2026-10-27. Gaps against askwright: the local API is unauthenticated, the recommended pick is shown openly (no hidden guess), answers are anchored to question text (a reworded question leaves its answer "unanchored"), no compare, rank, scale or pixel kinds, no lint, no study mode, and since v0.29.15 it sends anonymous usage totals by default that `DO_NOT_TRACK` no longer stops. Answers the open question on Plannotator (R-T09).
- Track: tooling
- Sources: [Inbox](https://docs.plannotator.ai/open-source/inbox.md), [questions workflow](https://docs.plannotator.ai/open-source/workflows/questions.md), [local API](https://docs.plannotator.ai/open-source/reference/local-api.md), [releases](https://github.com/backnotprop/plannotator/releases), [HN](https://hn.algolia.com/api/v1/search_by_date?query=plannotator&tags=story), [skills.sh](https://www.skills.sh/backnotprop/plannotator/plannotator-inbox)
- Magnitude: 0.65
- Applied: C-20261205-20

### R-20261204-2 · 2026-12-04 · Stale approvals: does an answer still match what it approved
- Summary: the awesome-copilot verify-agent-action skill reviews an approval packet before a consequential action, failing it when any field of the action changed after approval (an action digest bound into the approval, plus nonce, expiry and use count). askwright already records `q_rev` on each answer and reports `stale` when it differs from the question's `rev`, but `rev` only moves when the author bumps it by hand, and nothing hashes the question text or the files it shows. Measured on the local sets (151 with questions.json and answers.json): 0 sets ever bumped a `rev`, so `stale` never fired, while 57 sets had questions.json written more than a minute after their last answer write. Whether those edits were material, and whether an agent then acted on the old answer, cannot be seen from disk. Not built; follow-up if wanted: store a digest of each question's text, options and shown media in the answer at submit, report `stale` when the digest differs on `status`/`answers`, then re-count stale answers.
- Track: practice
- Sources: [verify-agent-action](https://github.com/github/awesome-copilot/tree/main/skills/verify-agent-action) (MIT)
- Magnitude: minor
- Applied: none

### R-20261204-1 · 2026-12-04 · Critic lens for decision pages (devil's advocate agents)
- Summary: two awesome-copilot agents (critical-thinking, devils-advocate) are chat personas that raise one objection at a time and end with a synthesis of unresolved risks. Measured on the local answered sets (251 readable, 1060 questions): the person's pick differed from the agent's guess on 461 of 898 guessed questions (51%), and on 31 of 50 one-pager questions (62%), so guesses on major calls are wrong more often than right. Of 53 one-pagers, only 1 carried an `options_compared` block, the place the writing rubric puts "what is against each option"; the other 52 argued only for. The gap is enforcement of an existing rule, not a missing persona. A conversational critic does not fit an async page. Not built; follow-up if wanted: an `ask.py lint` warning when a `one_pager` has no `options_compared` block with non-empty `cons`, then re-measure the share of one-pagers that carry it.
- Track: practice
- Sources: [critical-thinking.agent.md](https://github.com/github/awesome-copilot/blob/main/agents/critical-thinking.agent.md), [devils-advocate.agent.md](https://github.com/github/awesome-copilot/blob/main/agents/devils-advocate.agent.md) (MIT)
- Magnitude: minor
- Applied: none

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
