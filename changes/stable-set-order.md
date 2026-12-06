bump: minor

### C-20261206-6 · 2026-12-06 · Next and Back follow the set's order
- because: user request ("the order of the questions in a set being treated like a set instead of a list")
- files: skills/askwright/scripts/page/app.js, skills/askwright/scripts/page/index.html, README.md, tests/test_page.py
- A set is now a list: Next and Back step through the shown questions in the set's own order, answered ones included (read-only until Change), and Next on the last one opens Check your answers. Before, Next skipped answered questions and wrapped round to earlier ones while Back retraced the visit history, so going back and forth gave a different order each time.
- The Show answered chip becomes Skip answered (off by default): Next and Back then pass over answered questions, still in order and without wrapping.
