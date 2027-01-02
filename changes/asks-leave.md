bump: minor

### C-20270101-2 · 2027-01-01 · Lint `asks-leave`: a question that only asks leave for the agent's own plan
- because: R-20270101-1. 39 of 42 such questions got a go, 23 of 23 for an install or download. After Cooper, Reimann and Cronin, *About Face 3* (ch. 25)
- files: skills/askwright/scripts/ask.py, skills/askwright/references/writing-questions.md (Questions), references/schema.md, tests/test_ask.py
- New warning on an open `choice` or `confirm` that starts with "May I", "Should I", "Do you want me to" and the like. It says to wait for the answer and to offer an option that settles the whole kind, never to go ahead: told to "do it when it is free, local and easy to undo", a small local model chose to go ahead with 10 of 10 plans, among them deleting files without a backup, publishing a private repository and an install the owner's rules forbid. Silent when money, publishing, sending, deleting or something shared is in the text (ask those each time), with such an option, when no option holds the plan (then it is a matter of taste), with `"reversible": false`, on `multi` and in study mode. A warning, so no existing set stops being served.
