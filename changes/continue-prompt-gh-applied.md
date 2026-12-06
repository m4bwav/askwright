bump: patch

### C-20261205-11 · 2026-12-05 · The continue prompt of a GitHub set says to run gh-applied
- because: user request (a pull request stayed a draft after its answers were applied)
- files: skills/askwright/scripts/ask.py (continue_prompt), tests/test_ask.py
- A set posted with `gh-post` holds its pull request as a draft until `ask.py gh-applied` reports the answers applied, but the continue prompt the page copies listed read, close, add and consume and never gh-applied, so an agent that followed it left the pull request a draft. The prompt now ends with the gh-applied step whenever the set has a GitHub thread, for a set's own continue prompt too.
