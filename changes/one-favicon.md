bump: patch

### C-20261206-8 · 2026-12-06 · Every page has the one teal tab icon
- because: user request ("They should all have the standard teal color")
- files: skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/project.html, skills/askwright/scripts/ask.py, tests/test_ask.py
- The sessions and project pages had the card stack on green and purple. They now use the same teal favicon.svg as
  the question pages; favicon-sessions.svg and favicon-project.svg are gone.
