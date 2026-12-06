bump: minor

### C-20261205-7 · 2026-12-05 · Question page: the askwright icon beside the project name links to all sessions
- because: user request (the link to all sessions belongs beside the project name, not in the top bar's button list)
- files: skills/askwright/scripts/page/index.html, page/app.css, tests/test_page.py (ListenPageTests)
- The All sessions button leaves the top bar and the More menu. The askwright icon (`/favicon.svg`) right of the project name links to all sessions; screen readers hear "All sessions". Remote pages still hide it.
