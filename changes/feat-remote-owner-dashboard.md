bump: minor

### C-20261206-7 · 2026-12-06 · The owner's inbox from another device: ask.py dashboard --remote
- because: user request
- files: skills/askwright/scripts/ask.py (Handler.gate, make_dashboard_server, ensure_hub, cmd_dashboard, run_server), skills/askwright/references/remote.md, skills/askwright/SKILL.md, SECURITY.md, README.md, tests/test_ask.py
- Remote mode had no front page: the owner needed a separate link per set. `ask.py dashboard --detach --remote` puts the shared server behind Tailscale Serve for the owner's login only, re-read per request, and that login gets what the owner gets at the computer: the inbox, the project pages, every set under `/s/<key>/`, folder paths and every action. Its answers are marked remote but not held. Anyone else gets 403; per-set remote pages for named people and local requests are unchanged. A remote hub stays remote when a newer script replaces it.
