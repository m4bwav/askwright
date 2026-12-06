bump: patch

### C-20261205-10 · 2026-12-05 · The sessions and project tabs show the card icon too
- because: user request (the new icon showed only on question pages)
- files: skills/askwright/scripts/page/favicon-sessions.svg, skills/askwright/scripts/page/favicon-project.svg, tests/test_ask.py
- The sessions and project pages had their own tab icons (a green list, a purple folder), so the card stack from 0.56.0 appeared only on question pages. Both now show the card stack, each on its old colour so the three kinds of tab stay told apart.
