#!/usr/bin/env python3
"""Stops a publish when a file holds private data, a leftover, or a link that goes nowhere.

Run it from the top of the repo:  python tools/safety_check.py
The private data rules are the same ones the cashio.us site uses.
"""

import json
import math
import os
import subprocess
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEXT = {".html", ".js", ".cjs", ".json", ".md", ".txt", ".py", ".yml", ".xml", ".css", ".svg", ".webmanifest"}
ALLOWED_EMAIL = {"cashio.us", "users.noreply.github.com"}
RULES = {
    "private network address": r"\b(?:10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})\b",
    "private key": r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
    "access token": r"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|AIza[A-Za-z0-9_-]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}|sk-[A-Za-z0-9_-]{16,})\b",
    "path from a private computer": r"(?:[A-Za-z]:\\Users\\|/home/[a-z]+/|/Users/[A-Za-z]+/)",
}
EMAIL = re.compile(r"\b[A-Z0-9._%+-]+@([A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,6})\b", re.I)
LINK = re.compile(r"[\"'(](/atlas/[A-Za-z0-9@._/-]*)")
SHEETS = 114
# Published length, height and span in metres. Allow for fittings on the
# simplified meshes. X-04 is specifically the landing pose (see docs).
REFERENCE = {"a-01": (18.923, 5.08, 13.5636), "p-17": (20.3, 5, 13.4),
             "x-04": (8.9154, 2.8956, 4.5466)}


def check_study(sheets, faults):
    """Check references, dimensions and triangle ranges before publishing."""
    for rel in ("tools/boot.py", "rollout.js", "tools/register_index.py", "tools/check_wide.cjs", "study/register-words.json", "study/studio.js", "study/studio.css", "study/hangar.js", "study/hangar.css", "study/craft.js", "study/curves.js",
                "tools/check_handoff.cjs", "tools/quality15.csv", "study/playback.js", "tools/check_finish.cjs", "tools/check_phase15.cjs", "study/companion.js", "study/companion.css", "study/movie.js", "study/finish.js", "study/panels.js", "tools/check_movie.cjs",
                "tools/check_curves.cjs", "tools/check_studio14.cjs", "tools/check_hangar.cjs", "tools/check_craft.cjs", "study/pegasus.js", "study/pegasus.css", "study/pegasus-sheet.css", "study/pegasus-home.css",
                "study/pegasus-museum.css", "study/pegasus-wordmark.svg", "study/figtree-latin.woff2",
                "study/figtree-OFL.txt", "tools/check_pegasus.cjs", "study.js", "study/main.js", "study/view.js", "study/plate.js", "study/project.js",
                "study/study.css", "study/exhibit.css", "study/display.js", "study/exhibit.js",
                "study/ar.js", "study/history.js", "study/museum.js", "study/visit.js",
                "study/collection.js", "study/lens.js", "study/land.svg", "study/access.js",
                "study/feature.js", "study/guide.js", "study/features.json", "study/milestones.json",
                "study/lobby.js", "study/lobby.css", "study/research.js", "study/hall.js", "study/roomtone.js",
                "study/cinema.js", "study/cockpit.js", "study/environment.js", "study/motion.js",
                "tools/build_scenes.cjs", "study/exhibit-motion.js", "study/recording.js", "study/bundle.js",
                "study/director.js", "study/director.css", "study/interiors.js", "study/scenes.js",
                "study/calibrate.js", "study/calibrate.css", "study/documentary.js", "study/documentary.css",
                "study/duet.js", "study/duet.css", "study/floor.js", "study/floor.css",
                "study/inside.js", "study/roomcut.js", "study/linked.js", "study/moment.js", "study/museum9.css",
                "study/cabins.js", "study/galleries.js", "study/evidence.css", "study/phase12.css",
                "study/annex.js", "study/dynamics.js", "study/finder.css", "study/finder.js",
                "study/fixtures.js", "study/flight-effects.js", "study/globe.css", "study/globe.js",
                "study/phase11.css", "study/quiz.css", "study/quiz.js", "study/theater.js", "study/refine.js",
                "study/phase10.css", "study/workshop.js", "study/generations.js", "study/passport.js", "study/passport.css",
                "study/parts.js", "study/nav.css", "study/soundstage.js", "sfx/atlas-midnight-watch.mp3",
                "study/reference.js", "study/light.js", "atlas-worker.js", "atlas.webmanifest",
                "atlas-192.png", "atlas-512.png", "offline.html", "tools/check_visual.cjs", "tools/projections.json"):
        if not (ROOT / rel).is_file():
            faults.append(f"Study needs {rel}")
    data = json.loads((ROOT / "study/catalog.json").read_text(encoding="utf-8"))
    targets = json.loads((ROOT / "tools/subjects.json").read_text(encoding="utf-8"))
    keys = {p.parent.name for p in sheets}
    if keys != set(data):
        faults.append("Catalog and sheet directories differ")
    stories = json.loads((ROOT / "study/features.json").read_text(encoding="utf-8"))
    events = json.loads((ROOT / "study/milestones.json").read_text(encoding="utf-8"))
    if keys != set(stories) or keys != set(events):
        faults.append("Feature and history records must match the full register")
    if len({s["title"] for s in stories.values()}) != len(stories):
        faults.append("Each signature feature needs its own title")
    for k, story in stories.items():
        if (not all(story.get(f) for f in ("title", "cue", "kind"))
                or not isinstance(story.get("beat"), int) or story["beat"] < 0
                or len(story.get("lines", [])) != 2 or not all(story["lines"])):
            faults.append(f"{k} needs a chapter, feature region and both captions")
        if not events.get(k) or not all(len(row) == 2 and all(row) for row in events[k]):
            faults.append(f"{k} has missing or incomplete milestones")
    meshes = {k for k, item in data.items() if item.get("mesh")}
    if meshes != keys:
        faults.append("Each sheet must have a Study subject")
    binaries = {f.stem for f in (ROOT / "plates").glob("*.bin")}
    if set(targets) != meshes or binaries != meshes:
        faults.append("3D subjects, catalog and comparison files differ")
    for key in sorted(meshes & binaries & keys):
        buf = (ROOT / "plates" / (key + ".bin")).read_bytes()
        if not 32 <= len(buf) <= 160000:
            faults.append(f"{key} comparison size outside budget")
            continue
        magic, n, m, _, scale, *ext = struct.unpack_from("<4I4f", buf)
        if (magic != 0x314C5441 or n < 3 or n > 65534 or not m or m % 3
                or len(buf) != 32 + 8*n + 2*m or max(ext) != scale
                or not all(math.isfinite(x) and 0 < x < 3000 for x in ext)):
            faults.append(f"{key} comparison header or dimensions invalid")
            continue
        if max(struct.unpack_from(f"<{m}H", buf, 32 + 8*n)) >= n:
            faults.append(f"{key} triangle references missing vertex")
        if key in REFERENCE and any(abs(a-b) > 0.05 for a, b in zip(ext, REFERENCE[key])):
            faults.append(f"{key} comparison differs from documented envelope by over 5 cm")
    cache = json.loads((ROOT / "study/cache-files.json").read_text(encoding="utf-8"))
    if set(cache["posters"]) != keys:
        faults.append("Offline exhibit list differs from the register")
    for asset in cache["vendor"] + list(cache["posters"].values()):
        if asset and not (ROOT / asset).is_file():
            faults.append(f"Missing offline resource {asset}")
    for key, item in data.items():
        if item.get("extract") != targets.get(key) or not item.get("origin"):
            faults.append(f"{key} missing origin or inconsistent subject selection")
        if item.get("reg") == "views" and not item.get("views"):
            faults.append(f"{key} needs a registered projection")
        for view in item.get("views", []):
            if len(view) not in (2, 3) or not all(isinstance(x, (float, int)) and math.isfinite(x) for x in view[:2]):
                faults.append(f"{key} invalid registration point")
            if len(view) == 3 and view[2] not in ("side", "side-left", "front", "up", "left", "plan"):
                faults.append(f"{key} unknown projection direction")
    print(f"Study checked {len(meshes)} compact models")


def main() -> int:
    faults, links, files = [], {}, 0
    for path in sorted(ROOT.rglob("*")):
        rel = path.relative_to(ROOT).as_posix()
        if path.is_dir() or rel.startswith(".git/") or "__pycache__" in rel:
            continue
        files += 1
        if path.is_symlink():
            faults.append(f"{rel}: symbolic link")
            continue
        if path.stat().st_size > 50_000_000:
            faults.append(f"{rel}: over 50 MB")
        if path.suffix.lower() not in TEXT:
            continue
        text = path.read_text(encoding="utf-8")
        if rel != "tools/safety_check.py":
            for name, rule in RULES.items():
                if re.search(rule, text):
                    faults.append(f"{rel}: {name}")
        if not rel.startswith("vendor/"):
            for match in EMAIL.finditer(text):
                if match[1].lower() not in ALLOWED_EMAIL:
                    faults.append(f"{rel}: email address")
        if path.suffix == ".html":
            if rel == "index.html" or re.fullmatch(r"[a-z]{1,2}-\d\d/index.html", rel):
                if "/atlas/study.js" not in text:
                    faults.append(f"{rel} missing Study entry")
                if rel != "index.html" and ("atlas-chapter" not in text or "Q.view={THREE" not in text):
                    faults.append(f"{rel} missing chapter or model access")
            for target in LINK.findall(text):
                links.setdefault(target, rel)
        if path.suffix == ".json":
            json.loads(text)
    for target, source in links.items():
        local = ROOT / target.removeprefix("/atlas/")
        if not (local.is_file() or (local / "index.html").is_file() or (target.endswith("/") and local.is_dir())):
            faults.append(f"{source}: link to missing {target}")
    sheets = [p for p in ROOT.glob("*/index.html") if re.fullmatch(r"[a-z]{1,2}-\d\d", p.parent.name)]
    if len(sheets) != SHEETS:
        faults.append(f"expected {SHEETS} sheets, found {len(sheets)}")
    check_study(sheets, faults)
    if os.environ.get("GITHUB_ACTIONS") == "true":
        if {p.stem for p in (ROOT / "scenes").glob("*.scene")} != {p.parent.name for p in sheets}:
            faults.append("Standalone scene files and exhibit list differ")
    for fault in sorted(set(faults)):
        print("FAULT", fault)
    print(f"{files} files, {len(sheets)} sheets, {len(links)} links checked, {len(set(faults))} faults")
    if faults:
        return 1
    # The Check and publish workflow runs this before packing the site.
    # Use the runner's Chrome and Node. No downloads, accounts or browser profiles.
    if os.environ.get("GITHUB_ACTIONS") == "true" or "--visual" in sys.argv:
        print("Checking four rendered views per model and both drawing units", flush=True)
        return subprocess.run(["node", "tools/check_visual.cjs"], cwd=ROOT, check=False).returncode
    return 0


if __name__ == "__main__":
    sys.exit(main())
