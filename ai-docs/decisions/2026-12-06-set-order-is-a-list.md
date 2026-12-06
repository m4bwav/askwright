---
kind: decision
title: A set's questions are a list (Next and Back follow its order)
date: 2026-12-06
status: active
tags: [page, navigation, order, owner-ruling]
summary: "Next and Back step through a set's shown questions in file order, answered included; Skip answered is opt-in and never wraps; replaces 'answered questions leave the line'"
---

# A set's questions are a list

The owner reported that going back in a question set gave a different order. The page had treated the questions as
an unordered pool: Next skipped answered questions and wrapped round to earlier unanswered ones, and Back popped a
visit history. After Back to question 1, Next jumped past answered questions 2 and 3, and Back after a wrap went
forwards in the file. The owner's ruling (askwright set on PR 153): "the order of the questions in a set being
treated like a set instead of a list".

- **Next and Back step through `shown()` in file order**, answered questions included; they open read-only until
  Change. Next on the last question opens Check your answers; Back on the first is disabled. No visit history.
- **Skip answered** (the old Show answered chip, inverted, off by default) makes both directions pass over answered
  questions, still in order and never wrapping. Kept so a long, mostly answered set can still be cleared quickly;
  whether to keep it at all is asked on the same set.
- Opening a set still lands on the first unanswered question, and a follow-up appears in its place in the file once
  its trigger is picked.
- A first reading of the report (PR 153's first commits) kept the order of the set lists on the dashboard and
  project page instead; the owner said that was not the problem, and it was taken out.
