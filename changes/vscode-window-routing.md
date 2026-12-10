bump: patch

### C-20261209-1 · 2026-12-09 · Open in VS Code goes to the window that holds the session
- because: user request (the button often opened the wrong project)
- files: skills/askwright/scripts/ask.py (vscode_windows, vscode_window, open_in_vscode), tests/test_ask.py, ai-docs/decisions/2026-12-05-continue-with-agent.md
- The link went to whichever VS Code window was last in front, and `code <folder>` from the server often failed to bring the session's window forward, so another project's window took the link. askwright now reads `code --status`, finds the window by the session's own process (under that window's extension host), else by other sessions running in its folder, else by the one window titled with the folder's name, and adds `windowId=<n>` to the link, which VS Code routes to that window and brings to the front. When no window is found, or the id would also match a longer one, the old folder-first route stays.
