bump: minor

### C-20261222-1 · 2026-12-22 · Lint refuses a listen question with nothing to play
- because: user request (a 13-question listening set linked to wiki pages and carried no media, so no question had a player; L-031)
- files: skills/askwright/scripts/ask.py (NEEDS_PLAYER_RE, has_player, lint_set), skills/askwright/references/writing-questions.md (Parked checks), LEARNINGS.md, tests/test_ask.py
- An open question whose text or `look_for` asks the person to listen now needs audio or video in its media, an option, its one-pager or a tab; otherwise lint fails with `no-player`. A link to a page with players does not count. A question about a build, or with a `path` ref to a program the person runs, is exempt.
