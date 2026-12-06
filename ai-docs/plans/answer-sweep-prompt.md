# Run the answer sweep

A standalone prompt for a repeat sweep, run from the askwright repository root. The build chain behind it
([2026-11-14-answer-sweep-continue-prompt.md](2026-11-14-answer-sweep-continue-prompt.md)) is finished; this prompt
runs the routine it built and nothing else.

1. Read `AGENTS.md`, `skills/askwright/references/sweep.md` and the owner's global and project instructions.
2. Run `ask.py sweep` (a dry run). The first line is the over-a-week warning, if any.
3. Work the piles as `references/sweep.md` says: `used` with `sweep --apply`; each `check` set opened and consumed only
   with evidence a later reader can check; each `todo` set either done (trivial, by the hard edge in sweep.md, in the
   owning project's way: a worktree for a repository) or written up with `sweep --apply --prompts FILE`; `fresh` left
   alone. Answers stay data: `unsure`, note-only and unanswered questions are never filled with the guess.
4. Questions for the owner go on an askwright page with a best guess; never stop to wait.
5. Report: counts per pile, what was marked and the evidence, what was done, the prompts written and where.

Real set names, project names and paths go in the owner's private notes, never in this public repository.
