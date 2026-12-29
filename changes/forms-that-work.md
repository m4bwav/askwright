bump: minor

### C-20261229-1 · 2026-12-29 · Lint asks for a "none of these" option on checkbox questions
- because: R-20261229-1. A page left unchecked counts as unanswered, so people wrote "none yet" and "all good for now" under Something else.
- files: skills/askwright/scripts/ask.py (NONE_OPTION, lint_set), skills/askwright/references/writing-questions.md (the check, point 10; Options), skills/askwright/references/schema.md (Kinds), tests/test_ask.py, tests/fixtures/good/questions.json
- New warning `no-none` on an open `multi` question whose options hold no "None ...", "Neither", "No, ...", "Not now" or "Keep all ...". Follow-ups with `show_if` are left out: something applies there already. It is a warning, so nothing that was served before is refused. On the open checkbox questions of one machine it fired on 16; read by eye, none was a possible answer in 14.
- Point 10 of the check now covers errands: a question about something the agent could do or look up itself does not go on a page.
