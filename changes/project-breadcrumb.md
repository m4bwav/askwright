bump: patch

### C-20261205-5 · 2026-12-05 · Project page breadcrumb ends with the project's own name
- because: user request (on the Arvum Electrum page the breadcrumb read "Projects grindwright", as if another project were open)
- files: skills/askwright/scripts/page/project.html, page/project.js, page/dashboard.css, tests/test_page.py (DashboardPageTests)
- The "grindwright" in the breadcrumb was this project's link to its own grind board (`/grind/<slug>/`), placed right after Projects and unstyled, so on projects with grind state it read as a breadcrumb step naming another project. The breadcrumb is now All sessions / Projects / <name>. The grind board link is gone: the Grind board section already shows the project's board, and the mounted grind page showed grindwright's empty "Grind status" shell with no project name. steerwright's link sits on the Project label line, as on the sessions page.
