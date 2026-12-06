# Continue with agent (2026-12-05)

The owner asked for a "Continue with agent" box on the finish screen, ticked by default and disabled when the agent
cannot be reached, so All done can hand the answers straight back to the session that asked. This lifts the
2026-11-07 hold on starting sessions ([session-wake](2026-11-07-session-wake.md)) for that one case.

## Rulings made while building (flagged to the owner on the PR's question set)

- **A session open in a window and not waiting gets a disabled box.** Nothing supported delivers a prompt into a
  running interactive session from a script, and `--bg --resume` on a running session starts a copy, which would
  leave two diverging conversations. The reason tells the person to say "done" in its window or copy the prompt.
- **Remote people never see or start an agent.** `GET /api/agent` is not in `REMOTE_GET`; a remote All done records
  no `continue` value.
- **Stale means the session's transcript is older than 30 days** (`PENDING_DAYS`, the same window as `pending`).
- **askwright restarts only a background session it resumed itself for this set, and only while it is idle.**
- **The prompt is the set's continue prompt** (pointers to the set, no answer text); the session keeps its own
  permission mode, and askwright passes no permission flag.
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

## Dead ends

- A headless relay (`claude -p` calling SendMessage to the open session) was refused by the auto-mode permission
  classifier as unsanctioned communication; not pursued.
- Each registry entry under `~/.claude/sessions/` names a messaging pipe and has key files beside it. Writing to it
  would mean an undocumented protocol and reading another session's key, which is what the remote-answers security
  rules forbid; not used.
