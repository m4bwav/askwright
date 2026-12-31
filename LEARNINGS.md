# Learnings: askwright

Procedural lessons for [README.md](README.md). Research findings live in [RESEARCH.md](RESEARCH.md); every change is logged in [CHANGELOG.md](CHANGELOG.md); test runs in [TESTS.md](TESTS.md); state in `evergreen.json`. Format and write-time gate: MAINTENANCE.md (LEARNINGS-FORMAT). Retired entries go to LEARNINGS-ARCHIVE.md with a reason.

Write an entry the moment a real signal happens: a user correction, the same error twice, a discovered workaround, an environment fact, a stated preference, a failed test or a failure in use. Check existing entries first, by meaning (`evergreen.py search "<the lesson>" --kinds learnings` finds near-duplicates in every registered unit): add / update / retire / none. Trigger and Hypothesis are required. Promote after three confirmations; retire when harmful > helpful.

## Active

### L-034 · 2026-12-26 · `serve --remote` can be refused although remote mode is on `remote-serve-needs-admin`
- Trigger: `ask.py remote` said enabled, then `serve <set> --detach --remote` ended with "the server exited" and, in its log, `tailscale serve failed: ... 401 Unauthorized: must be a Windows local admin to serve a path or Unix socket`.
- Hypothesis: that computer already shared two folders through Tailscale Serve. The command sends the whole serve configuration, so Windows asks for an administrator even though askwright only adds a proxy entry. Not tested with the folder entries removed. Up to 0.68.3 this also hit a port whose entry was there already, and `dashboard --remote` had stopped the local inbox before it was refused; since 0.68.4 an entry that is there is used as it is.
- Rule: on this error look at `tailscale serve status`. A port that already proxies to the same port here works without an administrator: `serve <set> --own --port <that port> --detach --remote`, one set at a time. Give the person the one command the error names, to run once as administrator. With neither, serve the set without `--remote` and say that the page opens only at the computer. Do not raise rights or remove the other entries to get round it.
- Evidence: the error text above; `tailscale serve status` listed two folder entries; the same set served at once without `--remote`. 2026-12-31: a set on a port with an entry answered over HTTPS from 0.68.4, and a port without one was refused with the inbox still up.
- Scope: environment
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-12-31

### L-033 · 2026-12-23 · Check at the source that an option can do what it says `option-does-what-it-says`
- Trigger: a question offered a step that could not be undone and said what it would achieve. The person chose it. Only then did the agent read the documentation of the service, which says that the step does not have that effect. The answer had to be held and the question asked again.
- Hypothesis: the option came from what the command does on the agent's own disk, not from what the person would get.
- Rule: before asking about something hard to undo, read at the source what each option really achieves, count what it touches, and write what it does not do into `consequence`.
- Evidence: two versions of the question in one set, the second with `supersedes`; the service's own help page contradicts the first.
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-12-23

### L-031 · 2026-12-22 · A link to a page with players is not a player `listen-needs-player`
- Trigger: a 13-question listening set was served with `media_roots` empty and no media; each question told the person to open a wiki page and play clips there. The owner asked why there were no audio players. The clips were on disk all along.
- Hypothesis: the agent had just published the clips to a wiki and treated that page as the place to listen; lint only checked media that was listed, so a listen question without any passed clean.
- Rule: put the clips themselves in `media` and keep the page as a ref. For a loop, list a clip that plays it twice, so the seam can be heard.
- Evidence: lint rule `no-player` (test_listen_question_needs_a_player); over 344 real questions on one machine it fires on the 12 broken ones and no other.
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-12-22

### L-012 · 2026-10-25 · Keep image reviews compact and split decisions at their real boundaries `compact-review-cases`
- Trigger: a real review question stacked ten comparison sheets vertically; the owner asked for case-by-case slides and collapsible background.
- Hypothesis: one question per page still demands excessive scrolling when every example and all background are expanded together.
- Rule: choose the unit of judgment before using a gallery (L-014). A gallery is for supporting views or an explicitly requested aggregate judgment, not a substitute for individual review picks. Keep comparisons together, start background collapsed, and check desktop and phone layouts with real media.
- Evidence: user request, C-20261025-2; page and lint regression tests cover gallery navigation and background disclosure.
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-25
- Merged 2026-11-15 from L-014 · 2026-10-25 · Collect frame judgments before asking for a model-policy decision `evidence-before-policy`; see LEARNINGS-ARCHIVE.md for its full text.

### L-013 · 2026-10-25 · A refused eval sandbox is a harness block, not a skill verdict `eval-sandbox-required`
- Trigger: the compact-review eval initially lacked tool grants; granting its declared shell tool caused the Windows runner to refuse all three runs because its sandbox backend was unavailable.
- Hypothesis: model-level outcomes cannot be measured when the runner cannot safely grant the tools the case requires.
- Rule: grant declared tools explicitly, keep the sandbox requirement, and report unavailable-backend runs as blocked. Do not weaken sandbox settings or count infrastructure refusals as measured skill failures. Run deterministic repository and browser checks separately.
- Evidence: T-20261025-1; the eval runner reported sandbox required but unavailable before execution.
- Scope: repo:askwright
- Status: active · helpful 0 · harmful 0 · last_confirmed 2026-10-25

### L-001 · 2026-10-24 · Drain the request body before answering 413 `drain-before-413`
- Trigger: the oversized-upload test got ConnectionAbortedError on Windows instead of a 413: the server replied and closed while the client was still sending.
- Hypothesis: closing a socket with unread data makes Windows reset the connection, so the response is lost.
- Rule: on a too-large request, read and discard the body (bounded at 4x the cap) before sending the error.
- Evidence: tests/test_ask.py test_attachment_size_cap, C-20261024-2, confirmed 2026-10-24
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-24

### L-002 · 2026-10-24 · Page tests: CSP blocks injected axe; a disabled fieldset is not "disabled" `playwright-csp-fieldset`
- Trigger: axe injected with add_script_tag is inline script, which the page's CSP refuses; and Playwright's is_disabled() returned False for a `<fieldset disabled>`.
- Hypothesis: add_script_tag(path=) inlines the file; Playwright's disabled check covers controls, not the fieldset element itself.
- Rule: open page-test contexts with bypass_csp=True (keep one test without it for console errors), and assert disabled on a control inside the fieldset.
- Evidence: tests/test_page.py, R-20261024-6, confirmed 2026-10-24
- Scope: skill
- Status: active · helpful 2 · harmful 0 · last_confirmed 2026-10-24

### L-003 · 2026-10-24 · Prove the page on real media, not only fixtures `real-media-check`
- Trigger: every test passed on the 160x90 fixture clip, but the first real side-by-side pair showed each take about 360 px wide in the text column.
- Hypothesis: fixtures check behaviour, not fit; real review media is wide.
- Rule: after a page change, screenshot one real set (ASKW_SET copy) at desktop and phone widths before calling it done.
- Evidence: ai-docs/decisions/2026-10-24-session2-build-calls.md B9, confirmed 2026-10-24
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-24

### L-005 · 2026-10-24 · `randomized` states a fact about the clip; never set it to quiet the lint `randomized-is-a-fact`
- Trigger: on a clip the prompt said had take 3 always on the left, 1 of 3 eval runs wrote `sides.randomized: true` (the other two wrote false and kept the lint warning). The session-2 eval case demanded `true` too.
- Hypothesis: SKILL.md said "give `sides` with `randomized: true`", which reads as a field to fill, and the lint warns when it is false.
- Rule: `randomized: true` only when the sides were drawn at random (a pair tool did it); a clip with a known fixed order gets `false`, and the warning stays or the pair is remade in random order.
- Evidence: T-20261024-2 (outcome-question-quality, with run 1), C-20261024-3
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-24

### L-006 · 2026-10-24 · `claude plugin eval` writes machine paths into `evals/results/`; run the guard before every commit, not only before the push `eval-results-leak`
- Trigger: a `git add -A` after a plugin eval run committed `evals/results/<stamp>/` (the repo's local path and temp trace paths), and the branch was pushed to the public repository before `tests/check_skills.py` ran. The branch was squashed clean and deleted; the closed pull request still holds the old commit.
- Hypothesis: the results folder was not ignored, and the guard ran only at the end.
- Rule: `evals/results/` is git-ignored; run `python tests/check_skills.py` before each commit on a branch that will be pushed, and stage paths by name after an eval run.
- Evidence: T-20261024-2, the closed pull request #2
- Scope: repo:askwright
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-24

### L-007 · 2026-10-24 · `caller-ids-must-pass-lint`: an id a caller derives from a filename must pass the id rule
- Trigger: the first real film review through a caller's pair tool: the output named `_pair_r7.mp4` became question id `_pair_r7`, the lint refused it (ids start with a letter or digit), and the set came up empty
- Hypothesis: callers build ids from file stems, and underscore-prefixed scratch names are common
- Rule: callers that derive ids strip leading `_`, `-` and `.`; the failure printed the rule, so keep error messages naming the id pattern
- Evidence: caller fix merged the same day; set served and self-checked after it
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-24

### L-008 · 2026-10-24 · `pick-without-reason`: a pick against the guess with an empty note teaches the agent nothing
- Trigger: the first real film review (one compare question, two takes, guess hidden at low confidence). The owner visited, answered 53 s later and left: he picked the take the guess advised against (the one with a lens-look), with no note, no timecode, guess never revealed
- Hypothesis: the pick was unbiased and quick, which is what the page is for, but the page gives no nudge toward a reason, so the agent cannot tell whether lens-looks are acceptable in a wide battle shot or the other take's flaw (spearmen falling, not running) was simply worse
- Rule: when a guess is wrong and the note is empty, record the pick as a fact and do not invent a reason; do not turn a review criterion into a rule from one silent pick. A possible page change (an optional one-line "why?" shown only when the pick differs from the hidden guess) is an open decision for the owner, not a default
- Evidence: the set's answers.json and events.jsonl (visit 21:25:16, answer 21:26:09), kept in the private sidecar
- Scope: skill
- Status: active · helpful 0 · harmful 0 · last_confirmed 2026-10-24

### L-010 · 2026-10-25 · `double-ask-or-is-either-or`: the double-ask lint flags a one-choice "keep A, or cut B?" question
- Trigger: a film review set (6 questions, a 2G shot's end point). "Should 2G keep the whole fall and him lying on the floor, or cut as he lands?" got the `double-ask` warning. It is one decision between two exclusive end points, and its two options were exactly those two. It was reworded to "Where should 2G end?", which passed
- Hypothesis: `DOUBLE_ASK` matches "or" before a verb ("or cut"), as it does "and" before a verb. "And" joins two asks; "or" usually offers the alternatives of one ask, which the options then list
- Rule: when the warning hits an either/or between the question's own options, reword it as an open question ("Where should it end?", "Which ...?") and let the options carry the alternatives; that wording is clearer anyway. Whether the lint should stop flagging "or" when the two sides match the options is an open decision for the owner, not a default
- Evidence: the set's questions.json before and after the rewording, lint output (1 warning, then 0), kept with the film's files
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-25
- Merged 2026-11-15: 2026-11-12 `per-item-series-duplicate-lint`: a series of same-shaped A/B questions (one per piece) fails lint as duplicate-question; name the item in each question text instead of passing --force.

### L-015 · 2026-10-25 · `quiz-ids-leak-the-key`: option ids in a quiz page give the answer away
- Trigger: the first real quiz (22 questions) went to a fresh agent for a cold take with the key stripped. It flagged that ids such as `right`, `no-comma` and `double-neg` would sit in the page as radio values, readable in devtools or by anyone who reads the HTML
- Hypothesis: authors name option ids after what the option is, and in a quiz that is the answer; stripping `correct` and `why` was not enough
- Rule: a study page never gets author ids. The server sends `o1`, `o2`... in shown order and maps picks back (`option_aliases`); test that no real id reaches the DOM
- Evidence: T-20261025-3 (test_key_is_hidden_until_submit_then_scored, StudyPageTests ids check)
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-25

### L-017 · 2026-10-25 · `class-name-collision`: a new component reused the layout class `bar`
- Trigger: after 0.2.0 the header and footer on every set were an 8 px grey pill cutting off the title, progress, Back and Next; the owner saw it on a live quiz at laptop and phone width
- Hypothesis: a browser or screenshot quirk; it was a global `.bar` rule from the study score meter (height .5rem, overflow hidden) landing on the bars' inner rows
- Rule: before adding a class in app.css, grep app.css, app.js and index.html for it; name components by what they are (`meter`, `track`). Every page change gets a viewport screenshot at laptop and phone width, not only full-page shots, which also misplace fixed bars
- Evidence: test_bars_whole_at_laptop_and_phone_width fails at 14 px with the old rule and passes with `.meter`
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-25
- Merged 2026-11-15 from L-022 · 2026-10-30 · `media-query-change-is-async`: a test read the top bar before the menu move ran; see LEARNINGS-ARCHIVE.md for its full text.

### L-019 · 2026-10-29 · `long-pick-page`: a scrolling page of every candidate is too long to answer
- Trigger: the owner opened a 26-item pick page and a 30-card review sheet (each item 4 to 8 candidate images, one long scroll), answered one item in six days, and asked for them to become askwright screens
- Hypothesis: the items were hard to judge; the page length was the blocker, since nothing showed progress or let the owner stop and come back on the same item
- Rule: when a project already has a long review page, move its items onto sets (references/bridging.md): one item per screen, candidates in one labelled image (scripts/contact.py), sets of about 10, answers synced back to the project's picks file so its tools are unchanged
- Evidence: 5 sets from 55 items, round trip tested on a copy of the picks file; the owner's request on 2026-10-29
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-29

### L-020 · 2026-10-29 · `placeholder-guess`: a converted set first shipped "no guess made" on every question
- Trigger: a bridge script filled the required guess with a placeholder for every item that had no earlier pick
- Hypothesis: guessing 40 image picks was too costly; one montage per 10 items took three image reads and gave real guesses, and showed two items where every candidate missed the owner's earlier note
- Rule: look at the candidates and write real low-confidence guesses (a qid -> guess file); put the owner's earlier notes in `hint`; a re-roll that still misses the note gets the "re-render" guess
- Evidence: 42 guesses from three montages; two re-roll rounds found against the owner's notes
- Scope: skill
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-29

### L-023 · 2026-10-31 · `verify-scripts-leak-registry`: wiki-verify scripts registered temp sets on the real dashboard
- Trigger: 8 of 27 entries in ~/.askwright/sessions pointed at deleted AppData Temp folders (`ask/takes`, `set`), dated 10-26 to 10-31.
- Hypothesis: ai-docs/notes/*-wiki-verify.py run `ask.py serve` (which registers) without setting ASKWRIGHT_HOME; the unit tests already isolate it.
- Rule: any script that runs ask.py against throwaway sets sets ASKWRIGHT_HOME to a temp folder first.
- Evidence: C-20261031-7, entries removed 2026-10-31, both verify scripts now set it.
- Scope: repo:askwright
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-10-31

### L-024 · 2026-11-08 · `tag-push-makes-release`: a manual release blocks the release workflow
- Trigger: session 7 pushed tag v0.22.0 and ran `gh release create`; release.yml then failed ("a release with the same tag name already exists") and no zip was attached.
- Hypothesis: the workflow makes the release itself when a tag arrives, so a release made by hand first takes its name.
- Rule: push the tag only; release.yml creates the release and attaches the zip. If it collided, delete the manual release (keep the tag) and rerun the workflow.
- Evidence: v0.22.0 release run, rerun passed with askwright-0.22.0.zip, 2026-11-08
- Scope: repo:askwright
- Status: active · helpful 1 · harmful 0 · last_confirmed 2026-11-08

### L-025 · 2026-11-12 · `open-asks-give-full-path`: a question asked the reader to open a project by bare name
- Trigger: a review set asked the reader to open a game project "in Unity" with no path; the reader asked that this never happen again.
- Hypothesis: the writer knows where the project is. The reader, hours later and often on another screen, does not.
- Rule: any question, option, look_for or background that asks the person to open, run or look at a file, folder or project gives its full absolute path.
- Evidence: the owner's note of 2026-11-12
- Scope: skill:askwright
- Status: active · helpful 0 · harmful 0 · last_confirmed 2026-11-12

### L-026 · 2026-11-12 · `server-outlives-console`: a server left on a closed terminal's console cannot start programs
- Trigger: "Open questions" answered "session server returned no JSON:" with an empty tail. One set server, started a day earlier from an agent's shell with `serve SET --port 0 > /dev/null 2>&1 &` instead of `--detach`, had outlived that session's console; every child it spawned exited with 0xC0000142 before printing. Every other server (all detached) opened the same set.
- Hypothesis: a console program that a server starts joins the server's console. When that console is gone, Windows cannot start the child.
- Rule: start servers with `--detach`, never with a shell `&`. In ask.py, any program a server starts on Windows takes `**OWN_CONSOLE`; an error built from a child's output also names its exit code.
- Evidence: reproduced by starting a server with CREATE_NEW_CONSOLE and killing its conhost; test_open_from_a_server_that_outlived_its_console fails without the flag.
- Scope: skill:askwright
- Status: active · helpful 0 · harmful 0 · last_confirmed 2026-11-12

- 2026-11-12 `blind-set-guess-cannot-name-hidden-take`: on a blind listening question the options are "Take A/B/C", but the agent's real guess is about a source ("the sampled one"), and it either does not know the letter or, if it does, a guess naming the letter gives the answer away when opened. Round 6 of a guitar song put the guess on "neither" (not the real guess); r7 named the letter at low confidence and said in the guess text that opening it reveals the source. Idea: a `guess.source` field resolved through the blind key at read time, shown to the person only after they pick.

### L-028 · 2026-11-14 · `close-without-consume`: sessions close questions and never record the use
- Trigger: of 41 sets holding unused answers, 11 had every answered question closed: sessions acted, closed, and never ran consume.
- Hypothesis: the generated continue prompt and chainwright's template said read, act, close and nothing else. A step that only one document mentions gets skipped.
- Rule: `close` records the use itself, and every prompt that names close names consume too.
- Evidence: the count of 2026-11-14 over 41 sets
- Merged 2026-11-15 from L-031 · 2026-11-14 · `tool-applies-without-consume`: a tool that acts on answers must record the use itself; see LEARNINGS-ARCHIVE.md for its full text.
- Merged 2026-11-15 from L-032 · 2026-11-15 · `read-is-not-consume`: a warning must say what clears it; see LEARNINGS-ARCHIVE.md for its full text.
- 2026-12-06 `later-round-needs-same-project`: in a folder shared by many projects, any newer answered set put an untouched set in the check pile; a later round counts only when it belongs to the same project (C-20261206-12).
- Status: active · helpful 0 · harmful 0 · last_confirmed 2026-11-14

### L-029 · 2026-11-14 · `windows-short-temp-path`: compare temp paths by folder name in tests
- Trigger: `assertIn(str(set.dir), text)` failed only in CI: on the Windows runners `tempfile.mkdtemp` returns an 8.3 short path (RUNNER~1), while ask.py prints the resolved long path.
- Hypothesis: one folder has two spellings on Windows, and a comparison of texts sees two folders.
- Rule: match the unique name of the temp folder instead of its whole path.
- Evidence: the failing CI runs of 2026-11-14 on Windows
- Status: active · helpful 0 · harmful 0 · last_confirmed 2026-11-14

### L-030 · 2026-11-14 · `pending-before-file-search`: to see whether a set has answers, ask askwright, not the disk
- Trigger: a session told the owner that a listening page was still unanswered. It had searched its own repository and a notes folder for answers.json, and a 300 s search of the whole drive timed out. The set lived in another folder and had been answered an hour earlier.
- Hypothesis: a set can live anywhere, so a file search looks in the wrong places and takes minutes.
- Rule: run `ask.py pending` (or `ask.py read <set>`) first whenever a handoff says that a page waits on answers. It lists every answered set with its path in one call.
- Evidence: that session, 2026-11-14
- Status: active · helpful 0 · harmful 0 · last_confirmed 2026-11-14
