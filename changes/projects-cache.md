bump: minor

### C-20261208-2 · 2026-12-08 · Projects show at once from this browser's copy
- because: user request (projects take too long to load and rarely change)
- files: skills/askwright/scripts/page/menu.js, skills/askwright/scripts/page/dashboard.js, tests/test_page.py
- The menu keeps the last `/api/projects` list in localStorage (`askwright-projects`). The side menu's Projects section and the Projects tab on /sessions draw from it at once, then ask the server (each menu open, each dashboard poll) and redraw, and store the list again, only when it differs; other open tabs follow through the storage event. The Projects tab now reads `/api/projects` instead of counting the sessions list, so it no longer waits for `/api/sessions`, and its "Last worked on" includes changes to the project record itself.
