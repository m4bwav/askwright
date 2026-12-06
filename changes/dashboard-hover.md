bump: patch

### C-20261205-14 · 2026-12-05 · Sessions page hover: only the words underline, and Unprocessed rows fill edge to edge
- because: user request
- files: skills/askwright/scripts/page/dashboard.css, skills/askwright/scripts/page/dashboard.js, tests/test_page.py
- A set's expand button and the column sort buttons underlined their chevron or arrow along with the title on hover; now only the words underline. On the Unprocessed tab the action cell was itself a flex box, so it stopped being a table cell and left a white strip in a hovered row; the buttons now sit in a box inside an ordinary cell.
