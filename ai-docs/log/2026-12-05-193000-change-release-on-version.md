## [2026-12-05] change | Every version commit is tagged and released (#138)

Answer `release-tag` on the set `askwright-project-page`: tag and publish after the version commit (the guess was to keep tagging by hand). version.yml now tags its commit and calls release.yml through `workflow_call`, because a tag pushed with GITHUB_TOKEN starts no workflow. In a called workflow `github.ref_name` is the caller's branch, so release.yml takes the tag from `inputs.tag`. 0.51.0 to 0.56.0 were never tagged.

Answer sweep prompt: HANDOFF says finished, so it stopped early after a dry run: 1 set to check (Edu Game System, 5 days, one question asked back), prompt written for a session in that project; 1 dead registry entry moved aside.
