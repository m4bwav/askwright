# Change files

A pull request that changes the plugin adds one file here instead of editing the version or the top of
CHANGELOG.md. Name it after the branch (`changes/project-tabs.md`). The first line is the size of the change, then a
blank line, then the CHANGELOG entry:

```
bump: minor

### C-YYYYMMDD-n · date · one-line summary
- because: user request
- files: skills/askwright/scripts/page/project.js
- What changed, in a sentence or two.
```

- `patch`: a fix, or docs and tooling only.
- `minor`: something new a person or agent can see or use.
- `major`: something that stops working the old way.

On every push to main, the `version` workflow runs `python scripts/bump.py --release`. That takes the largest bump
waiting here, sets the next version in `.claude-plugin/plugin.json` and `ask.py`, puts every entry under the new
heading in CHANGELOG.md, deletes the files and pushes one commit to main. It then tags that commit `vX.Y.Z` and
runs the `release` workflow, which publishes the GitHub release with the zip. Each pull request writes its own file, so
two of them never edit the same lines. `python scripts/bump.py` (no argument) checks the files; CI runs it on every
pull request.
