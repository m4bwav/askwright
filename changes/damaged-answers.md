bump: patch

### C-20261230-1 · 2026-12-30 · Damaged answers are never replaced by the next one
- because: an `answers.json` that could not be read (cut off by a crash, a stray comma, a byte order mark after an edit) counted as "nothing answered yet". The page showed every question as open, `read` reported no answers, and the next pick saved a file that held only itself. `results.json` of a study set lost its earlier attempts the same way. Found with testwright `badfile` and a search for loaders that take any failure for an empty file
- files: skills/askwright/scripts/ask.py (load_kept, load_answers, load_results, load_events, append_event, study_step, cmd_sweep, /api/set, /api/answer), tests/test_ask.py
- Only a missing file is an empty one. With a damaged one the page and the commands say which file it is, and nothing is written; `sweep` lists that set under check, and `pending` with its session-start line still names it, with the reason. A byte order mark and UTF-16 are read. A line in `events.jsonl` that has no end no longer swallows the next event.
