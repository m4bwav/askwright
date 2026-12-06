"""scripts/bump.py: change files in changes/ fold into CHANGELOG.md under the next version (the version workflow)."""
import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import bump  # noqa: E402

LOG = """# Changelog

Intro.

## Unreleased

## 0.53.0

### C-1 · 2026-12-01 · Older entry
- because: user request
"""


class BumpTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        d = Path(self.tmp.name)
        (d / "plugin.json").write_text('{\n  "name": "askwright",\n  "version": "0.53.0"\n}\n', encoding="utf-8")
        (d / "ask.py").write_text('X = 1\nVERSION = "0.53.0"\n', encoding="utf-8")
        (d / "CHANGELOG.md").write_text(LOG, encoding="utf-8")
        (d / "changes").mkdir()
        (d / "changes" / "README.md").write_text("How to write a change file.\n", encoding="utf-8")
        self.d = d
        self.saved = (bump.MANIFEST, bump.ASK, bump.CHANGELOG, bump.CHANGES)
        bump.MANIFEST, bump.ASK, bump.CHANGELOG, bump.CHANGES = d / "plugin.json", d / "ask.py", d / "CHANGELOG.md", d / "changes"

    def tearDown(self):
        bump.MANIFEST, bump.ASK, bump.CHANGELOG, bump.CHANGES = self.saved
        self.tmp.cleanup()

    def change(self, name, level, title):
        (self.d / "changes" / name).write_text(
            f"bump: {level}\n\n### C-x · 2026-12-05 · {title}\n- because: user request\n", encoding="utf-8")

    def run_bump(self, *args):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = bump.main(list(args))
        return code, out.getvalue(), err.getvalue()

    def test_release_takes_the_largest_bump_and_folds_every_entry(self):
        self.change("a-fix.md", "patch", "A fix")
        self.change("b-feature.md", "minor", "A feature")
        code, out, _ = self.run_bump("--release")
        self.assertEqual((code, out), (0, "version=0.54.0\n"))
        self.assertIn('"version": "0.54.0"', (self.d / "plugin.json").read_text(encoding="utf-8"))
        self.assertIn('VERSION = "0.54.0"', (self.d / "ask.py").read_text(encoding="utf-8"))
        log = (self.d / "CHANGELOG.md").read_text(encoding="utf-8")
        self.assertIn("## Unreleased\n\n## 0.54.0\n\n### C-x · 2026-12-05 · A fix\n- because: user request\n\n"
                      "### C-x · 2026-12-05 · A feature\n- because: user request\n\n## 0.53.0\n", log)
        self.assertEqual(sorted(p.name for p in (self.d / "changes").iterdir()), ["README.md"])

    def test_patch_and_major(self):
        self.change("fix.md", "patch", "A fix")
        self.assertEqual(self.run_bump("--release")[1], "version=0.53.1\n")
        self.change("big.md", "major", "Breaking")
        self.change("fix2.md", "patch", "Another fix")
        self.assertEqual(self.run_bump("--release")[1], "version=1.0.0\n")

    def test_nothing_waiting_changes_nothing_and_a_second_run_is_quiet(self):
        before = (self.d / "CHANGELOG.md").read_text(encoding="utf-8")
        self.assertEqual(self.run_bump("--release")[:2], (0, ""))
        self.assertEqual((self.d / "CHANGELOG.md").read_text(encoding="utf-8"), before)
        self.change("fix.md", "patch", "A fix")
        self.run_bump("--release")
        after = (self.d / "CHANGELOG.md").read_text(encoding="utf-8")
        self.assertEqual(self.run_bump("--release")[:2], (0, ""))
        self.assertEqual((self.d / "CHANGELOG.md").read_text(encoding="utf-8"), after)

    def test_a_malformed_change_file_fails_the_check_and_blocks_the_release(self):
        (self.d / "changes" / "bad.md").write_text("### C-x · no bump line\n", encoding="utf-8")
        code, out, _ = self.run_bump()
        self.assertEqual(code, 1)
        self.assertIn("bad.md", out)
        before = (self.d / "CHANGELOG.md").read_text(encoding="utf-8")
        self.assertEqual(self.run_bump("--release")[0], 1)
        self.assertEqual((self.d / "CHANGELOG.md").read_text(encoding="utf-8"), before)
        self.assertTrue((self.d / "changes" / "bad.md").exists())

    def test_check_passes_with_good_files_and_a_set_version_still_works(self):
        self.change("fix.md", "patch", "A fix")
        self.assertEqual(self.run_bump()[0], 0)
        self.assertEqual(self.run_bump("0.60.0")[0], 0)
        self.assertIn("## Unreleased\n\n## 0.60.0\n\n## 0.53.0", (self.d / "CHANGELOG.md").read_text(encoding="utf-8"))
        self.assertEqual(self.run_bump("--bogus")[0], 2)


if __name__ == "__main__":
    unittest.main()
