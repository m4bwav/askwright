bump: minor

### C-20261205-6 · 2026-12-05 · The askwright icon: a stack of question cards
- because: user request (an icon for askwright in place of "All sessions" in the breadcrumb; picked from three options on an askwright set; the favicon changes with it)
- files: skills/askwright/scripts/page/favicon.svg, page/project.html, page/dashboard.css, skills/askwright/scripts/ask.py (icon_png), tests/test_ask.py (ShortcutTests), tests/test_page.py (DashboardPageTests)
- The askwright icon is a teal rounded square holding a stack of three cards, the front one with a question mark. It is the question page's favicon (and `/favicon.ico`), the first step of the project page breadcrumb (a link to all sessions, named "All sessions" for screen readers), and the desktop shortcut's icon: `icon_png` draws the same shapes with the standard library, 4 x 4 samples per pixel.
