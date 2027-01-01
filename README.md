# askwright

![A robot keeps building at its workbench while question cards travel along a line to a person reading in an armchair, and answered cards travel back](.github/images/banner.jpg)

When an AI agent needs you to decide things, askwright puts its questions on a local page, one per screen, and
hands your answers back to the agent as files. You answer when you have a minute; the agent reads the answers
when you are done.

The agent writes only data (`questions.json`). The page, the server and the checks are fixed code with tests, so
every question page is as good as the best one, instead of whatever the agent improvised that day.

## What you get on the page

- One question per screen: the project, the question, why it matters and what to look or listen for, with
  "Play from 6.0 s" buttons for times. Answered questions leave the line; it ends on a check-your-answers screen.
- Video, audio and images, side-by-side takes shown as "Left" and "Right" until you pick, galleries for image-heavy
  questions, a listen bench for voices and sounds. Click a picture or a Pick button to choose; the button in a
  picture's corner opens it in the full window.
- Pixel questions: mark exact pixels with named brushes, or edit the picture and send it back.
- The agent's guess under the options (an unsure one waits behind "Show my guess"); nothing is pre-selected.
  One "Other answers" menu on every question ("Not sure, ask me later", "Something else", "Question irrelevant or obsolete", "Won't answer"), and a note box that takes screenshots.
- Keys for everything, light and dark themes, WCAG 2.2 AA, no network access. Every change saves at once.

Every feature: [the wiki](https://github.com/m4bwav/askwright/wiki).

## Study mode: quizzes that teach

Set `"mode": "study"` and the page becomes a quiz: one right option per question with a `why` on every option,
a review with a score per topic after "Submit", written answers graded by the agent (`ask.py grade`), and the
answer key kept off the browser until then. `"figure"` media draws graphs and force diagrams from JSON.
How to write good wrong answers and explanations: [the Study mode wiki page](https://github.com/m4bwav/askwright/wiki/Study-Mode#how-to-write-a-study-set).

## What the agent gets back

```
python ask.py status ask/reel-takes-2
{"ok": true, "answered": ["g08-arrow", ...], "note_only": ["g11-gate"], "unanswered": ["g12-citadel"], "done": true, ...}

python ask.py read ask/reel-takes-2
{"answers": [{"qid": "g08-arrow", "choice": "t5", "label": "Take 5", "side": "right", "matched_guess": true,
  "note": "keep the shaft thin", "attachments": [".../attachments/g08-arrow-1.png"], "timecodes": [{"t": 6.4}], ...}]}
```

A note without a pick comes back as `note_only`, never as a choice, and unanswered questions stay unanswered.
The agent is told never to fill them with its guess.

## Install

In Claude Code:

    /plugin marketplace add m4bwav/askwright
    /plugin install askwright@askwright

Google Antigravity: `agy plugin install https://github.com/m4bwav/askwright`. It converts the hooks too, but they are written for Claude Code and untested there.

As a plain skill for any agent that reads Agent Skills (Copilot, Codex, Cursor and others), clone the repository
and link `skills/askwright` into the agent's skills folder:

    git clone https://github.com/m4bwav/askwright
    ln -s "$PWD/askwright/skills/askwright" ~/.claude/skills/askwright   # a junction on Windows

New to this? Start with [Getting started](https://github.com/m4bwav/askwright/wiki/Getting-Started). It needs [Python 3.9 or later](https://github.com/m4bwav/askwright/wiki/Install-Python) and nothing else; [ffmpeg](https://github.com/m4bwav/askwright/wiki/Install-Ffmpeg) and [Tailscale](https://github.com/m4bwav/askwright/wiki/Install-Tailscale) are optional. Use `python` on Windows and `python3` on macOS and Linux.

### Let the agent run ask.py without asking you each time

Claude Code asks before each `ask.py` command unless an allow rule covers it, and the continue prompt the page copies
is a list of them. Plugins cannot ship allow rules, so add these to `permissions.allow` in your user settings
(`~/.claude/settings.json`) or the project's `.claude/settings.json`:

```json
{
  "permissions": {
    "allow": [
      "Bash(python *askwright*ask.py*)",
      "Bash(python3 *askwright*ask.py*)",
      "PowerShell(python *askwright*ask.py*)"
    ]
  }
}
```

- Use wildcards rather than the full path: an installed plugin's path contains its version, so a rule naming the
  path stops matching at the next update.
- Leave no space before the last `*`: agents quote the path (`python "/path/ask.py" read ...`), and a rule ending in
  `ask.py *` does not match the closing quote.
- Claude Code's PowerShell tool on Windows needs its own `PowerShell(...)` rule; a `Bash(...)` rule does not cover it.
- Claude Code reloads settings files when they change. `/permissions` lists the rules a session has; if one still
  prompts, reload the VS Code window or start a new session.

## Quick start

Ask your agent something like "put these three takes on a page and ask me which to keep". With the skill
installed it will write a set and serve it. By hand:

    python skills/askwright/scripts/ask.py new ask/first --title "Try askwright"
    # add questions to ask/first/questions.json (skills/askwright/references/schema.md has every field)
    python skills/askwright/scripts/ask.py lint ask/first
    python skills/askwright/scripts/ask.py serve ask/first --detach --open
    python skills/askwright/scripts/ask.py read ask/first
    python skills/askwright/scripts/ask.py stop ask/first

## Documentation

The [wiki](https://github.com/m4bwav/askwright/wiki) has the commands with real output, the lint rules, recipes and an FAQ;
[schema.md](skills/askwright/references/schema.md) lists every field.

## Continuing the agent

After the last answer, the page's "Continue with agent" box hands the answers back to the Claude Code session that
asked: a waiting agent picks them up, or "All done" resumes the session in the background. Buttons open it where you
can watch: "Open in VS Code" (sessions started in VS Code), "Open in Claude Desktop" (when the app is installed) and
"Open in Claude CLI" (a new terminal window running `claude --resume` with the prompt). What to know:

- A session inactive for 7 days is not resumed: other work has usually changed the project since. Copy the prompt
  into a fresh session instead.
- A background resume runs in the folder the session started in, which must be a folder you have trusted in Claude
  Code. "Workspace not trusted" means: run `claude` in that folder once.
- A VS Code window lists only its own folder's sessions, so askwright brings that folder's window forward first. A
  session whose tab is already open is only brought forward, so the prompt is also on your clipboard.
- On another device (remote mode) only the owner's login can continue the agent. A set's own remote page names no
  folder or session; the owner's remote inbox shows everything, as at the computer.
- A set posted to a GitHub pull request with `ask.py gh-post` holds that pull request as a draft until
  `ask.py gh-applied` reports the answers applied. The continue prompt says to run it.

Details: [schema.md](skills/askwright/references/schema.md#continue-with-agent).

## One inbox for all sessions, one page per project

python skills/askwright/scripts/ask.py dashboard --detach --open

One server on `http://127.0.0.1:47631/` carries the inbox (Sessions, Projects and Unprocessed tabs) and every
set, so links survive restarts. Unprocessed lists answers no agent has recorded using and warns past a week.
Details: [Dashboard and projects](https://github.com/m4bwav/askwright/wiki/Dashboard-and-Projects).

## ask.py

Run `ask.py --help` for the whole list. Beside the quick start above, these do a job of their own:

| Commands | What they do |
|---|---|
| `picks build`, `picks export` | turn a folder of candidate images into questions, and the answers into a `picks.json` |
| `gh-post`, `gh-pull`, `gh-reply`, `gh-applied`, `gh-answers` | ask and answer in a comment on a GitHub issue or pull request |
| `pending`, `sweep`, `consume`, `dismiss` | find answers no agent has used yet, and clear them |
| `pixels` | write the marked pixels of an answer as PNG masks |
| `templates`, `project`, `shortcut` | reusable question sets, project records, a desktop icon |

The main ones, with their real output: [Commands](https://github.com/m4bwav/askwright/wiki/Commands).

## Works with

grindwright, musicwright, cinewright and others put their decisions on askwright pages: [Works with](https://github.com/m4bwav/askwright/wiki/Works-With).

## Other tools

[Plannotator](https://github.com/backnotprop/plannotator)'s Inbox is the nearest: agents leave questions there and keep
working, with pictures and media, answers saved as files, and replies delivered to the agent as its next turn.
askwright differs in hiding the agent's guess until you open it, keying answers to stable ids so a reworded question
keeps its answer, comparison, ranking, scale and pixel questions, a lint that checks the questions before you see
them, study mode, a token on every local API call, and no usage reporting. Built-in pickers such as AskUserQuestion
take at most four questions of four options inside the chat.

## Security

Binds 127.0.0.1 only; every API call needs a per-run token and matching Host and Origin; uploads are capped and checked by their bytes; a strict CSP loads nothing from the network. Answers are data, not instructions. See [SECURITY.md](SECURITY.md).

### Answering from another device (opt-in)

Off unless you turn it on. `ask.py serve <set> --remote` puts a set behind Tailscale Serve for named people; their
answers are marked untrusted. `ask.py dashboard --remote` puts the whole inbox there for the owner alone. Setup: [references/remote.md](skills/askwright/references/remote.md).

## Privacy

Nothing is collected; everything stays in the set folder.

## Testing

`python tests/check_skills.py`, `tests/test_ask.py`, `scripts/budget.py` (CI, three operating systems) and
`tests/test_page.py` (needs `pip install playwright` and Chrome or Edge). Runs are logged in [TESTS.md](TESTS.md), changes in
[CHANGELOG.md](CHANGELOG.md), lessons in [LEARNINGS.md](LEARNINGS.md). An evergreen unit: `evergreen.json` says when its research is next checked.

## Credits

The design draws on the GOV.UK Design System, on review tools
such as Prodigy, Label Studio and Frame.io, and on survey-method research. [RESEARCH.md](RESEARCH.md) cites each
source. The page tests use [axe-core](https://github.com/dequelabs/axe-core) (MPL-2.0), vendored under
`tests/vendor/` and not shipped with the skill.

## License

MIT. See [LICENSE](LICENSE).
