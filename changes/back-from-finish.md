bump: patch

### C-20261206-7 · 2026-12-06 · Back from the end goes to a missed question, else the last one seen
- because: user request
- files: skills/askwright/scripts/page/app.js, tests/test_page.py
- Back on the finish screen skipped the last question seen and opened the one before it. It now opens the first
  question still unanswered, or the last one seen when all are answered, and from there retraces the questions in the
  order they were seen. Back from the list of all questions returns to the last one seen.
