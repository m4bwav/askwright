bump: minor

### C-20261206-6 · 2026-12-06 · Set lists keep the order you saw
- because: user request ("when you go back it doesn't go in the same order")
- files: skills/askwright/scripts/page/pager.js, skills/askwright/scripts/page/dashboard.js, skills/askwright/scripts/page/project.js, tests/test_page.py
- The All sessions table and a project's question sets keep the order the tab first showed them, so answering a set no longer moves it to the top when you come back or the list refreshes. New sets go where the sort puts them among the ones already shown; pressing a column header sorts afresh, and a new tab starts from the sort. Remembered per tab in sessionStorage (`askKeepOrder` in pager.js).
