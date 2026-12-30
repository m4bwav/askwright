bump: patch

### C-20261229-2 · 2026-12-29 · On a phone the volume slider no longer covers the counter
- because: `tests/test_visual.py` was never run by CI, and two of its checks were red
- files: skills/askwright/scripts/page/app.css, tests/test_visual.py, .github/workflows/tests.yml
- With a clip on screen the top bar was too wide for a phone: the mute button lay over "1 / 7", and at 340 pixels the More button left the page. The slider is shorter below 640 pixels and gone below 384; the mute button stays.
- The visual checks forget the answers between two widths. Before, each round answered one question more, and the fourth opened at a question without options and waited for one. CI runs them beside the page tests.
