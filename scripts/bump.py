"""The plugin's version, set in one step everywhere it lives.

    python scripts/bump.py              check: the copies agree and every file in changes/ is well formed (exit 1 if not)
    python scripts/bump.py --release    fold changes/*.md into CHANGELOG.md under the next version (the version workflow
                                        runs this on every push to main); prints version=X.Y.Z, or nothing when
                                        changes/ is empty
    python scripts/bump.py X.Y.Z        set a version by hand: plugin.json, VERSION in ask.py, a CHANGELOG heading

A pull request never edits the version. It adds one file, changes/<any-name>.md: the first line is
"bump: patch", "bump: minor" or "bump: major", then a blank line, then its CHANGELOG entry. Each pull request writes
its own file, so two of them never edit the same lines. The largest bump waiting decides the next version.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / ".claude-plugin" / "plugin.json"
ASK = ROOT / "skills" / "askwright" / "scripts" / "ask.py"
CHANGELOG = ROOT / "CHANGELOG.md"
CHANGES = ROOT / "changes"
ASK_RE = re.compile(r'^VERSION = "([^"]+)"', re.M)
BUMP_RE = re.compile(r"bump: (major|minor|patch)\n\n(### .+)", re.S)
LEVELS = ("patch", "minor", "major")


def read(path):
    return path.read_text(encoding="utf-8")


def write(path, text):
    path.write_bytes(text.encode("utf-8"))


def current():
    return json.loads(read(MANIFEST))["version"], ASK_RE.search(read(ASK)).group(1)


def fragments():
    """[(path, level, entry)] for every change file, and a list of problems with the malformed ones."""
    found, problems = [], []
    for path in sorted(CHANGES.glob("*.md")) if CHANGES.is_dir() else []:
        if path.name.lower() == "readme.md":
            continue
        text = read(path).replace("\r\n", "\n")
        m = BUMP_RE.fullmatch(text.strip() + "\n")
        if not m:
            problems.append(f"{path.name}: first line must be 'bump: patch|minor|major', then a blank line, "
                            "then a CHANGELOG entry starting '### '")
            continue
        found.append((path, m.group(1), m.group(2).rstrip("\n")))
    return found, problems


def next_version(version, level):
    major, minor, patch = (int(n) for n in version.split("."))
    if level == "major":
        return f"{major + 1}.0.0"
    if level == "minor":
        return f"{major}.{minor + 1}.0"
    return f"{major}.{minor}.{patch + 1}"


def set_version(new, entries=()):
    """Write the version to plugin.json and ask.py, open its CHANGELOG heading, and put the entries under it."""
    text = read(MANIFEST)
    write(MANIFEST, re.sub(r'("version":\s*")[^"]+(")', rf"\g<1>{new}\g<2>", text, count=1))
    write(ASK, ASK_RE.sub(f'VERSION = "{new}"', read(ASK), count=1))
    log = read(CHANGELOG)
    heading = f"## {new}\n\n"
    if f"\n{heading}" not in log:
        log = log.replace("## Unreleased\n\n", f"## Unreleased\n\n{heading}", 1)
    if entries:
        log = log.replace(f"\n{heading}", f"\n{heading}" + "".join(e + "\n\n" for e in entries), 1)
    write(CHANGELOG, log)


def main(argv):
    if not argv:
        manifest, ask = current()
        _, problems = fragments()
        if manifest != ask:
            problems.insert(0, f"version mismatch: plugin.json {manifest}, ask.py {ask}")
        for p in problems:
            print(p)
        if problems:
            return 1
        print(f"versions agree: {manifest}")
        return 0
    if argv == ["--release"]:
        found, problems = fragments()
        if problems:
            for p in problems:
                print(p, file=sys.stderr)
            return 1
        if not found:
            print("changes/ is empty: nothing to release", file=sys.stderr)
            return 0
        level = max((lv for _, lv, _ in found), key=LEVELS.index)
        new = next_version(current()[0], level)
        set_version(new, [e for _, _, e in found])
        for path, _, _ in found:
            path.unlink()
        print(f"released {new} ({level}) from {len(found)} change file(s)", file=sys.stderr)
        print(f"version={new}")
        return 0
    new = argv[0]
    if len(argv) != 1 or not re.fullmatch(r"\d+\.\d+\.\d+", new):
        print("usage: bump.py [--release | X.Y.Z]")
        return 2
    set_version(new)
    print(f"bumped to {new}: plugin.json, ask.py, CHANGELOG.md heading")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
