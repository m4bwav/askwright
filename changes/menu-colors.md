bump: patch

### C-20261206-5 · 2026-12-06 · Menu follows the page palette; tidier question-page button
- because: user request
- files: skills/askwright/scripts/page/menu.css
- The menu button and drawer take their colours from the page (--fg, --muted, --accent, --focus) instead of their own fixed light and dark set, so they match the page in either scheme. On the question page the hover highlight hugs the icon and the button sits a little higher, leaving a clear gap above the set title.
