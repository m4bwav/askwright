## [2026-12-11] change | A question changed after it was answered is asked again

Owner request. Three answered questions were replaced with `add --replace`; the set page still showed the old answers as answers, counted every question answered, and All done sent the agent back with nothing new. `status` and `read` already flagged such answers stale, but `status` also listed them under `answered` and app.js never read `q_rev`.

Calls made:
- One rule on both sides: `is_stale` in ask.py and `isStale` in app.js. An answer is stale when it holds anything (pick, text, note, attachment) and its `q_rev` is not the question's `rev`. It is stale whatever kind the question now has, because a replacement can change the kind.
- Stale is exclusive: `status` puts the question in `stale` and no other list, `read` gives the state `stale`, a stale trigger leaves its `show_if` follow-ups waiting, and `inline` asks the question again. Stale wins over held, since releasing a held answer to an older version would still answer nothing.
- The page moves a stale answer out of `S.answers` into `S.earlier` on load, so every existing check (progress, the line, All done, follow-ups) sees an unanswered question and no code path can preselect it. `S.stale` holds the question until a new answer is saved; the earlier answer stays on screen for the rest of that visit so it can be read while answering.
- Every `--replace` makes the answer stale; the CLI has no way to say a change was wording only. `cmd_add` keeps the replaced version's option labels in `prev` (`{rev, labels}`), only for the version the stored answer was given to, because the replacement may rename or drop options and the earlier pick must read as it did when it was picked.
- All done is still allowed with a changed question left (it stops being the main button, and the screen names the questions), the same as it is with unanswered ones.

Learned: SKILL.md's body sat 4 bytes under the 10 KB budget ceiling; any added word turns `scripts/budget.py` red. It is now exactly at 10,240 bytes.
