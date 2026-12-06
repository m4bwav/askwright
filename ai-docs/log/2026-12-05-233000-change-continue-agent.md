## [2026-12-05] change | "Continue with agent": All done resumes the session that asked

- What: `new` records `agent_session`; the finish screen's "Continue with agent" box (ticked when reachable, disabled with the reason otherwise); All done leaves the set to a running wait or runs `claude --bg --resume`. Unticked, a waiting agent's claim says `person-continues`.
- Decision and verified Claude Code facts: [../decisions/2026-12-05-continue-with-agent.md](../decisions/2026-12-05-continue-with-agent.md).
- Verified: test_ask.py (232, 13 of them new), test_page.py (84, 3 new), and a real end-to-end resume over three rounds with a throwaway session. test_visual.py has 2 errors that main has too.
