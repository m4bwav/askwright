bump: minor

### C-20270101-2 · 2027-01-01 · Lint `asks-leave`: a question that only asks leave for the agent's own plan
- because: R-20270101-1. 39 of 42 such questions got a go, 23 of 23 for an install or download. After Cooper, Reimann and Cronin, *About Face 3* (ch. 25)
- files: skills/askwright/scripts/ask.py, skills/askwright/references/writing-questions.md (Questions), references/schema.md, tests/test_ask.py
- New warning on an open `choice` or `confirm` that starts with "May I", "Should I", "Do you want me to" and the like. Do it and say so when it is free, local, easy to undo and not against a rule; else offer an option that settles the whole kind. Silent with such an option, when no option holds the plan (then it is a matter of taste), with `"reversible": false`, on `multi` and in study mode. A warning, so no existing set stops being served.
