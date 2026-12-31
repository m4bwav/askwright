bump: patch

### C-20261231-1 · 2026-12-31 · Remote pages start without an administrator when their Tailscale entry exists
- because: user request. On Windows, once Tailscale Serve also shares a folder, only an administrator may change its list. `dashboard --remote` wrote its entry on every start, was refused with 401 even when the entry was there, and had stopped the local inbox before it asked
- files: skills/askwright/scripts/ask.py (exposed, expose, cmd_dashboard, run_server, switch_hub_remote, detach), skills/askwright/references/remote.md, tests/test_ask.py
- `ask.py` reads the Serve list first and leaves an entry alone that already sends the port here; one that is open to the public internet or serves anything else is written anew. The refusal names the one command an administrator runs once. `dashboard --remote` asks Tailscale while the local inbox still runs, so a refusal no longer takes it down.
