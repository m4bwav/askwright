# askwright question set: every field

A set is one folder holding `questions.json`. The server writes `answers.json`, `events.jsonl`, `attachments/`,
`server.json` and `server.log` beside it; never edit those by hand. `ask.py lint` checks everything below.

## The set

| Field | Required | Meaning |
|---|---|---|
| `askwright` | yes | Format version: `1`. |
| `mode` | no | `decide` (default) or `study`: a quiz with an answer key (see "Study sets"). |
| `id` | yes | Letters, digits, `-`, `_`, `.` (64 at most). |
| `title` | yes | What this round decides; shown in the top bar. |
| `context` | no | One or two sentences on the project, for the record. |
| `asked_by` | no | Who is asking and when ("the film session, 2026-10-24"). |
| `product` | no | Agent product name, as text (for example, "Copilot" or "Codex"). Used to filter the shared dashboard. |
| `session` | no | Session name or id, as text, so separate sessions of one product are distinguishable. |
| `working_dir` | no | The folder the set was created from (`ask.py new` records it). Only sets with it appear in `ask.py pending`. |
| `agent_session` | no | The Claude Code session id of the agent that asked (`ask.py new` records `$CLAUDE_CODE_SESSION_ID`, or `--agent-session ID`). Lets "Continue with agent" resume that session: see "Continue with agent". |
| `agent_app` | no | `vscode` when that session runs in Claude Code's VS Code extension (`ask.py new` records it from `$CLAUDE_CODE_ENTRYPOINT`, or `--agent-app vscode`). Adds the finish screen's "Open in VS Code" button. |
| `back_link` | no | `{"url": "http(s)://...", "label": "..."}`: a link in the top bar back to the project's own review page (a pick page, a contact sheet), beside "All sessions". `ask.py new --back-link URL LABEL` sets it. |
| `project` | yes | The project the questions are for, a placeholder name if need be (lint error without it; older sets read as "Unsorted"): a name, or `{"name": "...", "path": "..."}`. Shown in the top bar, above every question and on the session card. `ask.py new --project NAME [--project-description TEXT] [--project-path DIR]` sets it and refuses to run without it; a project with no record yet needs the description. |
| `continue_prompt` | no | Text the "Copy continue prompt" button copies (top bar and session card). Without it the button copies a default: read the answers with `ask.py read` (absolute paths), evaluate them against your guesses, act, close. The page adds the answer counts at the moment of copying. When a `*continue-prompt*.md` or `*next-session-prompt*.md` exists in `ai-docs/plans/`, `plans/` or the folder itself (project path, project dirs, or the set folder and three parents), the newest one is appended as a last line `Execute <absolute path>`, ready to paste into a new session. `ask.py new --continue-prompt TEXT` or `--continue-prompt-file FILE`. |
| `created`, `updated` | no | ISO 8601 times, written by `new`, `add` and `close` (each question carries its own pair too). Sets and questions written before 0.8.0 fall back to questions.json's modification time. Pages show them relative ("3 hours ago"), exact on hover. |
| `refs` | no | Source and links shown on every question: see "Refs". |
| `tabs` | no | Background tabs shown on every question: see "Tabs". |
| `media_roots` | no | Folders that hold media, relative to the set folder or absolute. Media outside the set folder and these roots is refused. |
| `questions` | yes | The questions in the order the page walks them. |

## A question

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique in the set; same characters as the set id. |
| `kind` | yes | `choice`, `multi`, `compare`, `rank`, `text`, `scale`, `confirm` or `pixels`. |
| `title` | yes | Short label, shown above the question and in lists (80 characters at most). Unique among open questions. |
| `question` | yes | One question, ending in `?`. Unique among open questions. |
| `why` | yes | What the answer changes. Three sentences at most; put more in a `one_pager`. |
| `background` | yes (open, decide mode) | Context for someone arriving cold, shown in a collapsed "Background" section: what the item is, where it is used, what was decided before, what the options came from. Two to six sentences, markdown. Not needed in study mode. |
| `look_for` | with media or `compare` | List of the concrete things that decide it. `6.0 s` in the text becomes a "Play from 6.0 s" button. |
| `hint` | no | One extra line under the question. |
| `reversible` | no | `false` marks a decision that is hard to undo ("· hard to undo" beside the title); give such questions a `one_pager`. It also silences the lint `asks-leave`. |
| `media` | no | List of media items (below), shown under "What to look for". |
| `media_layout` | no | `auto` (default), `gallery`, `stack` or `listen`. Auto shows audio-only media as a listen bench and three or more image-only items as one case at a time; one or two images remain stacked. Listen (audio only) asks for the bench explicitly. Gallery explicitly enables case navigation, including for two tall images, and supports images only. Stack keeps every item visible together; four or more images produce a long-page warning. |
| `options` | all kinds but `text` | At least two `{id, label, consequence?, media?}`. Ids `unsure` and `other` are reserved. |
| `guess` | yes | Your answer: see "Guesses". |
| `sides` | `compare` | `{"left": "<option id>", "right": "<option id>", "randomized": true}`: which take sits where in the side-by-side media. `randomized` is `true` only when the sides were drawn at random; a fixed order is `false` (the lint warns). |
| `one_pager` | no | Background blocks shown above the question (below). |
| `refs` | no | Folders, files and links that help answer it: see "Refs". |
| `tabs` | no | Extra tabs of background beside the question: see "Tabs". |
| `show_if` | no | `{"question": "<id>", "option": ["<option id>", ...]}`: the question joins the line only after that answer. Follow-ups chain (a follow-up can trigger another); when an earlier answer changes, the whole branch under it hides. A hidden question is neither asked nor counted: `status` lists it as `waiting` or `not_applicable`, `read` leaves its stored answer out (`--all` shows it with that state), and the answer comes back if the trigger is switched back. A loop is a lint error (`show-if-loop`). |
| `status` | no | `open` (default), `closed`, `superseded` (needs `superseded_by`) or `withdrawn` (needs `reason`). Only open questions are on the page. |
| `rev` | no | Starts at 1. Raise it when you change a question that may already be answered: an answer to an older rev is `stale`, the question counts as not answered, and the page asks it again with the earlier answer shown read-only, never filled in. `ask.py add --replace` does it for you and keeps the replaced version's option labels in `prev` (askwright writes `prev`; leave it alone). |
| `supersedes` | no | `"<old id>"` (or `"<old id>@<rev>"`). `ask.py add` marks the old question superseded. |

### Media items

`{"src": "G08_pair.mp4", "type": "video", "start": 6.0, "label": "...", "alt": "...", "caption": "..."}`.
A media item can be a drawn **figure** instead of a file: `{"figure": {...}, "alt": "..."}`. ask.py draws it as SVG
and the page shows it as an image (no file is written; `ask.py figure <spec.json> <out.svg>` saves one to look at).
- `graph`: `x_label`, `y_label`, optional `x_max`, `y_max`, `grid`, `ticks`, and `lines`: `[{"label": "A", "points":
  [[0, 0], [5, 40]], "dashed": false, "marks": [{"x": 2, "y": 16, "label": "C"}]}]`. Lines differ by colour and dash.
  Give a curve as many points.
- `forces`: a box (`object` names it) with arrows scaled to `newtons`: `"forces": [{"dir": "right", "newtons": 30,
  "label": "push"}]`; `dir` is right, left, up or down, and several forces one way sit side by side.
- `shapes`: `width`, `height` and `items` of `rect` (x, y, w, h), `circle` (x, y, r), `line` and `arrow` (x1, y1, x2,
  y2) and `text` (x, y, text), each with an optional `label`, `color` and `fill`.

Click to pick: on `choice`, `compare`, `multi` and `scale` questions, a media item that stands for an option picks it when clicked (an image) or from the "Pick" button under it (video and audio keep their own click for play and seek). The page links an item to an option by its `option` field, else by position on a `compare` question with `sides` and exactly two items (first = left, second = right), else by a `label` equal to an option's id or label. One side-by-side clip on a `compare` question with `sides` gets "Pick the left take" and "Pick the right take" buttons. Two to four pictures to pick between sit side by side. Clicking on an answered question reopens it for the new pick.

Audio items may add `text` (the line being spoken, shown under the clip) and `option` (the option id the clip is;
on a `compare` question with `sides` the clip then reads "Left"/"Right" until the pick, like the options).

**Listen bench.** Audio-only media show as one panel: a row per clip with a big play button, its label, caption and
`text`, a seek bar and the time. One clip plays at a time. "Switch to the next clip at the same point" (key `b`)
is an A/B toggle; Shift+1 to Shift+9 play clip N (1 to 9 still pick options). Audio in an option's `media` shows as
a small Play button beside the option and does not pick it.

`type` is inferred from the extension (video: mp4, m4v, webm, mov; audio: mp3, m4a, wav, ogg, opus, flac; image:
png, jpg, gif, webp, svg, avif). `start` (seconds) cues a video when it loads. Images need `alt`. `src` is looked
up in the set folder first, then in each media root.

A gallery item is one complete case. Keep a side-by-side comparison in one image so changing cases does not
hide one of its candidates; `scripts/contact.py out.png a.png b.png --labels ... --scale 3` makes one (Pillow).
## Pixels

A `pixels` question has exactly one image in `media` (PNG, GIF, JPEG or WebP; it is the canvas) and `options` as
brushes: at least one `{id, label, color?}` (`color` is `#rgb` or `#rrggbb`; a palette fills in otherwise). `look_for`
is still required. The page draws the image with nearest-neighbour zoom; click paints a pixel, drag paints a stroke,
size 1, 2 or 3, right-click or the Eraser removes, Undo, Redo, Clear, and the hovered coordinate (and region)
shows under it. Both editors share one view: zoom -, + and Fit, a Zoom tool that zooms in where clicked (Shift or
right-click out), a Hand tool, Space+drag, Ctrl+wheel at the pointer, and on touch screens pinch and two-finger pan
(a second finger takes back the stroke the first began). Keys: H, Z, F, + and -, Ctrl+Z and Ctrl+Y. Not sure and Something else (explained in the note) still apply.

| Field | Meaning |
|---|---|
| `scale` | Whole zoom from 1 to 64. Default: fit the width. |
| `grid` | `true` draws pixel grid lines when zoomed 6x or more. |
| `regions` | `[{"id", "label", "x", "y", "w", "h"}]`: named rectangles inside the image (one per sprite on a sheet). Answers are also grouped per region in region-local coordinates. |
| `layers` | `{"base": "bare.png", "top": "snow.png"}`, same size, found like media. The canvas is base with top over it; `media` may then be left out (if given, it must be the same size). |
| brush `effect` | `tint` (default: a see-through colour), `reveal` (the pixel shows the base only, so the top looks erased; needs `layers`) or `fill` (the pixel shows the brush's `fill`, default `#fff`, as if top content were added). Reveal and fill marks keep a corner dot in the brush colour; "Show marks" hides them and "Hold to compare" shows the untouched picture. Answers are the same. |
| `guess` | Optional: `{"pixels": {"<brush id>": [[x, y], ...]}, "why", "confidence"}`. |

```json
{"id": "snow", "kind": "pixels", "title": "Roof snow",
 "question": "Where is the roof snow wrong?", "why": "The marks go straight into the snow masks.",
 "background": "Two 96x96 buildings on one sheet with the generated snow overlay.",
 "look_for": ["Roof edges where the snow stops short of the eaves"],
 "media": [{"src": "sheet.png", "alt": "Mill and barn with snow"}],
 "options": [{"id": "add", "label": "Snow should be here", "color": "#3af"},
             {"id": "remove", "label": "No snow here", "color": "#f43"}],
 "grid": true,
 "regions": [{"id": "mill", "label": "Mill", "x": 0, "y": 0, "w": 96, "h": 96},
             {"id": "barn", "label": "Barn", "x": 96, "y": 0, "w": 96, "h": 96}]}
```

The answer in `answers.json`: `"pixels": {"add": [[x, y], ...]}` in image coordinates (sorted, no repeats, empty
brushes left out) and `"regions": {"mill": {"add": [[lx, ly], ...]}}` region-local. With no marks it counts only with
a note (`note_only`), Not sure, or Something else. `ask.py read` prints per brush and region `{"count", "bbox": [x0,
y0, x1, y1]}` plus `brushes` (id to label); `--json` adds `points`. `ask.py pixels SET QID --out DIR` writes
`<qid>_<brush>.png` per brush: white marks on transparent, the image's size.

## Paint

`kind: "paint"` shows its one image (`media`, PNG, GIF, JPEG or WebP) in a pixel editor: pencil (sizes 1 to 8),
eraser to transparent (also right-click), eyedropper (also Alt+click, with recent colours), fill a touching area,
replace a colour everywhere (both with a tolerance slider), straight line, rectangle outline, Mirror (draws both
halves left-right), colour and opacity, Transparent, undo, redo, reset, the shared view above, hold to compare with the original, Save edited image and Download PNG. `scale` and `grid` work as for
pixels. It takes no options and no guess. Saving uploads the PNG to the set's `attachments/` folder and the answer
stores `"edited": "attachments/<qid>-<n>.png"`; reopening the question loads the latest saved edit. An edit, or
"Something else" with a note, answers it. `ask.py read` prints `edited` as an absolute path.

## Projects

A project record lives in the user-wide registry (`~/.askwright/projects/<slug>.json`, or under `ASKWRIGHT_HOME`), one file per project, keyed by a slug of its name: `{"name", "description", "repos", "dirs", "goals", "status", "direction", "history": [{"at", "kind", "text", "path"?}], "created", "updated"}`. `ask.py project NAME [--description T] [--repo URL]... [--dir DIR]... [--goal T]... [--remove-repo|--remove-dir|--remove-goal X] [--status active|needs-direction|paused|done] [--needs-direction QUESTION] [--note TEXT] [--prompt-run FILE]` creates or updates it (creating needs `--description`; a set registered from a hand-written file creates a record with none, which its page shows as missing); history keeps the last 500 notes, status changes and prompt runs. `ask.py project` lists every project with its sets, status and first and last prompt run. Registering a set whose `project` names a project creates the record if missing and adds the set's `path` to `dirs`. The project page (`/projects/<slug>`, on the dashboard and every question server) shows status and a Needs you box above three tabs: Questions (sets with open questions, Show Completed for the rest, and one history merged with the folders' dated `ai-docs/log/` entries), Agents (who is running, idle worktrees) and Tracking (created, last worked on, first and last prompt run, the newest continue prompt with Copy start command, goals, the grind board, each folder's `ai-docs/HANDOFF.md` opening, chain runs, folders).

Moving a project's existing long review page onto sets, with answers synced back to its picks file:
[the wiki](https://github.com/m4bwav/askwright/wiki/Dashboard-and-Projects#moving-a-long-review-page-onto-sets). `label` names a case in the selector; `caption` explains what to compare.
Navigation, a case counter and a full-size link appear around the active image. Galleries do not auto-advance
or record choices. Left/Right arrows inside the gallery change cases, not questions.

### Kinds

- `choice`: one of N. `confirm`: one action out of two or three; labels name the actions ("Render tonight",
  "Wait until Saturday"), never "Yes"/"No". `scale`: a short labelled scale shown in a row; every point has words.
- `compare`: takes or images side by side. With `sides`, the options in `sides` read "Left"/"Right" until the
  person picks, then "Left (Take 2)"; the stored answer is the option id. Add "Either is fine" and "Neither: redo"
  options when they are real outcomes.
- `multi`: any number of N, at least one; so list a "None: ..." option too (lint `no-none`).
- `rank`: the person orders every option and presses "Use this order".
- `text`: a free answer. Use it only when choices cannot cover the answer.
- `pixels`: the person paints exact pixels of one image (see "Pixels").
- `paint`: the person edits the image's pixels and saves the result (see "Paint").

Every kind except `text` gets "Not sure, ask me later" (`unsure`) and "Something else" (`other`, explained in the
note); `text` gets "Not sure". Every kind also gets "Question irrelevant or obsolete" (`obsolete`) and "Won't answer"
(`decline`): stored as `choice`, they count as answered without a pick or a note, while `unsure` stays open. The page shows all four in one "Other answers" menu under
the options, and the note sits in a collapsed "Add a note or image" pane that opens when it has content or on
"Something else". These four ids are reserved. `picks export` skips items answered with either.

### Guesses

| Kind | Guess |
|---|---|
| `choice`, `compare`, `scale`, `confirm` | `{"option": "<id>", "why": "...", "confidence": "high"}` |
| `multi` | `{"options": ["<id>", ...], "why": "...", "confidence": "low"}` |
| `rank` | `{"order": ["<id>", ...every option...], "why": "...", "confidence": "low"}` |
| `text` | `{"text": "...", "why": "...", "confidence": "low"}` |

`high`: shown as "My guess: ..." under the options. `low`: behind "Show my guess"; the read-back reports
`guess_revealed_before_pick`. Choose `high` only when you would act on the guess without asking.

### One-pager blocks

Background starts collapsed. The reader can expand or collapse it using its summary; the choice is remembered
while navigating the current page session. Critical consequences still belong in the question's `why`.

| `type` | Fields |
|---|---|
| `text` | `text`: paragraphs, `- ` lists, `1. ` lists, `**bold**`, `*italic*`, `` `code` ``, `[link](https://...)` |
| `facts` | `items`: `[{"label": "Disk needed", "value": "40 GB"}]` |
| `options_compared` | `rows`: `[{"option", "pros", "cons", "consequence"}]` |
| `table` | `columns`, `rows` (lists of cells), `caption` |
| `image`, `chart` | `src`, `alt`, `caption` (a chart is an SVG or PNG file you made) |
| `video`, `audio` | as a media item |

### Refs

`"refs": [{"label": "Test in this project", "path": "../game", "note": "Open in Unity, then press Play."}, {"label": "Balance code", "path": "src/Balance.cs", "line": 42}, {"label": "Build 121", "url": "https://github.com/owner/repo/releases/tag/build-121"}]`.

Each ref has a `label` and one of `path` (a folder or file, absolute or relative to the set folder) or `url` (http or https); `line` (with `path`) and `note` (one short line; `**bold**`, `` `code` `` and links work) are optional. The page lists them under "Source and links", with Copy, and Open folder for a path that exists: a file opens its parent folder and is never run. The server opens only paths this set lists. The lint warns when a path is missing and when a question names code or a build with no refs.

### Tabs

`"tabs": [{"label": "Balance data", "blocks": [<one-pager blocks>]}]`. A question with tabs gets a tab bar under its heading: "Question" first, then the question's tabs, then the set's. Labels are 24 characters at most. The answer stays on the Question tab; digit keys pick nothing on another tab, and switching keeps drafts. Use tabs when background would bury the question; a short `one_pager` is enough otherwise.

## A whole example

```json
{
  "askwright": 1,
  "id": "reel-takes-2",
  "title": "Pick the takes for the reel",
  "context": "A two-minute short. Each clip is two draft takes side by side.",
  "asked_by": "the edit session, 2026-10-24",
  "media_roots": ["../renders/review"],
  "questions": [
    {
      "id": "arrow", "rev": 2, "kind": "compare",
      "title": "The arrow",
      "question": "Which take of the arrow shot should go in the cut?",
      "why": "This is the only shot of the arrow; the take you pick gets the HD re-render.",
      "look_for": ["The arrow from 6.0 s: does it stay in place when he falls?"],
      "media": [{"src": "arrow_r5_pair.mp4", "start": 6.0}],
      "sides": {"left": "t2", "right": "t5", "randomized": true},
      "options": [
        {"id": "t2", "label": "Take 2"},
        {"id": "t5", "label": "Take 5"},
        {"id": "tie", "label": "Either is fine"},
        {"id": "redo", "label": "Neither: redo the shot", "consequence": "About 40 minutes of renders."}
      ],
      "guess": {"option": "t5", "why": "The shaft is thinner and he finishes the line.", "confidence": "high"},
      "supersedes": "arrow@1"
    }
  ]
}
```

## Study sets (quizzes)

`"mode": "study"` on the set (default `"decide"`) makes it a quiz; [the Study mode wiki page](https://github.com/m4bwav/askwright/wiki/Study-Mode#how-to-write-a-study-set) says how to write
one. Kinds are `choice` and `text` only; `guess`, the question's `why` and `look_for` are not needed, and a question
may quote its sentence after the `?`.

| Field | Where | Meaning |
|---|---|---|
| `topic` | question | The topic the review scores it under (warned when missing). |
| `correct` | option | `true` on exactly one option of a `choice` question. |
| `why` | option | Required on every option: why it is right, or the mistake it stands for. |
| `points` | question | Default 1. |
| `bonus` | question | `true`: scored apart from the main score and the topics. |
| `shuffle` | question | `false` keeps the option order; otherwise each attempt shuffles it. |
| `rubric`, `model_answer` | `text` question | For the grader; one of them is required. A rubric is a string or a list. |

The server writes `results.json`: `{"attempts": [{"n", "seed", "started", "submitted", "answers", "grades", "score"}]}`.
The page never sees `correct`, option `why`s, `rubric` or `model_answer` before the attempt is submitted.
`ask.py read <set>` on a study set prints `attempts` (each with `earned`, `max`, `pending_points`, `bonus_earned`),
the chosen attempt's `score` with `by_topic`, and per question `status` (`right`, `wrong`, `partial`,
`unanswered`, `pending`), `picked` and `right` labels or the written `text` and `grade`. `ask.py grade <set>` lists
`ungraded` and `graded` written answers; `--apply <file>` takes `{"<qid>": {"points", "feedback"}}`.

## Picks

`ask.py picks build <dir> --out <folder> --project P` groups `<dir>`'s images by item (`--group` regex with groups
`item` and `label`; default `<item>_<label>.png`) into sets of at most 12 (`--per-set`): one choice per item, its
candidates plus `reroll`. Guesses: `--guesses` (`{item: guess}`), else `--existing` picks.json's earlier pick, else
a low `reroll`. `picks export <set>... --out picks.json` merges answers as
`{"batch", "updated", "families": {item: {"pick": label or null, "reroll": bool, "note": text}}}`; unanswered,
not-sure, note-only, stale and closed items are left as they were.

## Templates

Setup questions a plugin ships as `ask-templates/<name>.json` (plugin root or `skills/<skill>/`); personal ones live
in `~/.askwright/templates/`, more folders in `ASKWRIGHT_TEMPLATE_PATH`. Shape: `{"title", "description",
"questions": [...]}`, ordinary questions. `--var name=value` fills `{{name}}` (`{{project}}` defaults to `--project`).

## What comes back

`ask.py read <set>` prints, per answered question: `state` (`answered`, `unsure`, `note_only`, or `stale` for an
answer to an older `rev`, which answers nothing now), `choice` and
`label` (or `choices`, `order`, `text`), `side` for compare takes, `note`, `attachments` (absolute paths),
`timecodes` (`[{"t": 6.4}]`, seconds into the first video), `matched_guess`, `guess_revealed_before_pick`,
`q_rev`, `current_rev`, `stale` and the answer `rev`. `--since <rev>` returns only newer answers; `--all` adds the
unanswered ones, with state `unanswered`. `ask.py status <set>` lists `answered`, `unsure`, `note_only`, `unanswered`, `waiting` (behind a
`show_if`), `not_applicable`, `stale` (in no other list), and `done` / `paused` from the page's finish buttons.

## Continue with agent

The finish screen has a "Continue with agent" box above "All done". The page asks `GET /api/agent`. On another
device only the owner gets an answer (the login `ask.py remote --enable` recorded; `/api/set` says `owner: true`),
and it carries only whether All done continues the agent, never a folder, session or open button; anyone else on
the set's list sees the box disabled, and their All done records no `continue`. The box is ticked when one of these holds, and unticked and disabled
with the reason otherwise:

- An `ask.py status --wait-done` is running for the set (it leaves `wake/waiter-<pid>.json` while it waits): the
  waiting agent continues on its own.
- The set has an `agent_session`, Claude Code's `claude` command is found (`ASKWRIGHT_CLAUDE`, the PATH, or
  `$CLAUDE_CODE_EXECPATH`), the session is not running (`claude agents --json`), and its transcript is on this
  computer, active in the last 7 days, with its folder still there. A background session askwright itself resumed for the
  set and that is idle counts as not running: it is stopped and taken off the background list (`claude rm`, which
  keeps the conversation) first, since Claude Code resumes a listed session as a copy. When it makes a copy anyway,
  `wake/resumed.json` follows the copy, so the next round resumes the latest work.

All done records `{"type": "done", "continue": true|false}` in `events.jsonl`. Ticked, the server claims the press
(one continuation, as with `--claim`) and runs `claude --bg --resume <agent_session> "<continue prompt>"` in the
session's own folder (Claude Code's trust is keyed by its spelling). The prompt is the set's `continue_prompt`, which
points at the set and never carries answer text; the session keeps its own permission mode. A failure records
`continue-failed`, releases the claim and leaves the set in `ask.py pending`; a success records `continued` and
writes `wake/resumed.json`. Unticked, `status --wait-done --claim` returns `claimed: false` with reason
`person-continues`, so a waiting agent does not continue: the person does, with the copied prompt.

A set whose `agent_app` is `vscode` also gets an "Open in VS Code" button beside "Copy prompt to continue", while
the session was active in the last 7 days (`GET /api/agent` returns its id as `vscode`), whether the box is
ticked or not. Claude Code's VS Code extension handles `vscode://anthropic.claude-code/open?session=<id>&prompt=<text>`:
it resumes the session in a tab with the prompt typed in, for the person to send. A window lists only the sessions
of its own folder (another folder's session opens as a new one), and a link goes to the window last in front, so
the page posts the prompt to `POST /api/agent/vscode` (local only). The server runs VS Code's command line twice,
first `code <folder the session started in>`, which brings that folder's window to the front, then
`code --open-url <link>`. On Windows it runs the `Code.exe` and `cli.js` that `code.cmd` names, not `code.cmd`
itself, so cmd.exe never reads the link. Without VS Code's command line (`ASKWRIGHT_CODE` or `code` on the PATH)
it returns the link and the page opens it. A session whose tab is already open is only brought to the front, so
the button also copies the prompt. A background session askwright holds is first stopped and taken off the
background list, so VS Code does not open a copy.

Any other set with a session active in the last 7 days gets an "Open in Claude Desktop" button instead, when Claude
Desktop is installed (the `claude://` link handler is registered on Windows, or `Claude.app` is on macOS).
`POST /api/agent/desktop` (local only) hands `claude://resume?session=<id>` to the app through the system (no shell
command line), which adopts the session. That link carries no prompt, so the button copies the prompt for the person
to paste. Elsewhere, the page opens the link itself.

When All done could resume the session (the second case above), the page also offers "Open in Claude CLI" (`GET
/api/agent` returns the id as `terminal`). `POST /api/agent/terminal` (local only) starts `claude --resume <id>
"<prompt>"` in a terminal window of its own, in the session's folder: a new console on Windows, Terminal running a
`.command` script on macOS, `x-terminal-emulator` elsewhere (the script reads the prompt from a file, so no shell
parses it). It records `continued` with `how: "terminal"` and the page unticks the box, since All done would find the
session busy. With no terminal to start, it returns the command to run, and the prompt is on the clipboard.
