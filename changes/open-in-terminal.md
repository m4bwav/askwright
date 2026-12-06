bump: minor

### C-20261206-5 · 2026-12-06 · Open in Claude CLI, and the allow rules ask.py needs
- because: user request
- files: skills/askwright/scripts/ask.py (open_in_terminal, launch_terminal, agent_state, POST /api/agent/terminal), skills/askwright/scripts/page/app.js, skills/askwright/references/schema.md, README.md, tests/test_ask.py, tests/test_page.py
- The finish screen gets an "Open in Claude CLI" button whenever All done could resume the agent's session: it starts `claude --resume <id>` with the continue prompt in a new terminal window, in the session's folder, and unticks the box. The README now lists the permission rules that let an agent run `ask.py` without a prompt each time (wildcards, since an installed plugin's path carries its version; a separate PowerShell rule) and what to know about continuing the agent.
