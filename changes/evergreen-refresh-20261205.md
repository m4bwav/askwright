bump: patch

### C-20261205-20 · 2026-12-05 · README names Plannotator's Inbox as the nearest other tool
- because: R-20261205-1
- files: README.md (Other tools), RESEARCH.md (Current understanding, Open questions, Search plan)
- A new "Other tools" section names Plannotator's Inbox, which since October 2026 does most of what askwright does, and says where askwright differs: the hidden guess, stable answer ids, comparison kinds, lint, study mode, the API token and no usage reporting. RESEARCH.md's Current understanding is corrected to match (Claude Code answers MCP elicitation; MCP Apps run in Cursor).

### C-20261205-21 · 2026-12-05 · Page tests run axe-core 4.14.1
- because: R-20261205-7
- files: tests/vendor/axe.min.js
- The vendored axe-core goes from 4.10.2 to 4.14.1, which checks that a control's accessible name contains its visible text (WCAG 2.5.3) and reworks contrast and target-size checks for positioned elements.
