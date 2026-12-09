# Continue with agent (2026-12-05)

The owner asked for a "Continue with agent" box on the finish screen, ticked by default and disabled when the agent
cannot be reached, so All done can hand the answers straight back to the session that asked. This lifts the
2026-11-07 hold on starting sessions ([session-wake](2026-11-07-session-wake.md)) for that one case.

## Rulings made while building (flagged to the owner on the PR's question set)

- **A session open in a window and not waiting gets a disabled box.** Nothing supported delivers a prompt into a
  running interactive session from a script, and `--bg --resume` on a running session starts a copy, which would
  leave two diverging conversations. The reason tells the person to say "done" in its window or copy the prompt.
- **On another device, only the owner can continue the agent** (the owner's answer, after an explanation of how
  remote access is checked: Tailscale's login header on requests through the proxy, so "your phone" means any
  device signed in as you). Built first as "never". `GET /api/agent` answers the owner's login only, with no
  folder, session or open button; other people's All done records no `continue`. Opening an app stays local.
- **Claude Desktop gets a button too** (the owner's answer, over the guess of waiting). `claude://resume?session=`
  has the app adopt the session (its handler logs "importing CLI session"); the link takes no prompt, so the prompt
  is copied. Shown for any set that is not a VS Code one when the app is installed, since no entrypoint value was
  confirmed for sessions the app starts itself.
- **Stale means the session's transcript has not changed for 7 days** (`AGENT_RESUME_DAYS`; the owner's answer:
  after a week other sessions have usually changed the project under it). Built first as 30 days (`PENDING_DAYS`).
- **askwright restarts only a background session it resumed itself for this set, and only while it is idle.**
- **The prompt is the set's continue prompt** (pointers to the set, no answer text); the session keeps its own
  permission mode, and askwright passes no permission flag.
- **Open in VS Code (owner's follow-up the same day).** A set made from the VS Code extension gets a button that
  opens the session through the extension's own link, `vscode://anthropic.claude-code/open?session=&prompt=`. This
  covers the common case the box cannot: the session is open in a tab and not waiting.
- **Unticked means the person continues.** A waiting agent's `--claim` returns `person-continues`; `ask.py read`
  still claims, so `pending` stops listing the set once the agent reads it.

## Verified facts about Claude Code (CLI 2.1.337, Windows, 2026-12-05)

- Commands an agent runs see `CLAUDE_CODE_SESSION_ID`; `ask.py new` records it as `agent_session`.
- `claude agents --json` prints every interactive and background session on the computer (`sessionId`, `name`,
  `cwd`, `kind`, `pid`, `status` idle or busy) in about half a second; `--all` adds finished background sessions,
  with no `pid`.
- `claude --bg --resume <id> "<prompt>"` continues the session under the same id when it is not on the background
  list. It exits 0 and prints `backgrounded · <short id>`.
- Workspace trust is keyed by the folder's exact spelling, drive-letter case included: started in `E:\...` when the
  trusted entry is `e:/...`, it prints "Workspace not trusted" and exits 1. askwright runs it in the `cwd` the
  session's own transcript records.
- A session still on the background list resumes as a copy under a new id, even after `claude stop`. `claude stop`,
  waiting for its `pid` to clear, then `claude rm` (which keeps the conversation), resumes under the same id. Proven
  end to end over three rounds with a throwaway session.
- A resumed background session keeps running (idle) after it answers.
- Commands an agent runs from the VS Code extension see `CLAUDE_CODE_ENTRYPOINT=claude-vscode`.
- The VS Code extension (2.1.337, read from its `extension.js`) registers a URI handler. `/open?session=<id>&prompt=`
  resumes the session in a tab and fills its input box without sending ("Prompt from an external link. Review it
  before you send it."). For a session already in a tab or the sidebar it only reveals it and says "Session is
  already open. Your prompt was not applied — enter it manually." `/install-plugin?plugin=` is the other path.
- A window resumes only sessions in its own folder's list. A link to another folder's session opens a new session:
  "Couldn't open that session here, so this is a new one. If it belongs to another folder, open that folder and use
  the link again." A link goes to the window last in front, so askwright runs `code <folder>` first (it brings that
  folder's window forward, or opens one), waits 2 seconds, then `code --open-url`. The first test link, sent with
  no folder step, hit exactly that message.
- `code.cmd` on Windows sets `ELECTRON_RUN_AS_NODE=1` and runs `Code.exe` with `<hash>\resources\app\out\cli.js`
  (the hash folder changes with each VS Code update, so it is read from the file). Running those two directly keeps
  cmd.exe from reading `&` and `%` in the link.

## Learned after release (2026-12-06)

- **Open in Claude CLI** (owner's request; named for what opens, the owner's pick over "Open in terminal"): offered only where All done could resume the session, so it never opens
  a second copy of a running one. The prompt is passed as the first message rather than copied, since the button is
  an explicit "continue there". On Windows, `CREATE_NEW_CONSOLE` runs `claude` directly; `wt.exe` was not used
  because it splits its command line at `;`.
- **Smoother prompt openers, checked (owner asked)**: Claude Desktop 18.35363's link handler reads only `session`
  from `claude://resume` (it imports the CLI session and opens it); the only link that takes a prompt, `code/new?q=`,
  starts a new session. The VS Code extension fills the prompt and asks the person to review it before sending. So
  the copy-and-paste step stays for Desktop and for a VS Code tab that is already open, until those apps add a way.
- **Permission rules** (Claude Code docs, permissions page): `*` may sit anywhere in a rule and matches any text,
  spaces included; a `PowerShell(...)` rule has the same shape and is separate from `Bash(...)`; rules expand no
  variables (`${CLAUDE_PLUGIN_ROOT}` only works in hooks, MCP and similar fields); plugins cannot ship allow rules.
  Quote stripping is not documented, so the README rules end in `ask.py*` with no space, which matches a quoted path.
  Settings files hot-reload; `/permissions` shows what a session loaded.
- **Draft hold**: a set posted with `gh-post` converts its pull request to a draft until `gh-applied`. An agent that
  followed the old continue prompt never ran it, and the pull request stayed a draft after its work was done (fixed
  in PR 144: the prompt now ends with the gh-applied step).

## Routing the link to one window (2026-12-09, VS Code 1.144, extension 2.1.340)

- The owner reported Open in VS Code often opened the wrong project. `code <folder>` run from the server does not
  reliably bring that window to the front (likely Windows' foreground-lock rule for background processes; not
  tested), so the link went to whichever window was last in front.
- VS Code's main process routes a protocol link whose query has `windowId=<n>` to window n (`URLHandlerRouter` in
  `out/mainImpl.js`), and the window that handles it calls `focusWindow` in force mode. Its pattern is the unanchored
  `window:<n>`, so 2 also matches 22: askwright does not route by id when another window's id starts with the same
  digits.
- `code --status` (about 3 seconds) prints `window [n] (<title>)` and `extension-host [n]` lines in a tab-separated,
  indented process tree. A Claude Code session started from the extension is a child of its window's extension host,
  and its pid is the one `claude agents --json` reports, so a running session names its window exactly. Checked
  live: four sessions and folders across three windows all resolved to the right window.
- The extension's `/open` handler reads only `session` and `prompt`; the extra `windowId` does not disturb it. In
  2.1.340 the "Couldn't open that session here" notice from 2.1.337 is gone.

## Dead ends

- A headless relay (`claude -p` calling SendMessage to the open session) was refused by the auto-mode permission
  classifier as unsanctioned communication; not pursued.
- Each registry entry under `~/.claude/sessions/` names a messaging pipe and has key files beside it. Writing to it
  would mean an undocumented protocol and reading another session's key, which is what the remote-answers security
  rules forbid; not used.
