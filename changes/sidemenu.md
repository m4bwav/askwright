bump: minor

### C-20261206-1 · 2026-12-06 · Side menu behind a hamburger button on every page
- because: user request
- files: skills/askwright/scripts/page/menu.js, skills/askwright/scripts/page/menu.css, skills/askwright/scripts/page/index.html, skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/project.html, skills/askwright/scripts/page/app.js, skills/askwright/scripts/page/dashboard.js, skills/askwright/scripts/ask.py, tests/test_ask.py, tests/test_page.py
- The question set, All sessions and project pages get a menu button that opens a drawer in three parts. Go to: All sessions, Projects, Unprocessed answers, the set's project, All questions and Keys on a set, the README and wiki. Tools: the other tools' pages that exist on this computer (steerwright, its inbox, chainwright, grindwright, repo traffic), from the new `GET /api/menu`. Recent: the last 10 question sets this browser opened, kept in localStorage only.
- Esc or the shade closes it and focus returns to the button; single-key shortcuts pause while it is open. A remote visitor sees only the set's own actions and the help links. The dashboard now follows `#projects` and `#unconsumed` when the hash changes on the page.
