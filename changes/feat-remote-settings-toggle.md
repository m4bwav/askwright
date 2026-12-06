bump: minor

### C-20261206-8 · 2026-12-06 · Settings page with a Remote access switch
- because: user request
- files: skills/askwright/scripts/ask.py (enable_remote, disable_remote, remote_record, remote_status, switch_hub_remote, GET and POST /api/remote, GET /settings, menu_tools), skills/askwright/scripts/page/settings.html, skills/askwright/scripts/page/settings.js, skills/askwright/scripts/page/menu.js, skills/askwright/references/remote.md, tests/test_ask.py, tests/test_page.py
- The inbox's side menu gets a Settings link to a page with a Remote access switch that shows this computer's Tailscale name, the owner's login and the remote address. On turns the opt-in on (as `ask.py remote --enable`, reusing the recorded names) and puts the running inbox behind Tailscale Serve; off turns it off (as `--disable`) and removes the entry. Switching off from another device asks first, since that device loses the inbox at once. Off and on keep the people on the list, from the page and from `ask.py remote --disable` then `--enable` (which used to drop them, and a second `--disable` dropped the names too); the page names them. A turn-on that Tailscale refuses leaves remote mode off.
