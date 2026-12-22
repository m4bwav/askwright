## [2026-12-22] change | Lint refuses a listen question with nothing to play

A 13-question listening set only linked to wiki pages with players: no `media`, empty `media_roots`, and lint passed it. The page can only play what is listed, so it showed no audio player. The clips were on disk beside the wiki.

- New lint error `no-player` (ask.py: `NEEDS_PLAYER_RE`, `has_player`). An error rather than a warning, because the page is useless for such a question.
- Exempt: a `path` ref or the word "build" (a sound heard in a program the person runs), study sets, closed questions.
- Checked over 344 real questions: it fires on the 12 broken ones and no other.
- Learned: L-031 `listen-needs-player`. For a loop, list a clip that plays it twice so the seam can be heard.
