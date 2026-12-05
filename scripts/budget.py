"""Size budget for askwright: what every session loads (the skill description) and what an agent may read.

Run from the repository root: python scripts/budget.py   (red fails; yellow is reported)
Bands: readable markdown under skills/ (evals and fixtures excluded) green to 75 KB, yellow to 125 KB
(51 KB today); SKILL.md body green under 6 KB, yellow to 10 KB;
description green under 175 tokens, yellow to 250.
Install size, tracked repository size and the largest file under skills/ are info rows (scripts are run, not read):
never yellow, red only past an accident ceiling (install 5 MB, repository 20 MB, any file under skills/ 1 MB).
"""

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INSTALLED = ["skills", ".claude-plugin", "README.md", "LICENSE", "SECURITY.md"]


# Size rule (2026-12-05): only text an agent reads counts against the budget. Raw installed size, tracked repository
# size and script size are info rows: printed, never yellow, red only past a ceiling that signals an accident.
READABLE = {".md", ".markdown", ".txt"}
NOT_LOADED = {"evals", "fixtures", "__pycache__"}
CEIL_INSTALLED_KB, CEIL_REPO_KB, CEIL_FILE_KB = 5 * 1024, 20 * 1024, 1024


def skill_files(skills):
    return [p for p in skills.rglob("*") if p.is_file() and "__pycache__" not in p.parts]


def readable_kb(skills):
    """KB of markdown and kb text under skills/ that an agent may read; evals and fixtures excluded."""
    return sum(p.stat().st_size for p in skill_files(skills) if p.suffix.lower() in READABLE
               and not NOT_LOADED & set(p.relative_to(skills).parts)) // 1024


def tracked_kb(root, fallback):
    try:
        out = subprocess.run(["git", "ls-files", "-z"], cwd=root, capture_output=True, check=True).stdout.split(b"\0")
        return sum((root / t.decode()).stat().st_size for t in out if t and (root / t.decode()).exists()) // 1024
    except (OSError, subprocess.CalledProcessError):
        return fallback


def info_row(label, value, ceiling, where=""):
    """A row that is printed but never yellow (green and yellow both show the ceiling); red only above it."""
    return {"measure": label, "value": value, "green": ceiling, "yellow": ceiling,
            "status": "red" if value > ceiling else "info", "worst": where}


def band(v, green, yellow):
    return "green" if v < green else ("yellow" if v <= yellow else "red")


def size(p):
    if p.is_file():
        return p.stat().st_size
    return sum(f.stat().st_size for f in p.rglob("*") if f.is_file() and "__pycache__" not in f.parts)


def main():
    rows = []
    know = readable_kb(ROOT / "skills")
    rows.append(("readable markdown in skills/", "%d KB" % know, "green" if know <= 75 else ("yellow" if know <= 125 else "red")))
    skill = (ROOT / "skills" / "askwright" / "SKILL.md").read_text(encoding="utf-8")
    body = len(skill.split("\n---\n", 1)[-1].encode("utf-8"))
    rows.append(("SKILL.md body (per use)", "%d bytes" % body, band(body, 6 * 1024, 10 * 1024)))
    m = re.search(r'(?m)^description:\s*"?(.*?)"?\s*$', skill)
    tokens = len(m.group(1)) // 4 if m else 0
    rows.append(("description (every session)", "~%d tokens" % tokens, band(tokens, 175, 250)))
    inst = sum(size(ROOT / p) for p in INSTALLED if (ROOT / p).exists()) // 1024
    big = max(skill_files(ROOT / "skills"), key=lambda p: p.stat().st_size)
    info = [info_row("install size", inst, CEIL_INSTALLED_KB), info_row("tracked repository", tracked_kb(ROOT, inst), CEIL_REPO_KB),
            info_row("largest file under skills/", big.stat().st_size // 1024, CEIL_FILE_KB, big.name)]
    rows += [(r["measure"], "%d KB" % r["value"], r["status"]) for r in info]
    for name, val, b in rows:
        print("%-30s %-14s %s" % (name, val, b))
    reds = [r for r in rows if r[2] == "red"]
    if reds:
        print("RED: %s" % ", ".join(r[0] for r in reds))
    return 1 if reds else 0


if __name__ == "__main__":
    sys.exit(main())
