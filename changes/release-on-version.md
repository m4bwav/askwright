bump: patch

### C-20261205-13 · 2026-12-05 · Every version commit is tagged and released
- because: user request ("tag and publish the release after the merge and the new version tag are added")
- files: .github/workflows/version.yml, .github/workflows/release.yml, AGENTS.md, changes/README.md
- The version workflow now tags the commit it pushes `vX.Y.Z` and calls the release workflow, which checks the tag, runs the tests and publishes the GitHub release with the zip. Pushing a tag by hand still releases.
