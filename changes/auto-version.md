bump: patch

### C-20261205-9 · 2026-12-05 · The version is set on merge, from change files
- because: user request (every pull request bumped the version and wrote at the top of CHANGELOG.md, so each merge put every other open pull request in conflict)
- files: scripts/bump.py (--release), .github/workflows/version.yml, .github/workflows/tests.yml, changes/README.md, AGENTS.md (Versions), tests/test_bump.py
- A pull request adds `changes/<name>.md` (`bump: patch|minor|major`, then its CHANGELOG entry) and leaves the version alone. On every push to main the version workflow folds the waiting files into CHANGELOG.md under the next version, sets it in plugin.json and ask.py, and pushes one commit. CI checks the files on every pull request.
