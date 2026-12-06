# Security policy

## Reporting a problem

Open an issue or a pull request and I'll take a look. A pull request with the fix is the quickest route.

You can also report privately: open the repository's **Security** tab and choose **Report a vulnerability**.

This is a one-person project with no bug bounty and no response deadline. I'll reply when I can and say what I plan to do. Good-faith testing on your own copy is welcome.

## Supported versions

Only the latest release on the default branch gets fixes.

## Scope

The skill's instructions and `ask.py` run on your machine with your agent's permissions. `ask.py serve` runs a small HTTP server on 127.0.0.1 that serves the page, media files from the set folder and the folders the set lists, and an API that writes `answers.json`, `events.jsonl` and image attachments into the set folder. It makes no outbound requests.

Remote mode is off unless a person enables it (`references/remote.md`). The server still binds 127.0.0.1; Tailscale Serve proxies to it. A proxied request must carry the set's remote Host and a `Tailscale-User-Login` on the list, re-read per request, and may only load the set and save answers. The shared server's remote mode (`ask.py dashboard --remote`) admits only the owner's login, re-read per request, to the inbox, the project pages (without folder or file paths) and each set's same short list; it refuses every route that runs a command or opens something on the PC, and answers 403 to anyone else. A named person can fetch any media-type file under the set's media folders by name. Limits that hold if screening fails: no route acts on the PC, picks must match options, closed questions refuse answers, and `read` marks remote text untrusted. Screening is deterministic rules and can be fooled. What an answer may trigger rests on the session's own permissions, which askwright never widens, and on written rules; no hook enforces it, and an agent could run `ask.py release` by itself, though it never sees held text first. A tailnet device whose login is on the list is trusted as that person: revoke it in Tailscale.

In scope:
- any way another web page, another local user's browser tab, or a DNS-rebinding host could read or write a set's answers, or reach the API without the per-run token;
- any path by which a request could read a file outside the set folder and its media roots, or a non-media file inside them (answers.json, server.json);
- an upload that is stored as something other than a PNG, JPEG, GIF or WebP image, or outside `attachments/`;
- text in a question set, an answer or a note that leads the agent to run commands or change its task (prompt injection): the skill tells agents to treat answers as data;
- `ask.py stop` ending a process other than the set's own server.

Out of scope: bugs in the agent tool itself (Claude Code, Copilot, Codex, Cursor) or in the browser; report those to their makers.
