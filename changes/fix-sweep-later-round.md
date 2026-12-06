bump: patch

### C-20261206-12 · 2026-12-06 · Sweep: a later round counts only from the same project
- because: log 2026-12-05-213000 (the misfire seen in passing), confirmed on the 2026-12-06 sweep run
- files: skills/askwright/scripts/ask.py, skills/askwright/references/sweep.md, tests/test_ask.py
- `ask.py sweep` gave a set `later_round` evidence when any newer answered set sat in the same folder. Sets of many
  projects kept in one shared folder made untouched sets look used (check instead of todo). A newer set now counts
  only when its project matches.
