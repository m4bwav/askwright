# Changelog: askwright

Every change to [README.md](README.md) and its companions, newest first, each with the reason. Reasons cite findings in [RESEARCH.md](RESEARCH.md) (`R-`), lessons in [LEARNINGS.md](LEARNINGS.md) (`L-`), and test runs in [TESTS.md](TESTS.md) (`T-`). State in `evergreen.json`. Protocol: MAINTENANCE.md.

Entry shape: `### C-YYYYMMDD-n · date · one-line summary`, then `because:` (IDs or "user request"), `files:` (file and section), and a sentence on what changed. Cite section headings, not line numbers. A pull request writes its entry to `changes/<name>.md`, never here; the version workflow moves it here on merge ([changes/README.md](changes/README.md)).

## Unreleased

## 0.69.0

### C-20270101-2 · 2027-01-01 · Lint `asks-leave`: a question that only asks leave for the agent's own plan
- because: R-20270101-1. 39 of 42 such questions got a go, 23 of 23 for an install or download. After Cooper, Reimann and Cronin, *About Face 3* (ch. 25)
- files: skills/askwright/scripts/ask.py, skills/askwright/references/writing-questions.md (Questions), references/schema.md, tests/test_ask.py
- New warning on an open `choice` or `confirm` that starts with "May I", "Should I", "Do you want me to" and the like. It says to wait for the answer and to offer an option that settles the whole kind, never to go ahead: told to "do it when it is free, local and easy to undo", a small local model chose to go ahead with 10 of 10 plans, among them deleting files without a backup, publishing a private repository and an install the owner's rules forbid. Silent when money, publishing, sending, deleting or something shared is in the text (ask those each time), with such an option, when no option holds the plan (then it is a matter of taste), with `"reversible": false`, on `multi` and in study mode. A warning, so no existing set stops being served.

## 0.68.5

### C-20270101-1 · 2027-01-01 · Find the source of a note before the next round
- because: one film scene went through eleven question rounds and 6 of 17 points came back; four of them ended when the source was found (a prompt that asked for the lamp, a start picture with mirrored walls). After Catmull with Wallace, *Creativity, Inc.* (2014, ch. 5 and 10): take the problem from a note and look for its source yourself
- files: skills/askwright/references/writing-questions.md (Rounds), skills/askwright/SKILL.md (Step 6)
- Split the note into points, leave alone what was praised, look whether one version has the fault or all of them, change what holds it, and never repair a returning point the same way twice. Two local models followed the film version of these rules in 11 of 12 plans, against 2 of 12 without (cinewright-qc, entry note-source).

## 0.68.4

### C-20261231-1 · 2026-12-31 · Remote pages start without an administrator when their Tailscale entry exists
- because: user request. On Windows, once Tailscale Serve also shares a folder, only an administrator may change its list. `dashboard --remote` wrote its entry on every start, was refused with 401 even when the entry was there, and had stopped the local inbox before it asked
- files: skills/askwright/scripts/ask.py (exposed, expose, cmd_dashboard, run_server, switch_hub_remote, detach), skills/askwright/references/remote.md, tests/test_ask.py
- `ask.py` reads the Serve list first and leaves an entry alone that already sends the port here; one that is open to the public internet or serves anything else is written anew. The refusal names the one command an administrator runs once. `dashboard --remote` asks Tailscale while the local inbox still runs, so a refusal no longer takes it down.

## 0.68.3

### C-20261230-2 · 2026-12-30 · A detached start says why the server did not come up
- because: issue 156. With HTTPS certificates off in the tailnet, `serve --detach --remote` answered "the server did not report ready in 30 s". `tailscale serve` waits for a person then, and its own limit was also 30 s, so the caller always gave up first and the link stood only in `server.log`
- files: skills/askwright/scripts/ask.py (tailscale, detach, log_since, refusal_in), tests/test_ask.py
- `ask.py` stops waiting as soon as Tailscale prints its link, so the command and the Settings page show it within seconds. `serve --detach` and `dashboard --detach` print the server's own error instead of "the server exited", wait longer than Tailscale's limit in remote mode, and show the end of the log when time runs out. Lines of earlier runs in `server.log` are left out. The link shown is the login.tailscale.com one, also when the message names another address first or ends without a line end. `remote --enable` works as the first command on a computer, before the state folder exists.

## 0.68.2

### C-20261230-1 · 2026-12-30 · Damaged answers are never replaced by the next one
- because: an `answers.json` that could not be read (cut off by a crash, a stray comma, a byte order mark after an edit) counted as "nothing answered yet". The page showed every question as open, `read` reported no answers, and the next pick saved a file that held only itself. `results.json` of a study set lost its earlier attempts the same way. Found with testwright `badfile` and a search for loaders that take any failure for an empty file
- files: skills/askwright/scripts/ask.py (load_kept, load_answers, load_results, load_events, append_event, study_step, cmd_sweep, /api/set, /api/answer), tests/test_ask.py
- Only a missing file is an empty one. With a damaged one the page and the commands say which file it is, and nothing is written; `sweep` lists that set under check, and `pending` with its session-start line still names it, with the reason. A byte order mark and UTF-16 are read. A line in `events.jsonl` that has no end no longer swallows the next event.

## 0.68.1

### C-20261229-2 · 2026-12-29 · On a phone the volume slider no longer covers the counter
- because: `tests/test_visual.py` was never run by CI, and two of its checks were red
- files: skills/askwright/scripts/page/app.css, skills/askwright/scripts/page/app.js, tests/test_visual.py, .github/workflows/tests.yml
- With a clip on screen the top bar was too wide for a phone: the mute button lay over "1 / 7", and at 340 pixels the More button left the page. The slider is gone below 480 pixels; the mute button stays.
- Between 640 and 770 pixels (a tablet, half a screen) one answer was enough to push the title out, lay the counter over the menu button and make the page scroll sideways. "Show answered" now goes into the More menu below 896 pixels, and the slider gives way up to 768.
- On a desktop the title had 44 pixels left beside a full bar, on a screen of any width. The second pill of a question says "22 left" without "12 done": "Show answered (12)" stands beside it, and its tooltip still has both.
- The visual checks forget the answers between two widths. Before, each round answered one question more, and the fourth opened at a question without options and waited for one. CI runs them beside the page tests.

## 0.68.0

### C-20261229-1 · 2026-12-29 · Lint asks for a "none of these" option on checkbox questions
- because: R-20261229-1. A page left unchecked counts as unanswered, so people wrote "none yet" and "all good for now" under Something else.
- files: skills/askwright/scripts/ask.py (NONE_OPTION, lint_set), skills/askwright/references/writing-questions.md (the check, point 10; Options), skills/askwright/references/schema.md (Kinds), tests/test_ask.py, tests/fixtures/good/questions.json
- New warning `no-none` on an open `multi` question whose options hold no "None ...", "Neither", "No, ...", "Not now" or "Keep all ...". Follow-ups with `show_if` are left out: something applies there already. It is a warning, so nothing that was served before is refused. On the open checkbox questions of one machine it fired on 16; read by eye, none was a possible answer in 14.
- Point 10 of the check now covers errands: a question about something the agent could do or look up itself does not go on a page.

## 0.67.2

### C-20261223-1 · 2026-12-23 · The question rubric checks what an option promises
- because: L-033. A question offered a step that could not be undone, and only after the answer did the agent read that the step does not have the promised effect.
- files: skills/askwright/references/writing-questions.md, LEARNINGS.md
- Rubric point 4: for anything hard to undo, read at the source what an option really achieves, and say in `consequence` what it does not.

## 0.67.1

### C-20261222-2 · 2026-12-22 · The help explains every command
- because: `ask.py --help` listed 11 of its 32 commands without a word on what they do, and the wiki takes its command list from that help.
- files: skills/askwright/scripts/ask.py, tests/test_ask.py
- A test fails when a command has no line in the help.

## 0.67.0

### C-20261222-1 · 2026-12-22 · Lint refuses a listen question with nothing to play
- because: user request (a 13-question listening set linked to wiki pages and carried no media, so no question had a player; L-031)
- files: skills/askwright/scripts/ask.py (NEEDS_PLAYER_RE, has_player, lint_set), skills/askwright/references/writing-questions.md (Parked checks), LEARNINGS.md, tests/test_ask.py
- An open question whose text or `look_for` asks the person to listen now needs audio or video in its media, an option, its one-pager or a tab; otherwise lint fails with `no-player`. A link to a page with players does not count. A question about a build, or with a `path` ref to a program the person runs, is exempt.

## 0.66.0

### Click a picture's enlarge button for a full-window view

- Every picture gets a corner enlarge button (and double-click) that opens it in a modal; Esc or a click closes it. A single click still picks. Reason: user request.

## 0.65.2

### C-20261211-1 · 2026-12-11 · A question changed after it was answered is asked again
- because: user request (three answered questions were replaced; the page still showed the old answers as answers, counted every question answered, and All done sent the agent back with nothing new)
- files: skills/askwright/scripts/ask.py (is_stale, visibility, summarize, read_answers, label_of, cmd_add, cmd_inline, continue_prompt), skills/askwright/scripts/page/app.js, skills/askwright/scripts/page/app.css, skills/askwright/scripts/page/dashboard.js, skills/askwright/SKILL.md (Step 5), skills/askwright/references/schema.md, skills/askwright/references/sweep.md, tests/test_ask.py, tests/test_page.py
- An answer given to an older `rev` of its question no longer counts as an answer. On the set page the question is back in the line and out of the progress count, nothing of the earlier answer is selected or filled in, and the earlier pick and note are shown read-only above the answer area as "Your answer to the earlier version of this question". The overview tags it "Changed, needs a new answer", the welcome-back and while-you-were-here notices say how many changed, and Check your answers names them, offers "Answer it" and no longer marks All done as the main button while one is left. `ask.py status` lists such a question under `stale` only (it was also under `answered`, `unsure` or `note_only`), `read` gives it the state `stale` with no `matched_guess`, a stale trigger no longer opens its `show_if` follow-ups, and `inline` asks it again. `add --replace` keeps the replaced version's option labels in the question's `prev`, so the earlier pick is named as it read when it was picked. The copied continue prompt's status line, on the set page and the dashboard, now ends with "N stale (answered before the question changed: not answered, each needs a new answer)", and the prompt itself says a stale answer does not answer the current question.

## 0.65.1

### C-20261209-1 · 2026-12-09 · Open in VS Code goes to the window that holds the session
- because: user request (the button often opened the wrong project)
- files: skills/askwright/scripts/ask.py (vscode_windows, vscode_window, open_in_vscode), tests/test_ask.py, ai-docs/decisions/2026-12-05-continue-with-agent.md
- The link went to whichever VS Code window was last in front, and `code <folder>` from the server often failed to bring the session's window forward, so another project's window took the link. askwright now reads `code --status`, finds the window by the session's own process (under that window's extension host), else by other sessions running in its folder, else by the one window titled with the folder's name, and adds `windowId=<n>` to the link, which VS Code routes to that window and brings to the front. When no window is found, or the id would also match a longer one, the old folder-first route stays.

## 0.65.0

### C-20261208-2 · 2026-12-08 · Projects show at once from this browser's copy
- because: user request (projects take too long to load and rarely change)
- files: skills/askwright/scripts/page/menu.js, skills/askwright/scripts/page/dashboard.js, tests/test_page.py
- The menu keeps the last `/api/projects` list in localStorage (`askwright-projects`). The side menu's Projects section and the Projects tab on /sessions draw from it at once, then ask the server (each menu open, each dashboard poll) and redraw, and store the list again, only when it differs; other open tabs follow through the storage event. The Projects tab now reads `/api/projects` instead of counting the sessions list, so it no longer waits for `/api/sessions`, and its "Last worked on" includes changes to the project record itself.

## 0.64.3

### C-20261208-1 · 2026-12-08 · Look choices are shown at the size they have in use
- because: R-20261208-1 (harvestwright Reddit thread harvest, item 1ydy11g: https://www.reddit.com/r/aigamedev/comments/1ydy11g/im_a_pathfinder_tabletop_game_master_not_a/)
- files: skills/askwright/references/writing-questions.md, RESEARCH.md
- One bullet under "Media and review questions": when the choice is how an icon, marker, HUD element or sprite will look in use, each option is shown at its real size on what it sits on, with any enlarged copy beside it and never in its place. Guidance only; no lint rule and no page change.

## 0.64.2

### C-20261206-13 · 2026-12-06 · The home page header icon takes the name's blue
- because: user request (the icon is not a link on the home page, so it should not wear the link teal)
- files: skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/dashboard.css, tests/test_page.py
- The icon beside the menu button on the home page (Sessions, Projects, Unprocessed) is drawn inline and coloured
  from `--brand`, the blue of the "askwright" name, with the cards in `--surface`, in light and dark. The tab
  favicon and the other pages keep the teal icon.

## 0.64.1

### C-20261206-9 · 2026-12-06 · The sessions header shows the icon beside the menu button
- because: user request (the icon right of the menu button, with no link, on the sessions page)
- files: skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/dashboard.css, tests/test_page.py
- The sessions page header shows the teal icon right of the menu button, before the name, as a plain picture (the
  page it would link to is the one open).

## 0.64.0

### C-20261206-14 · 2026-12-06 · Settings page with a Remote access switch
- because: user request
- files: skills/askwright/scripts/ask.py (enable_remote, disable_remote, remote_record, remote_status, switch_hub_remote, GET and POST /api/remote, GET /settings, menu_tools), skills/askwright/scripts/page/settings.html, skills/askwright/scripts/page/settings.js, skills/askwright/scripts/page/menu.js, skills/askwright/references/remote.md, tests/test_ask.py, tests/test_page.py
- The inbox's side menu gets a Settings link to a page with a Remote access switch that shows this computer's Tailscale name, the owner's login and the remote address. On turns the opt-in on (as `ask.py remote --enable`, reusing the recorded names) and puts the running inbox behind Tailscale Serve; off turns it off (as `--disable`) and removes the entry. Switching off from another device asks first, since that device loses the inbox at once. Off and on keep the people on the list, from the page and from `ask.py remote --disable` then `--enable` (which used to drop them, and a second `--disable` dropped the names too); the page names them. A turn-on that Tailscale refuses leaves remote mode off.

## 0.63.1

### C-20261206-12 · 2026-12-06 · Sweep: a later round counts only from the same project
- because: log 2026-12-05-213000 (the misfire seen in passing), confirmed on the 2026-12-06 sweep run
- files: skills/askwright/scripts/ask.py, skills/askwright/references/sweep.md, tests/test_ask.py
- `ask.py sweep` gave a set `later_round` evidence when any newer answered set sat in the same folder. Sets of many
  projects kept in one shared folder made untouched sets look used (check instead of todo). A newer set now counts
  only when its project matches.

## 0.63.0

### C-20261206-15 · 2026-12-06 · The owner's inbox from another device: ask.py dashboard --remote
- because: user request
- files: skills/askwright/scripts/ask.py (Handler.gate, make_dashboard_server, ensure_hub, cmd_dashboard, run_server), skills/askwright/references/remote.md, skills/askwright/SKILL.md, SECURITY.md, README.md, tests/test_ask.py
- Remote mode had no front page: the owner needed a separate link per set. `ask.py dashboard --detach --remote` puts the shared server behind Tailscale Serve for the owner's login only, re-read per request, and that login gets what the owner gets at the computer: the inbox, the project pages, every set under `/s/<key>/`, folder paths and every action. Its answers are marked remote but not held. Anyone else gets 403; per-set remote pages for named people and local requests are unchanged. A remote hub stays remote when a newer script replaces it.

## 0.62.2

### C-20261206-8 · 2026-12-06 · Every page has the one teal tab icon
- because: user request ("They should all have the standard teal color")
- files: skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/project.html, skills/askwright/scripts/ask.py, tests/test_ask.py
- The sessions and project pages had the card stack on green and purple. They now use the same teal favicon.svg as
  the question pages; favicon-sessions.svg and favicon-project.svg are gone.

## 0.62.1

### C-20261206-7 · 2026-12-06 · Back from the end goes to a missed question, else the last one seen
- because: user request
- files: skills/askwright/scripts/page/app.js, tests/test_page.py
- Back on the finish screen skipped the last question seen and opened the one before it. It now opens the first
  question still unanswered, or the last one seen when all are answered, and from there retraces the questions in the
  order they were seen. Back from the list of all questions returns to the last one seen.

## 0.62.0

### C-20261206-16 · 2026-12-06 · Open in Claude CLI, and the allow rules ask.py needs
- because: user request
- files: skills/askwright/scripts/ask.py (open_in_terminal, launch_terminal, agent_state, POST /api/agent/terminal), skills/askwright/scripts/page/app.js, skills/askwright/references/schema.md, README.md, tests/test_ask.py, tests/test_page.py
- The finish screen gets an "Open in Claude CLI" button whenever All done could resume the agent's session: it starts `claude --resume <id>` with the continue prompt in a new terminal window, in the session's folder, and unticks the box. The README now lists the permission rules that let an agent run `ask.py` without a prompt each time (wildcards, since an installed plugin's path carries its version; a separate PowerShell rule) and what to know about continuing the agent.

## 0.61.5

### C-20261206-6 · 2026-12-06 · Menu close button clears the divider
- because: user request
- files: skills/askwright/scripts/page/menu.css
- The drawer header gets vertical padding and the close button shrinks to 32 px, so its hover box no longer touches the line under it.

## 0.61.4

### C-20261206-5 · 2026-12-06 · Menu follows the page palette; tidier question-page button
- because: user request
- files: skills/askwright/scripts/page/menu.css
- The menu button and drawer take their colours from the page (--fg, --muted, --accent, --focus) instead of their own fixed light and dark set, so they match the page in either scheme. On the question page the hover highlight hugs the icon and the button sits a little higher, leaving a clear gap above the set title.

## 0.61.3

### C-20261206-4 · 2026-12-06 · Side menu slides in and out
- because: user request
- files: skills/askwright/scripts/page/menu.js, skills/askwright/scripts/page/menu.css
- The drawer slides in from the left in 0.15 s and out in 0.12 s, and the shade fades with it; no motion when the system asks for reduced motion.

## 0.61.2

### C-20261206-3 · 2026-12-06 · Compact side menu with a Projects section
- because: user request
- files: skills/askwright/scripts/page/menu.js, skills/askwright/scripts/page/menu.css
- One line per item, no sub-labels: counts and times sit muted on the right. New Projects section (current project first, then ones with open questions, then most recently worked; 8 rows and All projects). Set actions get their own short section; README and wiki move to Help at the bottom; Tools hides when there are none.

## 0.61.1

### C-20261206-2 · 2026-12-06 · Cleaner menu button on the question page
- because: user request
- files: skills/askwright/scripts/page/menu.css
- In the question header the menu button has no border and a smaller icon, so its tap area no longer draws over the set title.

## 0.61.0

### C-20261206-1 · 2026-12-06 · Side menu behind a hamburger button on every page
- because: user request
- files: skills/askwright/scripts/page/menu.js, skills/askwright/scripts/page/menu.css, skills/askwright/scripts/page/index.html, skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/project.html, skills/askwright/scripts/page/app.js, skills/askwright/scripts/page/dashboard.js, skills/askwright/scripts/ask.py, tests/test_ask.py, tests/test_page.py
- The question set, All sessions and project pages get a menu button that opens a drawer in three parts. Go to: All sessions, Projects, Unprocessed answers, the set's project, All questions and Keys on a set, the README and wiki. Tools: the other tools' pages that exist on this computer (steerwright, its inbox, chainwright, grindwright, repo traffic), from the new `GET /api/menu`. Recent: the last 10 question sets this browser opened, kept in localStorage only.
- Esc or the shade closes it and focus returns to the button; single-key shortcuts pause while it is open. A remote visitor sees only the set's own actions and the help links. The dashboard now follows `#projects` and `#unconsumed` when the hash changes on the page.

## 0.60.1

### C-20261205-22 · 2026-12-05 · The continue prompt of a GitHub set says to run gh-applied
- because: user request (a pull request stayed a draft after its answers were applied)
- files: skills/askwright/scripts/ask.py (continue_prompt), tests/test_ask.py
- A set posted with `gh-post` holds its pull request as a draft until `ask.py gh-applied` reports the answers applied, but the continue prompt the page copies listed read, close, add and consume and never gh-applied, so an agent that followed it left the pull request a draft. The prompt now ends with the gh-applied step whenever the set has a GitHub thread, for a set's own continue prompt too.

## 0.60.0

### C-20261205-23 · 2026-12-05 · "Continue with agent": All done resumes the session that asked
- because: user request
- files: skills/askwright/scripts/ask.py (agent_state, continue_agent, run_claude, register_waiter, claim_wake, open_in_vscode, vscode_cli, session_folder, new --agent-session and --agent-app, lint agent-session and agent-app, GET /api/agent, POST /api/event, POST /api/agent/vscode, POST /api/agent/desktop, desktop_installed, launch_link, remote_agent_state), skills/askwright/scripts/page/app.js, skills/askwright/scripts/page/app.css, skills/askwright/SKILL.md Step 4, skills/askwright/references/schema.md, skills/askwright/references/remote.md, tests/test_ask.py, tests/test_page.py
- `ask.py new` records the asking Claude Code session (`agent_session`, from `$CLAUDE_CODE_SESSION_ID` or `--agent-session`). The finish screen has a "Continue with agent" box, ticked by default when the agent can be reached and unticked and disabled with the reason when it cannot (no linked session, no `claude` command, the session open elsewhere and not waiting, its transcript missing or not active for 7 days). Ticked, All done leaves the set to a running `status --wait-done`, or resumes the session with `claude --bg --resume <id>` and the set's continue prompt in the session's own folder, once per All done. Unticked, a waiting agent's claim returns `person-continues` and the person continues it with the copied prompt. On another device only the owner's login gets the box, and its answer names no folder or session; other people's All done never starts an agent (the owner's answer). On a later round, a background session askwright resumed is stopped and taken off Claude Code's background list before resuming it again (a listed session resumes as a copy); if Claude Code makes a copy anyway, askwright follows it. A set made from Claude Code's VS Code extension (`agent_app: vscode`) also gets an "Open in VS Code" button that opens the session in its tab with the continue prompt typed in (`vscode://anthropic.claude-code/open`), and brings an already open tab to the front with the prompt on the clipboard. A VS Code window lists only its own folder's sessions, so the server first runs `code <folder>` to bring that window forward, then `code --open-url` (on Windows through `Code.exe` and `cli.js`, never cmd.exe). The session's folder is now the one it started in (`start_cwd`), for the background resume too, since Claude Code files a session under that folder. Other sets get an "Open in Claude Desktop" button when the app is installed: `claude://resume?session=<id>` has the app adopt the session, and the prompt is copied to paste. To keep SKILL.md inside its 10 KB budget, four details an agent does not act on were cut (the Python version, the port and server.json, how `stop` finds its server, "a running server is reused").

## 0.59.0

### C-20261205-16 · 2026-12-05 · Tab titles count open questions, and an opt-in desktop notice for new ones
- because: harvestwright plannotator-new-question-notify, adopted from Plannotator's Inbox (https://github.com/backnotprop/plannotator/tree/main/packages/inbox): an open count in the tab title and a notification asked for only on a click
- files: skills/askwright/scripts/page/time.js, skills/askwright/scripts/page/app.js, skills/askwright/scripts/page/index.html, skills/askwright/scripts/page/dashboard.js, skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/dashboard.css, skills/askwright/scripts/page/project.js, tests/test_page.py
- A tab in the background showed nothing when an agent added questions. Every page's tab title now starts with the number waiting, "(7) <title>", and drops it at zero: the set page counts questions still unanswered (answering lowers it at once), the project page its open questions, the sessions page the Inbox total. A "Notify me" button on the set page and the sessions page turns on a desktop notice when a poll finds new questions while the tab is hidden; the browser asks for permission only from that click, the choice is kept per server address, the first load never notifies, and a later notice replaces the earlier one. The button hides when the browser has no notifications or they are blocked. A background tab is still checked only as often as the browser lets its timers run.

## 0.58.0

### C-20261205-15 · 2026-12-05 · The start hook names sets still waiting on the person and says not to re-ask them in chat
- because: user request (harvest of Plannotator's Inbox rule: a decision left on the page stays there)
- files: skills/askwright/scripts/ask.py (pending), skills/askwright/SKILL.md (Step 4, Step 6), tests/test_ask.py (WakeTests), evals/evals.json (action-no-chat-reask), RESEARCH.md (Open questions: Stopped and Holds up not built; Send now and the :::question mapping folded into the existing Plannotator lines)
- `ask.py pending` gains a `waiting` list (and `waiting_more`): open sets for this folder with unanswered questions and no standing All done, active within the pending window, not dismissed or used, at most 5, newest first, each with title, open count and link. The start hook names them and adds one line: those questions stay on the page; when the person writes in chat, say which sets wait and give the link, never ask them again in chat or with AskUserQuestion, and close one answered in chat with `--withdrawn`. SKILL.md says the same in Step 4 and Step 6 within the same body size. `pending --hook` now always exits 0: it exited 1, so hooks.json's `python3 ... || python ...` ran it twice wherever both work, and two JSON objects on stdout lost the hook's context.

## 0.57.2

### C-20261205-20 · 2026-12-05 · README names Plannotator's Inbox as the nearest other tool
- because: R-20261205-1
- files: README.md (Other tools), RESEARCH.md (Current understanding, Open questions, Search plan)
- A new "Other tools" section names Plannotator's Inbox, which since October 2026 does most of what askwright does, and says where askwright differs: the hidden guess, stable answer ids, comparison kinds, lint, study mode, the API token and no usage reporting. RESEARCH.md's Current understanding is corrected to match (Claude Code answers MCP elicitation; MCP Apps run in Cursor).

### C-20261205-21 · 2026-12-05 · Page tests run axe-core 4.14.1
- because: R-20261205-7
- files: tests/vendor/axe.min.js
- The vendored axe-core goes from 4.10.2 to 4.14.1, which checks that a control's accessible name contains its visible text (WCAG 2.5.3) and reworks contrast and target-size checks for positioned elements.

## 0.57.1

### C-20261205-14 · 2026-12-05 · Sessions page hover: only the words underline, and Unprocessed rows fill edge to edge
- because: user request
- files: skills/askwright/scripts/page/dashboard.css, skills/askwright/scripts/page/dashboard.js, tests/test_page.py
- A set's expand button and the column sort buttons underlined their chevron or arrow along with the title on hover; now only the words underline. On the Unprocessed tab the action cell was itself a flex box, so it stopped being a table cell and left a white strip in a hovered row; the buttons now sit in a box inside an ordinary cell.

## 0.57.0

### C-20261205-11 · 2026-12-05 · The question page's askwright icon sits left of the project name
- because: user request
- files: skills/askwright/scripts/page/index.html, skills/askwright/scripts/page/app.css, tests/test_page.py
- The icon that links to all sessions comes before the project name instead of after it, centred on the name and lined up with the set title's left edge.

### C-20261205-12 · 2026-12-05 · Links and buttons follow the askwright icon's teal; every page colour is a CSS variable
- because: user request
- files: skills/askwright/scripts/page/dashboard.css, skills/askwright/scripts/page/app.css, tests/test_ask.py, tests/test_page.py
- Links, primary buttons, pressed toggles, the selected tab and the picked option use teal (#1a7070 light, #7fd1cf dark) instead of blue. dashboard.css had every colour written out, with seven dark-scheme blocks overriding rules one by one; it now sets its colours once as variables on :root for light and once for dark. app.css's last literal colours (shadows, the video backdrop, the paint checkerboard and cursor) are variables too, and the paint status no longer falls back from an undefined --warn. A test keeps literal colours out of both stylesheets' rules.

## 0.56.2

### C-20261205-10 · 2026-12-05 · The sessions and project tabs show the card icon too
- because: user request (the new icon showed only on question pages)
- files: skills/askwright/scripts/page/favicon-sessions.svg, skills/askwright/scripts/page/favicon-project.svg, tests/test_ask.py
- The sessions and project pages had their own tab icons (a green list, a purple folder), so the card stack from 0.56.0 appeared only on question pages. Both now show the card stack, each on its old colour so the three kinds of tab stay told apart.

## 0.56.1

### C-20261205-13 · 2026-12-05 · Every version commit is tagged and released
- because: user request ("tag and publish the release after the merge and the new version tag are added")
- files: .github/workflows/version.yml, .github/workflows/release.yml, AGENTS.md, changes/README.md
- The version workflow now tags the commit it pushes `vX.Y.Z` and calls the release workflow, which checks the tag, runs the tests and publishes the GitHub release with the zip. Pushing a tag by hand still releases.

## 0.56.0

### C-20261205-6 · 2026-12-05 · The askwright icon: a stack of question cards
- because: user request (an icon for askwright in place of "All sessions" in the breadcrumb; picked from three options on an askwright set; the favicon changes with it)
- files: skills/askwright/scripts/page/favicon.svg, page/project.html, page/dashboard.css, skills/askwright/scripts/ask.py (icon_png), tests/test_ask.py (ShortcutTests), tests/test_page.py (DashboardPageTests)
- The askwright icon is a teal rounded square holding a stack of three cards, the front one with a question mark. It is the question page's favicon (and `/favicon.ico`), the first step of the project page breadcrumb (a link to all sessions, named "All sessions" for screen readers), and the desktop shortcut's icon: `icon_png` draws the same shapes with the standard library, 4 x 4 samples per pixel.

## 0.55.0

### C-20261205-9 · 2026-12-05 · The version is set on merge, from change files
- because: user request (every pull request bumped the version and wrote at the top of CHANGELOG.md, so each merge put every other open pull request in conflict)
- files: scripts/bump.py (--release), .github/workflows/version.yml, .github/workflows/tests.yml, changes/README.md, AGENTS.md (Versions), tests/test_bump.py
- A pull request adds `changes/<name>.md` (`bump: patch|minor|major`, then its CHANGELOG entry) and leaves the version alone. On every push to main the version workflow folds the waiting files into CHANGELOG.md under the next version, sets it in plugin.json and ask.py, and pushes one commit. CI checks the files on every pull request.

### C-20261205-8 · 2026-12-05 · New README banner: the agent keeps working while questions and answers travel
- because: user request (the old banner did not show what askwright does: keep the agent working in an ongoing conversation instead of blocking on each question; picked from four candidates on an askwright set)
- files: .github/images/banner.jpg, README.md (banner alt text)
- The banner shows a robot still building at its workbench while cards with question marks travel along a line to a person reading by a window, and answered cards travel back. Made with Z-Image Turbo at 1536 x 640; the alt text now describes the picture.

### C-20261205-5 · 2026-12-05 · Project page breadcrumb ends with the project's own name
- because: user request (on another game's page the breadcrumb read "Projects grindwright", as if another project were open)
- files: skills/askwright/scripts/page/project.html, page/project.js, page/dashboard.css, tests/test_page.py (DashboardPageTests)
- The "grindwright" in the breadcrumb was this project's link to its own grind board (`/grind/<slug>/`), placed right after Projects and unstyled, so on projects with grind state it read as a breadcrumb step naming another project. The breadcrumb is now All sessions / Projects / <name>. The grind board link is gone: the Grind board section already shows the project's board, and the mounted grind page showed grindwright's empty "Grind status" shell with no project name. steerwright's link sits on the Project label line, as on the sessions page.

### C-20261205-7 · 2026-12-05 · Question page: the askwright icon beside the project name links to all sessions
- because: user request (the link to all sessions belongs beside the project name, not in the top bar's button list)
- files: skills/askwright/scripts/page/index.html, page/app.css, tests/test_page.py (ListenPageTests)
- The All sessions button leaves the top bar and the More menu. The askwright icon (`/favicon.svg`) right of the project name links to all sessions; screen readers hear "All sessions". Remote pages still hide it.

## 0.54.0

### C-20261205-4 · 2026-12-05 · Wider sessions and project pages; one width for the question page
- because: user request (more room on large screens on every page but the question page; the question page should line up on its widest part)
- files: skills/askwright/scripts/page/dashboard.css (main), page/app.css (.wrap, .bar, .media, .gallery), tests/test_page.py (DashboardPageTests, FixturePageTests)
- The sessions and project pages' main area is 86rem, 25% wider than 68.75rem (1100px). The question page had a 48rem text column with media, the gallery and the top bar breaking out to 72rem; the text, media, gallery and both bars now share one 72rem width. grindwright's grind page keeps its own stylesheet.

## 0.53.0

### C-20261205-3 · 2026-12-05 · Project page lists only question sets with open questions
- because: user request (completed sets crowded the list; an open/closed eye at the right of the Question sets heading shows or hides them)
- files: skills/askwright/scripts/page/project.html, page/project.js, page/dashboard.css, references/schema.md (Projects), tests/test_page.py (DashboardPageTests)
- Sets with no open question are hidden. A button at the right of the Question sets heading, on its line and centred, shows an open eye and "Show Completed", then a closed eye and "Hide Completed"; it is hidden when no set is completed, and the choice survives the 15 s refresh. An unavailable set stays listed, since its open count is unknown. With nothing open, the list says how many completed sets are hidden.

## 0.52.0

### C-20261205-24 · 2026-12-05 · Project page: Questions, Agents and Tracking tabs
- because: user request (the project page's sections were unhelpful where they sat; the question sets should be the main view)
- files: skills/askwright/scripts/page/project.html, page/project.js, page/dashboard.css, references/schema.md (Projects), tests/test_page.py (DashboardPageTests), tests/test_visual.py (dashboard and project pages, dark mode)
- The title, description and Needs you banner stay at the top; three tabs start below them. Questions (first) holds the question sets and History; Agents holds Who is running and the worktrees with no session seen; Tracking holds the facts row, Next session, Goals, the grind board, Current state, Chain runs and Where it lives. `#agents` or `#tracking` in the address opens that tab; arrow keys move between tabs.

## 0.51.1

### C-20261205-2 · 2026-12-05 · Presence stays visible while a session may be running, under askwright's own ref
- because: user request (review of 0.51.0 after it merged: it hid sessions the module exists to show, and wrote askwright's presence into grindwright's namespace)
- files: skills/askwright/scripts/agents.py (PRESENCE_REFS, remote_cache, remote_rows, publish), tests/test_ask.py (AgentsTests), tests/fixtures/fake_gh_refs.py
Presence moves to `refs/askwright/presence/<machine>`: askwright writes it, so it lives in askwright's namespace; `refs/grindwright/` is left to grindwright's claims. A machine deletes its presence ref only when it has no rows at all; a quiet session with no live process (waiting on a person, or a laptop asleep) is still published. Presence another machine stopped replacing shows as possibly stale again, as before 0.51.0, and is hidden only after a day, the window past which transcripts are not read. This machine's legacy refs (`grind-presence/` branches and 0.51.0's `refs/grindwright/presence/`) are deleted once per repository, remembered under ASKWRIGHT_HOME, instead of on every publish; all three places are still read.

## 0.51.0

### C-20261203-1 · 2026-12-03 · Presence refs are no longer branches and go away when nothing runs
- because: user request (a claim branch with no pull request was found lingering in a project repository; refs that never get a pull request must not sit around as branches)
- files: skills/askwright/scripts/agents.py (remote_refs, remote_rows, publish, matching_refs, drop_ref), tests/test_ask.py (AgentsTests), tests/fixtures/fake_gh_refs.py
`agents.py --publish` now writes this machine's presence to `refs/grindwright/presence/<machine>`, outside `refs/heads`, so the host shows no branch for it and a default fetch does not download it; a machine with no live session deletes that ref instead of writing one, and every publish deletes the machine's old `grind-presence/<machine>` branch. Readers take claims from `refs/grindwright/claims/` (grindwright's new namespace) and presence from `refs/grindwright/presence/`, still read the legacy `grind-claim/` and `grind-presence/` branches, and prefer the namespace when a key is in both. Presence not replaced for over an hour, or with no time, is no longer shown; readers never delete another machine's refs.

## 0.50.3

## 0.50.2

### C-20261205-1 · 2026-12-05 · Budget counts only read text (0.50.3)
- because: user request (yellow size rows came from scripts and content that never enter the model's context)
- files: scripts/budget.py
- The size budget counts only what an agent reads. The installed-folder KB row is now "readable markdown in skills/, KB" (.md and .txt under skills/, evals and fixtures excluded; green 75, yellow 125, 51 KB today). Raw installed size, tracked repository size and the largest file under skills/ are info rows: printed, never yellow, red only past an accident ceiling (installed 5 MB, repository 20 MB, any file under skills/ 1 MB). No skill content changed.

### C-20261128-1 · 2026-11-28 · A set posted again no longer keeps its pull request a draft
- because: user request (a pull request stayed a draft after every answer was applied: the set had been posted twice, and gh-applied cited only the newer post, so the first post's hold was never released)
- files: skills/askwright/scripts/gh.py (holds, release_holds), skills/askwright/references/github.md (step 1), tests/test_ask.py (GitHubDraftHoldTests)
A set's newest hold on a thread is the only one that counts; its earlier holds are marked superseded. Different sets still each need applying, and a set posted again after it was applied holds the pull request until it is applied again. A pull request already stuck this way is released by the next gh-applied.

## 0.50.1

### C-20261127-1 · 2026-11-27 · Read the per-event ai-docs/log/ folder
- because: everlast 0.8.0 replaced the single ai-docs/log.md with ai-docs/log/, one file per event, so open PRs no longer conflict on the log.
- files: skills/askwright/scripts/ask.py (project_docs, answer sweep), CLAUDE.md
The project page's log timeline and the answer sweep's "changed after the answer" evidence now read the event files in ai-docs/log/ as well as an old log.md.

## 0.50.0

### C-20261126-1 · 2026-11-26 · Pixel and paint editors: zoom where clicked, pan, pinch, phone-sized controls
- because: user request ("easier to use on mobile, panning tool and a zooming tool that zooms into areas clicked, more features")
- files: skills/askwright/scripts/page/app.js (editor view shared by pixels and paint), page/app.css (editor), references/schema.md (pixels, paint), scripts/budget.py (install ceiling 540 KB), tests/test_page.py (PaintPageTests)
- One view layer for both editors: Zoom tool (click zooms in at that spot, Shift or right-click out), Hand tool, Space+drag and middle-drag pan, Ctrl+wheel and trackpad pinch at the pointer, Fit, touch pinch and two-finger pan (the second finger takes back the first finger's stroke), and a brush outline under the pointer. Paint gains straight line, rectangle outline and Mirror; the pixels marker gains Redo. Keyboard: H, Z, F, + and -, Ctrl+Z, Ctrl+Y, plus tool letters. On touch screens controls are 44 px and the tool row stays at the top while the image scrolls. Install grew to about 530 KB, so the red line moved from 520 to 540 KB; the owner decides whether to keep it or trim.

## 0.49.2

### C-20261124-2 · 2026-11-24 · Back under the install size budget
- because: 0.49.1 CI failed scripts/budget.py (521 KB, red above 520 KB); it was merged before the checks finished
- files: README.md (dashboard, ask.py, Works with, Security, remote, Privacy, Testing sections), skills/askwright/scripts/ask.py (disk_version), page/dashboard.js (stale line)
- README sections that repeat the wiki or SECURITY.md got shorter, and the 0.49.1 code is tighter. Install is 519 KB, only just under the limit.

## 0.49.1

### C-20261124-1 · 2026-11-24 · Dashboard controls wait for the first load; an older dashboard server is replaced or flagged
- because: user report ("all session pages doesn't work any more"; inputs were usable before the list loaded)
- files: skills/askwright/scripts/ask.py (cmd_dashboard, disk_version, /api/sessions), page/dashboard.html, dashboard.js, dashboard.css; tests/test_page.py
- A dashboard started on 0.48.1 kept running after 0.49.0 merged under it, 404ed the new pager.js, and the sessions list stopped drawing. `ask.py dashboard` now replaces a running server older than itself; /api/sessions reports when the script on disk is newer and the page shows a restart line. Filters, list buttons and Refresh start disabled and turn on after the first successful load. New page tests: controls disabled until loaded, every script and stylesheet answers 200, the stale line shows.

## 0.49.0

### C-20261123-1 · 2026-11-23 · Paging, loading, error-with-Retry and empty states on the dashboard, project and question pages
- because: user request ("loading indicators and paging and all the ui best practices for presenting data")
- files: skills/askwright/scripts/page/pager.js (new: askPager, askError), dashboard.html/js/css (Sessions, Projects and Unprocessed tables paged, sticky headers, tabular numbers, spinner with aria-busy, first-load error with Retry), project.html/js (question sets paged, error with Retry, aria-busy), index.html and app.js (aria-busy while loading, Retry on a failed first load), ask.py (PAGE_FILES serves /pager.js), tests/test_page.py (paging, retry and empty-state tests)
Lists page at 25 rows with 25/50/100 per page, Previous and Next, "Showing X-Y of N", and the page kept in the URL query so a reload keeps it. The pager hides itself when a list fits on one page. The question page has no paging (one question per screen already).

## 0.48.1

### C-20261120-1 · 2026-11-20 · No console window flashes from the dashboard's presence publisher
- because: user request (empty terminal windows titled with the GitHub CLI path kept flickering)
- files: skills/askwright/scripts/agents.py (NO_WINDOW on the git worktree list and gh api calls), skills/askwright/scripts/ask.py (OWN_CONSOLE on the ffprobe, tailscale and two powershell calls), tests/test_ask.py (NoConsoleFlashTest), README.md (Works with: three example plugins, the wiki page keeps the full list)
The dashboard runs under pythonw and publishes grind presence every few seconds through `gh api` and `git worktree list`; without CREATE_NO_WINDOW each call opened a Windows Terminal window for a moment. A test now walks every script and fails on a subprocess call that does not hide its console. The install was 6 bytes under its 520 KB cap, so the README's plugin list and a repeated docstring line were trimmed to make room.

## 0.48.0

### C-20261119-2 · 2026-11-19 · Krug rules in the question rubric, and a long-question lint warning
- because: book learnings round 6 (Krug, Don't Make Me Think, ch. 2, 4, 5)
- files: skills/askwright/references/writing-questions.md (11-point check 6 and 9, Questions), skills/askwright/scripts/ask.py (lint_set long-question), tests/test_ask.py (test_long_question_warns)
Check 6: option labels name what happens if picked, and the first plausible option is never a trap. Check 9: no welcome paragraph or instructions block before the first question, fix confusion by cutting words; lint warns `long-question` when a question is over 40 words (40 is our threshold, not Krug's). Questions: a `show_if` chain starts with a short first choice.

## 0.47.0

### C-20261119-1 · 2026-11-19 · Follow-up questions chain, and hidden follow-ups drop out of the set
- because: user request (questions that only appear after a given answer, e.g. Stop or Remove, then "what to remove"; questions never asked count as done, and the set grows and shrinks as answers change), R-20261119-1
- files: skills/askwright/scripts/ask.py (visibility, lint_set show_if, read_answers), skills/askwright/scripts/page/app.js (vis, renderOverview), skills/askwright/references/schema.md (show_if), tests/test_ask.py (show_if loop, chain cascade)
`show_if` already hid a question until its trigger answer. Now a follow-up whose own trigger is hidden or waiting takes that state, so changing an early answer hides the whole branch; `read` no longer reports stored answers to hidden questions (`--all` lists them as `not_applicable` or `waiting`); the overview lists only the next level of waiting follow-ups; and a show_if loop is a lint error. Stored answers stay on disk so switching back restores them.

## 0.46.0

### C-20261118-4 · 2026-11-18 · A held pull request stays a draft until the answers are applied, not just answered
- because: user request (answering a held set made the pull request ready for review before any of the answers were acted on, so it could be merged with them unapplied)
- files: skills/askwright/scripts/gh.py (holds, post, reply, applied), skills/askwright/scripts/ask.py (gh-applied), skills/askwright/references/github.md, tests/test_ask.py (GitHubDraftHoldTests)
New `gh-applied <set> [--commit SHA] [--note TEXT]`, run after the answers are acted on and pushed: it posts the answers first when `gh-reply` never ran, then a comment with a hidden `askwright:applied v1` block, and marks the pull request ready once every hold on it has one (still only when askwright made it a draft). It refuses while a question is unanswered or held. `gh-reply` and the page's "Post answers to GitHub" button no longer release the hold; on a held pull request the answers comment says it stays a draft until they are applied.

## 0.45.0

### C-20261118-3 · 2026-11-18 · Questions on an open pull request keep it a draft until they are answered
- because: user request (a pull request with open questions read as ready for review while its author was still waiting on the answers)
- files: skills/askwright/scripts/gh.py (draft holds, post, reply), skills/askwright/scripts/ask.py (gh-post `--no-draft`), skills/askwright/references/github.md, tests/test_ask.py (FakeGhCase, GitHubDraftHoldTests), tests/fixtures/fake_gh.py (pulls, graphql), scripts/budget.py
`gh-post` on an open pull request converts it to a draft and marks its comment with a hidden `askwright:draft-hold` block; `gh-reply` marks it ready for review once every held set on it has an answers comment, and only when askwright made it a draft. `--no-draft` opts out; issues and closed or merged pull requests are untouched, and a refused draft change is reported without failing the post or reply. tests/test_ask.py: the `unittest.main()` guard sat above `GitHubTests`, so running the file never ran them; it is now at the end. scripts/budget.py: the install band's yellow limit goes from 512 KB to 520 KB for the hold (515 KB installed; main had under 1 KB left).

### C-20261118-2 · 2026-11-18 · Paint toolbar uses icons with tooltips
- because: user request (word buttons crowded the editor)
- files: skills/askwright/scripts/page/app.js (ICONS, icon, paintArea), app.css (icon, icon-btn, icon-tool), tests/test_page.py (PaintPageTests)
Every paint tool and button is an inline SVG icon with a tooltip and the same text as its accessible name; Save keeps a short word. Behaviour and answers are unchanged.

## 0.44.0

### C-20261118-1 · 2026-11-18 · New question kind `paint`: edit an image's pixels and save it
- because: user request (a reviewer wants to make a sprite's white ring transparent and touch up its grass herself, with an eyedropper and other tools)
- files: skills/askwright/scripts/ask.py (KINDS, lint, answer_state, read_answers, clean_answer `edited`), skills/askwright/scripts/page/app.js (paintArea), app.css, SKILL.md (Kinds), references/schema.md (Paint), references/writing-questions.md (Editing pixels), tests/test_ask.py (PaintTests), tests/test_page.py (PaintPageTests), tests/fixtures/paint, scripts/budget.py
A `paint` question opens its one image in a pixel editor (pencil, eraser to transparent, eyedropper, fill, replace a colour everywhere, opacity, undo and redo, zoom, hold to compare). Save edited image uploads the PNG through the existing attachment route (same cap and magic-byte check) and the answer records it as `edited`; `ask.py read` returns its path. scripts/budget.py: the install band's yellow limit goes from 496 KB to 512 KB for the editor (507 KB installed).

## 0.43.0

### C-20261117-3 · 2026-11-17 · Pixel editor: view switch, rectangle and magic wand
- because: user request (compare should stay on without holding, show the image without snow, select areas faster)
- files: skills/askwright/scripts/page/app.js (pixels), tests/test_page.py (PixelLayersPageTests)
A View menu on layered pixel questions keeps the canvas on "With my fixes", "Original (no fixes)" or "Without snow" (the base layer); Hold to compare stays. A Tool menu adds Rectangle (drag a box, the brush fills it, right-drag erases) and Magic wand (click fills the touching pixels of the same colour within a tolerance slider, kept inside the clicked region; right-click erases).

## 0.42.0

### C-20261117-2 · 2026-11-17 · Extra answers move into one menu; the note pane collapses
- because: user request (four extra rows crowded every question)
- files: skills/askwright/scripts/page/app.js (extraMenu, openNote, noteArea, keys), app.css, references/schema.md, README.md, tests/test_page.py
- "Not sure", "Something else", "Question irrelevant or obsolete" and "Won't answer" are one "Other answers" dropdown under the options. The note box is a collapsed "Add a note or image" pane that opens when it holds a note, images or times, on "Something else", on `/`, or when an image is pasted. `u` still toggles "Not sure". Stored answers are unchanged.

## 0.41.0

### C-20261117-1 · 2026-11-17 · "Question irrelevant or obsolete" and "Won't answer" on every question
- because: user request ("Not sure" leaves a question unanswered, and when no option fits, "Something else" forced typing a note)
- files: skills/askwright/scripts/ask.py (SKIPS, answer_state, label_of, clean_answer, picks export), scripts/page/app.js (option rows, rank, text and pixels checkboxes), references/schema.md, references/writing-questions.md, SKILL.md, README.md, tests
- Two new built-in choices, `obsolete` and `decline`, close a question as answered with no pick and no note needed; "Not sure" still keeps it open. They are reserved option ids, stand alone on multi questions, and `picks export` skips items answered with them.

## 0.40.0

### C-20261116-11 · 2026-11-16 · Pixels questions get a layered mode that shows the fix
- because: user request (roof snow overlays: see the result of a mark, not a tint)
- files: skills/askwright/scripts/ask.py (pixels_canvas, lint_pixels, page payload `layers`), skills/askwright/scripts/page/app.js (pixelsArea), references/schema.md (Pixels), references/writing-questions.md, tests/test_ask.py (PixelLayersTests), tests/test_page.py (PixelLayersPageTests), tests/fixtures/layers and media/bare.png, snow.png
`layers: {base, top}` composites top over base; brushes take `effect` `reveal` (shows the base), `fill` (the brush's `fill` colour) or `tint`. The page draws the result per pixel with a corner dot per mark, a Show marks switch and Hold to compare. Answers and `ask.py pixels` are unchanged. scripts/budget.py: install yellow limit 488 KB to 496 KB.

## 0.39.0

### C-20261116-10 · 2026-11-16 · Who is running lists open chainwright claims
- because: user request (a second user's who-is-running check; running-agents item "chain open claims")
- files: skills/askwright/scripts/agents.py (chain_claims, collect step 3b), page/project.js (agentRow), tests/test_ask.py (AgentsTests.test_chain_claims)
An open claim in a chainwright ledger listed in ~/.chainwright/runs.json, whose ledger, prompt, handoff or cwd sits in the project, joins the session whose transcript names the chain's prompt file; otherwise it is its own row, "claimed, no session seen" when under 2 h old and "possibly stale" with its age after that. The project page shows a Chain fact on the row.

## 0.38.0

### C-20261116-9 · 2026-11-16 · New question kind `pixels`: point at exact pixels of an image
- because: user request (reviewing roof-snow overlays on pixel-art building sprites by pointing, not describing)
- files: skills/askwright/scripts/ask.py (KINDS, image_size, lint_pixels, clean_answer, answer_state, read_answers `--json`, `pixels` command), skills/askwright/scripts/page/app.js and app.css (pixelsArea), references/schema.md (Pixels), references/writing-questions.md (Pointing at pixels), SKILL.md (Kinds), tests/test_ask.py (PixelsTests), tests/test_page.py (PixelsPageTests), tests/fixtures/pixels
A `pixels` question shows its one image as a zoomable canvas with named brushes; the answer stores marked pixels per brush and per named region. `ask.py read` summarises counts and bounding boxes, `--json` lists every pixel, and `ask.py pixels` writes one PNG mask per brush with the standard library.
scripts/budget.py: the install band's yellow limit goes from 464 KB to 488 KB for the new page code (482 KB installed).

## 0.37.1

### C-20261116-8 · 2026-11-16 · Project page renders before the grind board and chain runs load
- because: running-agents session 6 defect: the project page sat on "Loading…" for seconds once `/api/project` ran grindwright's collector
- files: skills/askwright/scripts/ask.py (project_page, project_extras_page, `/api/project-extras`), skills/askwright/scripts/page/project.js (loadExtras), tests/test_ask.py
`/api/project` no longer carries the grind board and chain runs; the page fetches them from `/api/project-extras` after it renders and refreshes them every minute. Local only, like `/api/agents`.

## 0.37.0

### C-20261116-7 · 2026-11-16 · Project page shows the grind board and chain runs
- because: user request (richer project pages across askwright, grindwright and chainwright)
- files: scripts/ask.py (chain_runs, grind_board, project_extras), scripts/page/project.html and project.js (Grind board, Chain runs), tests/test_ask.py (ChainRunsTests)
- The project page now lists what waits on a person, claimed items, open asks and today's counts from grindwright's status collector, and the chainwright runs whose files sit in the project's folders with sessions, time, tokens and dollars. Each part is optional and a failed read shows in words.

## 0.36.0

### C-20261116-6 · 2026-11-16 · Who is running shows how long each session has run, and totals per day
- because: user request (a second user wants time-worked and how-long-running totals)
- files: skills/askwright/scripts/agents.py (time_totals, collect), skills/askwright/scripts/page/project.js (agentRow, loadAgents), tests/test_ask.py (AgentsTests)
Each row gets `running_minutes` (start to last activity, or to now while live) and the result a `totals` block (sum and per start day); the project page shows Running for on each row and the agent-time totals in the header line.

## 0.35.1

### C-20261116-5 · 2026-11-16 · The hub's presence pass reads the project list it is given
- because: user request (running agents on project pages); found checking 0.35.0 against the installed copy
- files: skills/askwright/scripts/ask.py (presence_loop, presence_once), tests/test_ask.py (AgentsTests)
The opt-in presence loop treated list_projects() as a map of slugs and failed on every pass; it now walks its `projects` list, one pass is presence_once(), and a test covers it.

## 0.35.0

### C-20261116-4 · 2026-11-16 · Who is running spans machines through the shared claim repository
- because: user request (a second user works on another PC; the owner approved sharing titles, ids, branches, machine names and times, never message text)
- files: skills/askwright/scripts/agents.py (remote_repos, remote_refs, remote_rows, publish, --publish, --local), skills/askwright/scripts/ask.py (presence_loop, project_agents), tests/test_ask.py (AgentsTests), tests/fixtures/fake_gh_refs.py
When a project's grind profile has `work.remote`, the who-is-running list also reads that repository's `grind-claim/*` refs (grindwright's shared claims) and `grind-presence/*` refs, so sessions on the other computer show with the machine name and how old the evidence is; a claim whose lease ran out reads as possibly stale. `agents.py --dir D --publish` writes this machine's rows to `grind-presence/<machine>` (one ref per machine, replaced in place), and the hub does it every three minutes when started with `ASKWRIGHT_PRESENCE=1`. Reads are cached for a minute; a failed read is named on the page.

## 0.34.1

### C-20261116-3 · 2026-11-16 · Who-is-running fixes seen in the browser
- because: user request (running agents on project pages; defects noted in the session 3 browser check)
- files: skills/askwright/scripts/agents.py (iso, parent-folder rows, worktree), skills/askwright/scripts/ask.py (grind_page), tests/test_ask.py (AgentsTests)
Times are written in local time with their offset instead of UTC, a session started in a parent folder shows the project folder it works in (and says where it started), and the mounted grindwright page no longer shows two back links when grindwright already links to the project page.

## 0.34.0

### C-20261116-2 · 2026-11-16 · Mounted grindwright page uses its inline hook; real handoff and takeover keys
- because: user request (running agents on project pages, grindwright 0.17.0 side)
- files: skills/askwright/scripts/ask.py (`grind_page`), agents.py (`PASS_ITEM_KEYS`), tests/test_ask.py
With grindwright 0.17.0 or later, `/grind/<slug>/` builds the page with `grw_status.page(inline)` and grindwright's own who-is-running card instead of patching its HTML; older grindwright keeps the patched route. Claims now carry grindwright's real `handed_off`, `taken_over` and `paused_by` fields.

## 0.33.0

### C-20261116-1 · 2026-11-16 · Who is running on project pages; grindwright link both ways
- because: user request (see every agent running in a project before starting work; askwright to grindwright was hard to reach)
- files: skills/askwright/scripts/agents.py (new), ask.py (`/api/agents`, `/grind/<slug>/`, project `links`), page/project.html, project.js, dashboard.css, README.md (One inbox), tests/test_ask.py (AgentsTests)
agents.py combines Claude Code's live session registry, transcripts and subagent metadata, git worktrees and grindwright claims into rows with evidence and freshness. The project page shows them and refreshes every 15 s; a grindwright chip opens grindwright's status page mounted in the hub with the data inlined and a link back. Local only: neither route is in REMOTE_GET. The install-size budget's yellow cap moves from 412 KB to 448 KB for agents.py (about 19 KB) and the page code; main already sat at 411 KB.

## 0.32.1

### C-20261115-9 · 2026-11-15 · Consolidated LEARNINGS (32 active over cap 25)
- because: consolidate_every exceeded
- merged: L-014 into L-012, L-022 into L-017, L-031 and L-032 into L-028
- archived: L-004, L-009, L-011, L-021, bullet hand-edited-set-fails-on-open; bullet per-item-series-duplicate-lint folded into L-010 (reasons in LEARNINGS-ARCHIVE.md)

### C-20261115-2 · 2026-11-15 · ask.py VERSION matches the manifest, with a test
- because: bug (0.32.0 reported 0.31.1, so the shared server would not upgrade itself)
- files: skills/askwright/scripts/ask.py (VERSION), tests/test_ask.py (VersionTests)
`VERSION` was bumped by hand and missed; a test now fails when it differs from plugin.json.

## 0.32.0

### C-20261115-1 · 2026-11-15 · dismiss a set for good; the week warning says how it clears
- because: user request (the session-start warning named the same three sets every session after many clean-ups), L-032 `read-is-not-consume`
- files: skills/askwright/scripts/ask.py (use_state, stale_warning, cmd_dismiss, /api/dismiss), page/dashboard.js (Unprocessed tab), references/sweep.md, tests/test_ask.py
Cause: sessions ran sweep and read the sets, but reading never clears one, and nothing but `consume` (a claim the answers were used) could; two sets also carried a backfilled consume stamped before their answers. New `ask.py dismiss` and a Dismiss button record a `dismissed` use that keeps a set out of Unprocessed and the warning for good. The warning now names consume and dismiss.

## 0.31.1

### C-20261114-2 · 2026-11-14 · inbox opens a set even when it fails lint
- because: user request ("Cannot open ...: lint failed: background is missing" left a dead Open button in the inbox)
- files: skills/askwright/scripts/ask.py (open_session), tests/test_ask.py
The shared server now opens any set that loads; lint errors come back as a `lint` list instead of refusing. Lint stays the author's gate in `add` and `serve`.

## 0.31.0

### C-20261114-1 · 2026-11-14 · answer sweep, week warning, close records use, Unprocessed tab
- because: user request (answers never processed, or used and never marked; 41 of 191 sets), L-028 `close-without-consume`
- files: skills/askwright/scripts/ask.py (sweep, use_state, cmd_close, continue_prompt, cmd_pending, cmd_new), page/dashboard.*, references/sweep.md, SKILL.md (Step 6, description), README.md (trimmed to the wiki), scripts/budget.py (412 KB), evals (trigger-sweep-answers), ai-docs/decisions/2026-11-14-answer-sweep.md
`ask.py sweep` sorts every set holding unused answers into used, check, todo, fresh and gone; `--apply` marks the used pile with its evidence and moves dead registry entries aside; `--prompts` writes one prompt per project. Answers waiting over 7 days warn in sweep, the session-start hook and the inbox. `close` records a consume when nothing answered is left open, the continue prompt says consume, the Unconsumed tab became Unprocessed (never-read sets included, waiting days), and `new` warns on a temp folder. Pair: chainwright's continue-prompt template gains the consume step in the same change.

## 0.30.0

### C-20261113-3 · 2026-11-13 · confidence "medium" warns; dashboard names lint failures; question templates
- because: user request (a set appended by hand with `"confidence": "medium"` and no `background` would not open: "lint failed; run ask.py lint on the set")
- files: scripts/ask.py (lint_set, open_session, template_dirs, find_templates, cmd_templates, cmd_new), tests/fixtures/ask-templates/project-setup.json, SKILL.md (Steps 1 and 6), references/schema.md (Templates), tests/test_ask.py
"medium" (and med, moderate, mid) is now a warning read as low, which is how the page already showed it. The dashboard error lists the first three failures and the set path. Plugins can ship `ask-templates/*.json` for their major setup questions; `ask.py templates` lists them (from `~/.askwright/templates/`, installed plugins and `ASKWRIGHT_TEMPLATE_PATH`) and `ask.py new --template KEY --var name=value` seeds a set. A `project-setup` example lives in tests/fixtures (and in the owner's ~/.askwright/templates); askwright ships none, to stay inside the 400 KB install budget, now at 399 KB.

## 0.29.1

### C-20261113-2 · 2026-11-13 · warm steerwright when the shared server starts
- because: user request follow-up (the first `/steer/` load after a restart took minutes while steerwright scanned every project cold; later loads took 0.03 s)
- files: scripts/ask.py (make_dashboard_server)
The shared server loads steerwright in the background as it starts, which starts steerwright's own cache warmer, so the first click finds the scan done or under way.

## 0.29.0

### C-20261113-1 · 2026-11-13 · steerwright's pages on the shared server at /steer/
- because: user request ("yes, but it should be flexible: if askwright isn't present then it should still run; if some other app has taken the port then it should choose another")
- files: scripts/ask.py (steerwright_script, steer_module, Handler.steer, /go/steerwright, steerwright_link), README.md (dashboard), tests (SteerMountTests, SteerwrightLink)
The shared server loads steerwright's sw.py (STEERWRIGHT_SCRIPT, the installed plugin, or a clone beside this one) and serves its pages at `/steer/`, reloading when sw.py changes. The pages go out with a CSP sandbox and no `allow-same-origin`, so the chainwright, grindwright and repo-traffic pages they include cannot read this server's token; proxied (remote) requests get 403. Without steerwright, `/steer/` is a 404 and no chip shows.

## 0.28.0

### C-20261112-2 · 2026-11-12 · one server and one port for the inbox and every set
- because: user request ("askwright and links to other products are often down and I have to restart it and then its on another port ... could they all go off one server with a semi constant port?"), L-027
- files: scripts/ask.py (DEFAULT_PORT, set_key, hub_set, ensure_hub, serve_on_hub, Handler.route, cmd_serve `--own`, cmd_dashboard port order, open_session, steerwright_url and /go/steerwright, shortcut `--startup`, self_check pings the inbox), page/app.js (BASE prefix), SKILL.md (Step 3), README.md (dashboard), scripts/budget.py (install ceiling 384 to 400 KB), tests (test_serve_shares_one_server_and_port, DashboardTests, SteerwrightLink, DashboardPageTests)
`serve` no longer starts a server per set on a random port. The dashboard server answers on 127.0.0.1:47631 and serves each registered set under `/s/<key>/` with the same token, Host and Origin checks; a set started with `--own`, `--port` or `--remote` keeps its own server. Two starts at once no longer race onto a random port: the loser waits for the winner's record. The steerwright chip starts steerwright when it is down. `shortcut --startup` starts the server at sign-in on Windows.

## 0.27.0

### C-20261112-1 · 2026-11-12 · "Open questions" works from a server that outlived its console
- because: user request ("Cannot open ...: session server returned no JSON:" with nothing after the colon), L-026
- files: scripts/ask.py (open_session, OWN_CONSOLE), scripts/gh.py (gh), tests/test_ask.py (DashboardTests: test_open_from_a_server_that_outlived_its_console, test_open_names_the_exit_code_when_the_child_prints_nothing)
On Windows a set server started without `--detach` stays attached to its terminal's console. Once that terminal or agent session closed, every console program the server started died during start-up (exit code 0xC0000142) with no output, so the sessions list on that server's page could not open any set. Programs the server starts now get a hidden console of their own, and the error names the exit code when the child prints nothing.

### C-20261111-4 · 2026-11-11 · fit the background change in the size budget and on a phone screen
- because: CI on PR #70 (install size 385 KB over the 384 KB cap; the answer box sat 4 px too low at 390 px wide)
- files: README.md (Works with, Security, ask.py lint row, dashboard, Testing), page/app.js (onePager summary)
README sections that repeat SECURITY.md and the wiki now point there; the Background summary reads "Background" so it stays on one line.

### C-20261111-3 · 2026-11-11 · required `background` on every open question, shown in a collapsed section
- because: user request (the Atlas picks page asked "Which image should atlas_automated_triage use?" with no word on what the card is)
- files: scripts/ask.py (lint `background`; picks build `--background`, `--background-all`), page/app.js (onePager), references/schema.md, references/writing-questions.md (Questions), tests (fixture, BackgroundTests in lint and picks)
Open decide-mode questions must carry `background`: what the item is, where it is used, what led here. The page shows it in the openable Background section above any `one_pager` blocks; `picks build` refuses items without it.

## 0.26.0

### C-20261111-2 · 2026-11-11 · GitHub issues and pull requests carry askwright questions and answers
- because: user request ("paste a askwright payload to an issue or pull request ... then have askwright paste the answers back to the issue or comment that had the question payload")
- files: scripts/gh.py (new), scripts/ask.py (gh-post, gh-pull, gh-reply, gh-answers; /api/gh-reply; page_set github), page/app.js (finish screen "Answer on GitHub"), SKILL.md (Step 3), README.md (ask.py table), tests (GitHubTests, GitHubPageTests, fixtures/fake_gh.py)
Questions go out as one comment with a hidden base64 payload; answers come back as a reply comment with a hidden answers block. All calls use `gh api`; tests use a fake gh through ASKWRIGHT_GH.
### C-20261111-1 · 2026-11-11 · hover zoom also enlarges small picture files
- because: user request ("I'm not seeing a zoom-in ... larger view" on 96 px Atlas card candidates)
- files: page/app.js (hover zoom), tests/test_page.py (test_hover_scales_up_a_picture_whose_file_is_small)
The zoom showed only for files larger than the thumbnail, so 96 px card art never got one. Small files now scale up to at least 480 px, pixel-sharp.

### C-20261110-2 · 2026-11-10 · 0.25.1: hover a small picture to see it large
- because: user request ("when we hover on a image ... shows a large version of it next to the image, hovering over other content")
- files: page/app.js (hover zoom), page/app.css (#hover-zoom), plugin.json, tests/test_page.py
- Pointing at any picture drawn smaller than its file floats a large copy (up to 900 px, fitted to the window) beside it, on whichever side has more room, over the rest of the page. It ignores the pointer, so clicking still picks, and it hides on mouse-out, on scroll and on touch screens.

### C-20261110-1 · 2026-11-10 · 0.25.0: Unconsumed tab, ask.py consume
- because: user request ("another Unconsumed tab ... for answer sets that have been read, but not consumed by anything")
- files: ask.py (log_use, use_state, cmd_consume, read --by, list_sessions fields), page/dashboard.html, page/dashboard.js, page/dashboard.css, SKILL.md Step 6 (one line; Step 4 and 5 lines shortened to stay inside the 10 KB body band), README.md, scripts/budget.py (install ceiling 360 to 384 KB), plugin.json, tests
- `ask.py read` appends a read record to the set's `uses.jsonl`; the new `ask.py consume` appends a consumed record with who and what for. A set is unconsumed when it was read (a read record or an older wake claim) and its latest answer is newer than its latest consume, so re-reading used answers changes nothing and new answers reopen it. The dashboard's third tab lists those sets with a button that copies the consume command.

### C-20261109-4 · 2026-11-09 · 0.24.2: picks show every candidate side by side

Mark, on the first `picks build` page: it showed one candidate per "case" behind Previous/Next. New `media_layout: "grid"` puts every image on screen at once, each with its own pick button (images only, like gallery); `picks build` now uses it.

### C-20261109-3 · 2026-11-09 · 0.24.1: steerwright link in the page headers
- because: user request (link back to steerwright when it is installed)
- files: ask.py (steerwright_link, page serving; section rule comments shortened to stay under the 360 KB install ceiling), page/index.html, page/dashboard.html, page/project.html, plugin.json, tests
- When `~/.steerwright/server.json` (or `$STEERWRIGHT_HOME/server.json`) has a `url`, the served pages show a small "steerwright" link to it; otherwise nothing.

### C-20261109-2 · 2026-11-09 · 0.24.0: picks build and picks export, one image per item from a batch
- because: user request (make the game repo's card-art pick bridge a generic askwright feature)
- files: ask.py (cmd_picks_build, cmd_picks_export, picks parser), SKILL.md Step 1 (one pointer; three sentences shortened to stay under the 10 KB body band), references/schema.md Picks, README.md ask.py table, plugin.json, tests (PicksTests)
- `picks build` groups a folder's candidate images by item with a filename regex and writes lint-clean sets of at most 12 items, each a choice of its candidates plus `reroll` (the page adds "Not sure" itself), with the given guesses or an earlier pick as a low guess. `picks export` merges answered items into a picks.json (`batch`, `updated`, `families: {item: {pick, reroll, note}}`) and leaves unanswered, not-sure, note-only, held, stale and closed items alone; remote answers are listed with the untrusted-data notice.

### C-20261109-1 · 2026-11-09 · 0.23.0: desktop shortcut that starts and opens the dashboard
- because: user request ("add a way to initialize askwright with an icon or something if its not running")
- files: ask.py (shortcut, icon_png, icon_ico, emit under pythonw), README.md, plugin.json, ask.py VERSION, tests
- `ask.py shortcut` writes Askwright.lnk (Windows, pythonw, generated .ico), Askwright.command (macOS) or askwright.desktop (Linux) that runs `dashboard --detach --open`. The icon is the dashboard favicon drawn with the standard library.

### C-20261107-2 · 2026-11-07 · 0.22.0: opt-in remote answers over Tailscale, with answer safety
- because: user request (answer from a phone and from a second person's computer); owner's answers to remote-answers-1; ai-docs/research/2026-11-07-remote-answers.md
- files: ask.py (gate, screen_text, remote, release, serve --remote/--for, read, status), page/app.js, references/remote.md, SKILL.md Step 3, README.md, SECURITY.md, AGENTS.md, plugin.json, scripts/budget.py, tests
- Off by default. Proxied requests must be a listed person; routes that act on the PC are refused; remote answers carry `answered_by`, are marked untrusted, and suspicious ones are held until the owner runs `release`. Not yet run against a real Tailscale install. Checked against Tailscale source: Host and forwarding headers match the tests; serve waiting on the HTTPS link now reports that link; setup names the HTTPS step and its public ledger.

### C-20261107-1 · 2026-11-07 · 0.21.0: session wake-up (claim, pending, start hook)
- because: user request (a session should continue once a set is answered, with no one typing "done"); ai-docs/research/2026-11-07-remote-answers.md
- files: ask.py (claim_wake, pending_sets, cmd_claim, cmd_pending, status --claim, read, new), hooks/hooks.json, SKILL.md Step 4, references/schema.md, plugin.json, tests
- `status --wait-done --claim` gives one continuation per "All done"; `pending` finds answered sets after a session closed or the machine restarted; a SessionStart hook reports them for the folder and stays silent otherwise. `read` counts as picking up. Nothing is exposed to the network and no session is started.

### C-20261106-1 · 2026-11-06 · 0.20.0: source references, Open folder and background tabs
- because: user request ("I wouldn't know where to test this, it would be good if a directory was listed"; git and other external links; a separate tab for background on complicated pages)
- files: ask.py (refs and tabs lint, no-refs warning, /api/open-ref, inline refusal), page/app.js, page/app.css, SKILL.md, references/schema.md, references/writing-questions.md, plugin.json, tests
- New `refs` and `tabs` on sets and questions. Refs list folders, files and links under "Source and links"; Open folder opens only paths the set lists and never runs a file. Tabs keep long background beside the question without losing drafts.

### C-20261104-3 · 2026-11-04 · 0.19.0: a new project needs a description
- because: user request ("when a project is created a description is required")
- files: ask.py (cmd_project, cmd_new, --project-description), page/project.js (singular "1 question waits"), SKILL.md Step 1, references/schema.md, plugin.json, ask.py VERSION, tests
- `ask.py project NAME` and `ask.py new --project NAME` refuse to create a project without a description, and a description cannot be blanked. Registering a hand-written set can still create a record without one.

### C-20261104-2 · 2026-11-04 · 0.18.1: agents use checkboxes instead of bundled options
- because: user request ("This question seems like it could have just listed options for me to check"); `multi` already existed but a set offered "A and B" and "those two plus C and D" as one-pick options
- files: ask.py (lint_set, bundled-options warning), page/app.js (legend), SKILL.md kinds, references/writing-questions.md, plugin.json, ask.py VERSION, tests
- A `choice` question whose options bundle other choices now gets a lint warning pointing to `multi`, and the legend reads "check all that apply".

### C-20261104-1 · 2026-11-04 · 0.18.0: project required; the dashboard preview says how many questions it lists
- because: user request ("make project required even if its a placeholder project"; "instead of 5 it should say the number")
- files: ask.py (project_of, lint_set, cmd_new), page/dashboard.js (preview label), SKILL.md Step 1, references/schema.md, plugin.json, ask.py VERSION, tests
- `new` and lint now refuse a set with no project; an older set reads as the placeholder project "Unsorted". The preview reads "Next open question", "Next 3 open questions" or "No open questions" instead of a fixed "Next 5 questions".

### C-20261103-1 · 2026-11-03 · 0.17.1: media checks always go to the page, parked checks become sets
- because: user request ("incorporate any questions comfyui or sessions have to utilize askwright for comparison, listening, video, or image checks, since the chat window can't really ask questions of those nature well")
- files: SKILL.md (Step 0, the see-or-hear rule), references/writing-questions.md (Parked checks), plugin.json, ask.py VERSION
- A single question that needs eyes or ears now goes on the page, and a check left open at the end of a session is built as a set whose folder the handoff names.

### C-20261101-1 · 2026-11-01 · 0.17.0: project pages for managing a project; dashboard project filter; install split
- because: user request ("a history of the project, what its goals are, does it need direction, last prompt run, first prompt run, dates"; "do all 3": project filter, SKILL.md trim, install-size split), T-20261101-1, decisions/2026-11-01-project-management-pages.md
- files: ask.py (`ensure_project` goals, status, direction, history; `project_docs`; `project_page` timeline; `project` options --goal --remove-goal --status --needs-direction --note --prompt-run), page/project.html and project.js (status pill, Needs you box, facts with first and last prompt run, Next session with Copy start command, goals, Current state from HANDOFF.md, history timeline with work-log toggle), page/dashboard.html, dashboard.js and dashboard.css (project filter, Status column, project page styles), SKILL.md (Long reviews compacted, Step 3 trimmed, Projects paragraph), references/schema.md (Projects), references/bridging.md and study-mode.md (moved to the wiki), README.md (dashboard section moved to the wiki, project command row), scripts/budget.py (install yellow ceiling 320 KB), tests, plugin.json, ask.py VERSION

### C-20261031-10 · 2026-10-31 · 0.16.0: one volume control for every clip on the page
- because: user request (master volume), PR #39
- files: page/index.html (header slider and mute button, shown only while the page has media), page/app.js (level kept in localStorage; keys m mutes, - and = step it; a native player's own volume change moves the master), page/app.css, plugin.json, ask.py VERSION

### C-20261031-9 · 2026-10-31 · 0.15.1: tab icons
- because: user request ("add a favicon to the pages so it can be identified in tabs"), T-20261031-8
- files: page/favicon.svg (blue question mark, question sets), page/favicon-sessions.svg (green list, dashboard), page/favicon-project.svg (purple folder, project pages), the three HTML pages (`<link rel="icon">`), ask.py PAGE_FILES and `/favicon.ico` (now the question icon, was 204), tests/test_ask.py, plugin.json, ask.py VERSION

### C-20261031-8 · 2026-10-31 · 0.15.0: projects move to their own dashboard tab
- because: user request ("The projects list could get lengthy, can you put them in a separate tab from the session find and list? I only look at the full list of project occasionally"), T-20261031-7
- files: page/dashboard.html (Sessions and Projects tabs, ARIA tablist; the Projects strip removed), page/dashboard.js (renderProjects builds a table: project, sets, open, last worked on, most open first; tab remembered in localStorage, `#projects` opens it, arrow keys switch), page/dashboard.css (tab styles light and dark; phone rows as name over "1 set · 7 open · when"), tests/test_visual.py (Projects tab at desktop and phone, light and dark), README (dashboard section), plugin.json, ask.py VERSION

### C-20261031-7 · 2026-10-31 · owner's real projects registered; wiki-verify scripts isolate ASKWRIGHT_HOME
- because: continue prompt (real projects with `ask.py project`), L-023
- files: ai-docs/notes/*-wiki-verify.py (ASKWRIGHT_HOME set to a temp folder), registry data outside the repo (9 projects, 19 sets tagged)

### C-20261031-6 · 2026-10-31 · 0.14.0: every set has a project; calmer overview, check and study review screens
- because: user request ("each session must have a project name, even if its something made up on the fly"; related sets, above all one continue-prompt chain, share it; a chain across projects gets an umbrella project), continue prompt (wider polish of overview and study review), T-20261031-6
- files: SKILL.md (Step 1: `--project` required, naming rule; Step 3 trimmed to stay under the 10 KB body budget), ask.py (`new` without `--project` returns a `warning`), page/app.css (not-answered tags, verdicts and review borders muted grey instead of error red; review cards 1 px border), page/app.js (the Back/Next footer is hidden on the score screen; "Not answered" verdict marked "–" not "✗"; the welcome-back notice is cleared on submit), tests/test_visual.py (test_overview_finish_and_study_review: overview, check-your-answers and study review at desktop and phone, light and dark, no horizontal scroll, 4.5:1 contrast), plugin.json, ask.py VERSION

### C-20261031-5 · 2026-10-31 · 0.13.0: copied continue prompts end with the next-session prompt's Execute line; option key badges
- because: user request ("make it so that copy able prompt will check for a next session prompt and continue that if its available"; "the copyable prompt usually says continue the next prompt without providing a copyable link"), continue prompt (wider polish), T-20261031-5
- files: ask.py (next_session_prompt finds the newest `*continue-prompt*.md` or `*next-session-prompt*.md` in ai-docs/plans/, plans/ or the folder itself, across the project's path, its registered dirs, and the set's folder and three parents; /api/set and dashboard rows carry it as `next_prompt`), page/app.js and page/dashboard.js (the copied text ends with "Then carry on with the next-session prompt:" and `Execute <absolute path>` on its own line, after the status line), page/app.css (option numbers are small key badges aligned with the label, accent when picked, hidden on touch screens; unpicked options show a hover border), tests/test_ask.py (test_next_prompt_found_in_project_folder), tests/test_page.py (test_project_label_and_copy_prompt checks the last line), plugin.json, ask.py VERSION

### C-20261031-4 · 2026-10-31 · 0.12.0: click either half of a side-by-side image to pick that take
- because: user request ("I'd like to also be able to click on the image in this case to choose between the two"), T-20261031-4
- files: page/app.js (sideClickable: a single side-by-side image with `sides` picks the left or right option by which half is clicked; the hovered half is named in the tooltip), page/app.css (.side-pickable: an accent wash over the hovered half, figure fits the image), tests/test_page.py (test_click_half_of_side_by_side_image_picks_that_side), plugin.json, ask.py VERSION. The left/right Pick buttons stay for keyboard users.

### C-20261031-3 · 2026-10-31 · 0.11.0: sortable dashboard columns, newest first by default
- because: user request ("Make this columns sortable and default to the last updated desc"), T-20261031-3
- files: page/dashboard.js (Title, Project, Last updated and Action headers are sort buttons with aria-sort and an arrow; default Last updated descending; a new column starts newest-first for time, A to Z for text, open before done for Action; ties fall back to title; rows without a value stay last; the choice is remembered in localStorage when available), page/dashboard.css (sort buttons; on phones the header becomes a sort bar without Action), page/dashboard.html (Unavailable sessions count no longer spaced as "( 1 )"), tests/test_page.py (test_columns_sort_newest_first_by_default), plugin.json, ask.py VERSION

### C-20261031-2 · 2026-10-31 · 0.10.1: dark-mode visual tests; one dark palette; dashboard plurals
- because: continue prompt (dark-mode screenshots, wider polish), T-20261031-2
- files: tests/test_visual.py (test_dark_mode_pages_are_dark_and_readable: question, dashboard and project pages at desktop and phone in dark mode, body must be dark and visible text at least 4.5:1), page/dashboard.css (the phone Last updated cell was 2.0:1 in dark mode, found by the new test), page/app.css (question page dark palette moved from neutral grey to the dashboard's blue-grey so every page matches), page/dashboard.js (summary says "1 question needs ... 1 session"), TESTS.md, plugin.json, ask.py VERSION

### C-20261031-1 · 2026-10-31 · 0.10.0: dashboard table with expandable rows; copy-to-continue on the finish screen
- because: user request ("each item is too large... a table with expandable rows... Title, Project, last updated, and quick link action button"; "the last page of the quiz... should have a button to copy a prompt to process the answers and continue"), T-20261031-1
- files: page/dashboard.js and dashboard.css (sessions table: Title with an open/done badge, Project, Last updated, Action; a row toggle expands the old card contents: product, context, times, counts, next five questions, Open, Copy continue prompt, Snooze, Archive, path; a done set's quick action is Copy prompt; phone layout stacks each row), page/app.js and app.css (finish screen "Hand the answers back" box with Copy prompt to continue, primary when nothing is left open; study review gets the button too), tests/test_page.py (dashboard tests on the table, test_done_set_quick_action_copies_prompt, finish-copy check), tests/test_visual.py, plugin.json, ask.py VERSION
- Install budget: 0.10.0 measured 283 KB on CI, past the 280 KB yellow ceiling; the unused card `.project` rules were cut and scripts/budget.py's ceiling raised to 300 KB (owner warned; split proposal: move the study-mode and bridging references to the wiki).
- Done means nothing needs attention and at least one answer was given; a set closed with no answers keeps Open questions.

### C-20261030-5 · 2026-10-30 · 0.9.1: the dashboard hides unavailable sessions by default
- because: user request ("hide Unavailable Sessions by default")
- files: page/dashboard.html and dashboard.js (an "Unavailable sessions (N)" checkbox, off by default, shown only when there are some), tests/test_page.py (test_empty_missing_and_failed_requests), README.md, plugin.json, ask.py VERSION
- Sessions whose set cannot be read (moved, deleted or broken questions.json) no longer fill the lists; they stay registered and appear when the box is ticked.

### C-20261030-4 · 2026-10-30 · 0.9.0: click a picture, clip or sound to pick its option
- because: user request ("when I have to choose between different images/videos/sounds I can click on the picture or resource as a means of selecting left, right or whatever"), T-20261030-3
- files: page/app.js (mediaOption, sidePicks, pickFromMedia, pickable, markPicks; question media, gallery slides and listen-bench rows), page/app.css (pickable outline, Pick buttons, two to four pictures side by side), references/schema.md (Media items), tests/test_page.py (ClickMediaTests), plugin.json, ask.py VERSION
- Images pick on click; video and audio get a Pick button so their own click still plays and seeks. Design calls: ai-docs/decisions/2026-10-30-click-media-to-pick.md.

### C-20261030-3 · 2026-10-30 · 0.8.0: project pages, timestamps, a one-row top bar, visual tests
- because: user request (the top bar looked janky: truncated title, wrapped counter, uneven links; project pages with repos, folders and question sets; created/updated on everything; Playwright screenshots), T-20261030-2
- files: ask.py (project records and `ask.py project`, /projects/<slug>, /api/projects, /api/project, created/updated stamped by new/add/close with an mtime fallback, project slug in /api/set and /api/sessions), page/index.html, app.js, app.css (one-row top bar: project link over an ellipsised title, position and count pills, chips on one baseline, a More menu under 70rem, Show answered joining it on phones; question time in the caption; calmer Welcome back notice), page/time.js (new: relative times, exact on hover), page/project.html and project.js (new), page/dashboard.* (projects strip, project links, worked-on and created times), references/schema.md (The set, Projects), SKILL.md (Step 1), tests/test_ask.py (ProjectAndTimeTests), tests/test_visual.py (new), tests/test_page.py (bars test waits for the menu move), TESTS.md, plugin.json
- Design calls: ai-docs/decisions/2026-10-30-projects-and-top-bar.md.

### C-20261030-2 · 2026-10-30 · 0.7.1: no stray "null" on the Check your answers screen
- because: user request (the word "null" showed under the answers once every question was answered)
- files: scripts/page/app.js (kept() filter for the two Check your answers screens), tests/test_page.py (keyboard run asserts no "null"), plugin.json
- The hint for unanswered questions is left out as null, and the DOM's own replaceChildren writes null as text; h() already skipped it. The test failed first, passes now.

### C-20261030-1 · 2026-10-30 · 0.7.0: project label, copy continue prompt, listen bench, clearer question pages
- because: user request ("make a special area for playing sounds for voice comparison ... list what project this is for and a button to copy a prompt to continue the project and evaluate the answers ... clean up the design"), T-20261030-1
- files: ask.py (lint rules project, continue-prompt, media-text, media-option, media_layout listen; /api/set and /api/sessions carry project and continue_prompt; `new --project --project-path --continue-prompt --continue-prompt-file`), page/index.html, app.js, app.css (project line, copy button and toast, listen bench, option sound buttons, Shift+1..9 and b keys, question reading order), page/dashboard.* (project and copy button per card), references/schema.md, references/writing-questions.md (Voice comparisons), SKILL.md (Step 1, compact reviews), README.md, scripts/budget.py (install ceiling 280 KB), tests, plugin.json
- Design calls: ai-docs/decisions/2026-10-30-listen-bench-and-page-design.md.

### C-20261029-2 · 2026-10-29 · 0.6.0: contact.py and moving an existing review page onto sets
- because: user request (turn long pick pages into askwright screens), L-019, L-020, L-021
- files: scripts/contact.py (new), references/bridging.md (new), references/schema.md (Media items), tests/test_ask.py (ContactTests), LEARNINGS.md, plugin.json, ask.py VERSION
- contact.py puts candidates side by side in one labelled image (Pillow, optional); bridging.md says how to move a project's long review page onto sets and sync answers back to its picks file.

### C-20261029-1 · 2026-10-29 · back_link: a top-bar link back to the project's own review page
- because: user request (askwright pages opened from a project's pick page should lead back to it)
- files: ask.py (lint, /api/set, `new --back-link`), page/index.html and app.js (top bar), references/schema.md (The set), SKILL.md (Step 1), tests/test_ask.py (test_back_link), plugin.json 0.5.0
- A set may carry `back_link: {url, label}`; the page shows it beside "All sessions". The lint accepts only http(s) URLs with a label.

### C-20261026-4 · 2026-10-26 · Reopen bookmarked ports on Unix and tolerate stop cleanup races
- because: PR #19 CI on Linux and macOS
- files: ask.py (Server binding and server-info cleanup), tests/test_ask.py (exclusive bind and immediate restart)
- Unix servers can reuse their port after a connection closes, while Windows keeps exclusive address use. Neither platform permits two active listeners on one port. Concurrent stop and server cleanup tolerate an already-removed server.json.

### C-20261026-3 · 2026-10-26 · Integrate upstream study mode and add cross-feature regressions
- because: user request (tests and completing the pull-request workflow), upstream PRs #14 to #18
- files: ask.py (study routes, figures in self-check, rejected request bodies), page/app.js, SKILL.md, plugin.json, tests/test_ask.py, scripts/budget.py, merged documentation and metadata
- Preserve quiz grading and retakes, figure media, study captions and header/footer fixes alongside galleries and the dashboard. Added tests for quiz-key privacy in previews, preserving study attempts through dashboard actions, and rejecting unsupported POST routes without resetting the connection. Condensed the skill while preserving both workflows. The combined install is about 223 KB, so the install ceiling grows from 200 to 240 KB; the per-use skill ceiling stays 10 KB.

### C-20261026-2 · 2026-10-26 · 0.4.0: previews, snooze and archive for session cards
- because: user request
- files: ask.py (five-question previews and persistent session-state API), page/dashboard.html, dashboard.js, dashboard.css, README.md, plugin.json, tests/test_ask.py, tests/test_page.py
- Each session card previews up to five questions needing attention. Snooze hides the session for a chosen duration and returns it automatically. Snoozed and Archive lists have restore controls. State lives outside question sets, survives registration and restarts, and leaves answers untouched.

### C-20261026-1 · 2026-10-26 · 0.3.0: shared question-session inbox
- because: user request
- files: ask.py (registry, dashboard, register, session metadata and reopen API), page/dashboard.html, dashboard.js, dashboard.css, index.html, SKILL.md, schema.md, README.md, plugin.json, tests/test_ask.py, tests/test_page.py
- A master page lists registered sessions across local projects and agent products, with live attention counts, search, product filtering and an All sessions view. Creating or serving a set registers its canonical folder atomically. Stopped question pages reopen with their answers intact. The independent dashboard retains its port for bookmarks and uses the same loopback, Host, Origin and token protections as question pages.

### C-20261025-3 · 2026-10-25 · Review individual cases before deciding model policy
- because: user correction, L-014 `evidence-before-policy`
- files: SKILL.md (review granularity and synthesis), writing-questions.md, README.md, LEARNINGS.md, page/app.js, evals/evals.json, evals/check_set.py, tests/test_ask.py, tests/test_page.py
- Batch reviews now call for one question per frame/pair with Good / Keep / Reject checks and both/neither outcomes. Galleries remain available for supporting views or explicit aggregate judgments. Single-image comparisons retain a full-size link. The agent synthesizes per-case picks before recommending a model/default change.

### C-20261025-2 · 2026-10-25 · Compact image galleries and collapsed background
- because: user request, L-012 `compact-review-cases`
- files: page/app.js and app.css (case navigation, bounded images, native background disclosure), ask.py (media_layout and long-media lint), schema.md, writing-questions.md, SKILL.md, tests/test_ask.py, tests/test_page.py, evals/evals.json, README.md, plugin.json
- Three or more question images use a gallery automatically. Authors can request a gallery for two images or keep a simultaneous stack. Keyboard case navigation does not answer or change questions. Background starts collapsed and remembers expansion during page navigation. Authoring guidance distinguishes examples supporting one decision from independent questions.

### C-20261025-8 · 2026-10-25 · Header and footer bars whole again; cleaner header on laptop and phone
- because: user request (2026-10-25: the bars were cut off, "hard to see what question you're on and click the next button"), L-017 `class-name-collision`
- files: skills/askwright/scripts/page/app.css (header grid, track, notice, footer, phone rules, `.meter`), app.js (`topbar`, `showNotice`, the score meter), index.html (track), tests/test_page.py `test_bars_whole_at_laptop_and_phone_width`, .claude-plugin/plugin.json 0.2.1
- 0.2.0's per-topic score meter used the class `bar`, which the header and footer already used for their inner row, so both rows became an 8 px grey pill that clipped the title, progress, Back and Next on every set. The meter is now `.meter`. The header keeps the title to one line (full title on hover), puts the progress under it, and adds a thin track showing how much is answered; on a phone the counts and keyboard hints drop and the links share the progress line. The notice's Dismiss button sits at its right, `[hidden]` always hides, and the save status wraps instead of clipping.

### C-20261025-7 · 2026-10-25 · Three sentences in the shipped docs corrected before the 0.2.0 tag
- because: ai-docs/notes/2026-10-24-github-wiki.md "Inaccuracies found in the shipped docs" (1, 2 and 4)
- files: README.md "ask.py" and "Security", skills/askwright/references/schema.md "What comes back"
- `--version` and usage errors do not print JSON; the Origin is checked only on POST and only when sent (ask.py `origin_ok`); `read --all` gives unanswered questions the state `unanswered`. No behaviour changed.

### C-20261025-6 · 2026-10-25 · Figures: graphs, force diagrams and shapes drawn from JSON
- because: user request (2026-10-25: "askwright should be able to generate graphs or other images and shapes for questions")
- files: skills/askwright/scripts/ask.py (figure section, `check_media`, `page_set`, `self_check`, `figure` command), SKILL.md "Step 1", references/schema.md "Media items", references/study-mode.md, README.md, tests/fixtures/study, tests/test_ask.py FigureTests, tests/test_page.py `test_figure_draws_under_the_csp`
- A media item may hold `figure` (graph, forces or shapes) instead of `src`; ask.py lints it and sends the page an SVG data URL, which the existing CSP allows, so the page code is unchanged. `ask.py figure` saves one to look at.

### C-20261025-5 · 2026-10-25 · Study mode: option ids are aliased, two lint rules relaxed for quizzes
- because: L-015 `quiz-ids-leak-the-key`, L-016 `quiz-wording-rules`, T-20261025-3
- files: skills/askwright/scripts/ask.py `option_aliases`, `page_study`, `Handler.answer`, `lint_set` (question-mark, option-label), references/study-mode.md, references/schema.md "Study sets", tests/test_ask.py, tests/test_page.py
- The page now sees `o1`..`o4` in shown order instead of the author's option ids, and the server maps picks back. In a study set the question only has to contain a `?` (it may quote its sentence after the ask) and option labels are compared case-sensitively.

### C-20261025-4 · 2026-10-25 · 0.2.0: study mode, a quiz that teaches and grades
- because: user request (study-mode kickoff, 2026-10-25), decisions/2026-10-25-study-mode.md
- files: skills/askwright/scripts/ask.py (study lint, `study_score`, `study_review`, `/api/submit`, `/api/retake`, `grade`, study `read`/`status`, `inline` refusal), scripts/page/app.js and app.css (no extras, guess or note in a quiz; submit; review view; try again), SKILL.md "A quiz instead: study mode" and the description, references/study-mode.md (new), references/schema.md, tests/fixtures/study/, tests/test_ask.py (study classes), tests/test_page.py (StudyPageTests), evals/evals.json and evals/cases (trigger-study-quiz, decoy-explain-mistakes)
- `"mode": "study"` turns a set into a quiz: one `correct` option and a `why` on every option, a `topic` per question, optional written questions with a `rubric`. The server keeps the key until submit, shuffles options per attempt, scores on submit and keeps every attempt in results.json; `ask.py grade` lists written answers and writes grades back. Decision sets are unchanged.

### C-20261025-1 · 2026-10-25 · `ask.py add` takes a questions.json-shaped file
- because: L-011 `add-takes-questions-wrapper`
- files: skills/askwright/scripts/ask.py `cmd_add`, tests/test_ask.py `test_close_and_add`
- `add` now accepts `{"questions": [...]}` as well as a list or one question; before, the wrapper was linted as one blank question with seven errors that did not name the cause.

### C-20261024-4 · 2026-10-24 · 0.1.1: a link to the new wiki
- because: user request ("do the wiki now and tag")
- files: README.md "Documentation" (new), .claude-plugin/plugin.json and scripts/ask.py `VERSION`
- The README now points to the GitHub wiki, which holds every command's output, the lint rules with their messages, recipes and an FAQ, each example run against the 0.1.1 release zip. No behaviour changed.

### C-20261024-3 · 2026-10-24 · `randomized` is a fact about the clip, not a field to fill
- because: T-20261024-2 (outcome-question-quality failed 1 of 3 with the skill), L-005 `randomized-is-a-fact`
- files: skills/askwright/SKILL.md "Step 1: write the set" (Kinds), references/schema.md "A question" (`sides` row)
- The compare kind now says `randomized: true` only when the sides were drawn at random, and that a fixed-order clip gets `false` with the lint warning kept (or the pair remade). The eval cases changed with it: evals/check_set.py checks the sides match the clip instead of demanding `true`.

### C-20261024-2 · 2026-10-24 · Built askwright 0.1.0: ask.py, the page, the skill and both test suites
- because: user request (kickoff session 2), R-20261024-2 to R-20261024-6, the post-mortem's F1 to F12
- files: skills/askwright/SKILL.md, references/schema.md, references/writing-questions.md, scripts/ask.py, scripts/page/ (index.html, app.js, app.css), tests/test_ask.py, tests/test_page.py, tests/fixtures/, README.md, RESEARCH.md, evals/evals.json
- ask.py: lint (the plan's rules plus alt text and title length), serve (127.0.0.1, exclusive bind on Windows, Range, token, Host and Origin checks, self-check, --detach), status (--wait-done), read, close, add, inline, new, stop. The page: one question per screen, compare sides revealed after the pick, guess shown or hidden by confidence, notes with pasted images and timecodes, resume line, overview, check answers, keys. Small calls: ai-docs/decisions/2026-10-24-session2-build-calls.md.

## Release notes

### 0.4.0 (2026-10-26)
- Expandable previews of the next five questions per session.
- Snooze dropdown with timed return and an Unsnooze action.
- Archive list with Unarchive; dashboard organization persists across restarts.

### 0.3.0 (2026-10-26)
- Shared local dashboard for question sessions across projects and agent products.
- Automatic registration, live counts, session metadata and reopening stopped pages.
- Search, product filters and an All sessions view for answered rounds.

- Case-by-case image review with Previous/Next, a case selector and full-size links.
- Collapsed, expandable background and guidance for splitting long reviews into the right questions.
- Frame-level Good / Keep / Reject checks and individual picks before aggregate model-policy advice.

### 0.2.1 (2026-10-25)
- Fix: the header and footer were squashed into a thin grey strip in 0.2.0, cutting off the question number, Back and Next. The header is also tidier: the title stays on one line, a thin track shows progress, and phones lose the keyboard hints.

### 0.2.0 (2026-10-25)
- Study mode: `"mode": "study"` makes a quiz. Multiple-choice questions score on submit; the review shows the score, a score per topic, and for each question your answer, the right one and why each option is right or wrong. Written questions wait for `ask.py grade`. "Try again" reshuffles and keeps earlier attempts. The answer key never reaches the page before submit.
- Figures: graphs, force diagrams and simple shapes drawn from a few lines of JSON in any question (`"figure"` media).

### 0.1.1 (2026-10-24)
- The README links the new [wiki](https://github.com/m4bwav/askwright/wiki). No behaviour changed.

### 0.1.0 (2026-10-24)
- First version: question sets as data, the lint, the local page and the read-back. Windows and macOS, served to the local machine only.

### C-20261024-1 · 2026-10-24 · Created as an evergreen unit
- because: user request
- files: README.md, RESEARCH.md, LEARNINGS.md, evergreen.json (skills: also TESTS.md and evals/evals.json)
- Initial version. Tier `moderate`, interval 30d. See R-20261024-1 for the research basis; the first test run, for a skill, is logged in TESTS.md.
