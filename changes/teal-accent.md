bump: minor

### C-20261205-12 · 2026-12-05 · Links and buttons follow the askwright icon's teal; every page colour is a CSS variable
- because: user request
- files: skills/askwright/scripts/page/dashboard.css, skills/askwright/scripts/page/app.css, tests/test_ask.py, tests/test_page.py
- Links, primary buttons, pressed toggles, the selected tab and the picked option use teal (#1a7070 light, #7fd1cf dark) instead of blue. dashboard.css had every colour written out, with seven dark-scheme blocks overriding rules one by one; it now sets its colours once as variables on :root for light and once for dark. app.css's last literal colours (shadows, the video backdrop, the paint checkerboard and cursor) are variables too, and the paint status no longer falls back from an undefined --warn. A test keeps literal colours out of both stylesheets' rules.
