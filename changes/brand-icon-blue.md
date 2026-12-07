bump: patch

### C-20261206-13 · 2026-12-06 · The home page header icon takes the name's blue
- because: user request (the icon is not a link on the home page, so it should not wear the link teal)
- files: skills/askwright/scripts/page/dashboard.html, skills/askwright/scripts/page/dashboard.css, tests/test_page.py
- The icon beside the menu button on the home page (Sessions, Projects, Unprocessed) is drawn inline and coloured
  from `--brand`, the blue of the "askwright" name, with the cards in `--surface`, in light and dark. The tab
  favicon and the other pages keep the teal icon.
