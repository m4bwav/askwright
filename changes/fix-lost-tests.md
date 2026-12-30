bump: patch

### C-20261229-2 · 2026-12-29 · On a phone the volume slider no longer covers the counter
- because: `tests/test_visual.py` was never run by CI, and two of its checks were red
- files: skills/askwright/scripts/page/app.css, skills/askwright/scripts/page/app.js, tests/test_visual.py, .github/workflows/tests.yml
- With a clip on screen the top bar was too wide for a phone: the mute button lay over "1 / 7", and at 340 pixels the More button left the page. The slider is gone below 480 pixels; the mute button stays.
- Between 640 and 770 pixels (a tablet, half a screen) one answer was enough to push the title out, lay the counter over the menu button and make the page scroll sideways. "Show answered" now goes into the More menu below 896 pixels, and the slider gives way up to 768.
- On a desktop the title had 44 pixels left beside a full bar, on a screen of any width. The second pill of a question says "22 left" without "12 done": "Show answered (12)" stands beside it, and its tooltip still has both.
- The visual checks forget the answers between two widths. Before, each round answered one question more, and the fourth opened at a question without options and waited for one. CI runs them beside the page tests.
