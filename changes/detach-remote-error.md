bump: patch

### C-20261230-2 · 2026-12-30 · A detached start says why the server did not come up
- because: issue 156. With HTTPS certificates off in the tailnet, `serve --detach --remote` answered "the server did not report ready in 30 s". `tailscale serve` waits for a person then, and its own limit was also 30 s, so the caller always gave up first and the link stood only in `server.log`
- files: skills/askwright/scripts/ask.py (tailscale, detach, log_since, refusal_in), tests/test_ask.py
- `ask.py` stops waiting as soon as Tailscale prints its link, so the command and the Settings page show it within seconds. `serve --detach` and `dashboard --detach` print the server's own error instead of "the server exited", wait longer than Tailscale's limit in remote mode, and show the end of the log when time runs out. Lines of earlier runs in `server.log` are left out. The link shown is the login.tailscale.com one, also when the message names another address first or ends without a line end. `remote --enable` works as the first command on a computer, before the state folder exists.
