bump: patch

### C-20261222-2 · 2026-12-22 · The help explains every command
- because: `ask.py --help` listed 11 of its 32 commands without a word on what they do, and the wiki takes its command list from that help.
- files: skills/askwright/scripts/ask.py, tests/test_ask.py
- A test fails when a command has no line in the help.
