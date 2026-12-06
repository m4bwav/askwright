---
kind: decision
title: Set lists keep the order the tab showed
date: 2026-12-06
status: active
tags: [dashboard, project-page, sort, order]
summary: "why the All sessions table and a project's sets keep their shown order per tab (sessionStorage), where new sets go, and what resets it"
---

# Set lists keep the order the tab showed

The owner reported that going back to a list of question sets showed them in a different order. Both lists sort by
when a set was last worked on (the dashboard's default "Last updated" descending, the project page's server order),
so answering a set moved it to the top between visits and on every poll.

- **The shown order is kept, the sort is not changed.** "Last updated, newest first" stays the default (an earlier
  owner request, C-20261031-3). `askKeepOrder` in pager.js remembers the ids in the order shown and reapplies it.
- **Per tab, in sessionStorage.** Back, reload and polls keep the order; a new tab starts from the sort. localStorage
  would freeze the order for good, which would hide that the sort exists.
- **New sets go where the sort puts them among the ones already shown**: in front of the first already-shown set
  that follows them in sorted order, else last. With the default sort that is the top.
- **Pressing a column header sorts afresh** (`askForgetOrder`), since that is a request for a new order.
- The dashboard orders the full list before its filters, so changing a filter or view keeps positions too.
- Within one set nothing changed: answered questions leave the line by design (README), and Back follows history.
