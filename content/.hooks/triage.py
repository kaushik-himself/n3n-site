#!/usr/bin/env python3
"""Decide whether a commit is worth a content-log entry, and what kind (stdlib only).

  triage.py [REV] [--print] [--json] [--no-jev]       default REV: HEAD
  triage.py --doctor                                    is it set up here (hook, triage copy, Jev key and a live call)

Reads the commit (subject, body, changed files, diffstat) and the media that go with it (images and videos in the
commit, and renders or screenshots made in the hour before it whose path shares a word with the changed files), and
asks Jev three focused questions: how much it is worth (score 0-3), what kind it is (one label), and, when there are
images, whether one shows a finished result worth showing. Routine commits (merges, rebases, only content/, generated
or lock files) are settled without a call. The verdict is cached in content/.triage/<sha>.json (ignored by git).
--print writes a reminder to stderr only when the commit is worth logging; --no-jev uses the path and wording rules.

Labels and where each goes (also in SKILL.md):
  first     a new capability, chart, page or launch     log.md + a render/screenshot in assets/ + angles.md
  bug       a failure with a symptom, cause and fix      log.md (symptom, cause, fix) + numbers.md if it has counts
  decision  a choice with a reason, a direction change   decisions.md (+ quotes.md for her words)
  number    a measured result, count, cost or milestone  numbers.md (+ log.md when it is a milestone)
  visual    a visible before/after                       assets/<date>/ before and after + log.md
  process   how the work was done: agents, tests, tools  log.md + angles.md (how-we-build posts)
  routine   chores, refactors, formatting, deps, docs    nothing
Jev key: TYPESAFE_API_KEY / JEV_API_KEY, else Infisical (dev) from $CONTENT_LOG_INFISICAL_DIR or ~/Neha/Content.
"""
import base64, datetime, io, json, os, re, shutil, subprocess, sys, time, urllib.error, urllib.request, uuid
from pathlib import Path

API, MODEL, USD_PER_TOKEN = "https://api.typesafe.ai/v1/systemone", "jev-latest", 0.042 / 1e6
WORTH, STORY = 1.8, 2.4   # remind at WORTH when the log doesn't already tell it; at STORY anyway (calibrated: SKILL.md)
MEDIA = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".mov", ".webm"}
SKIP_DIRS = {".git", "node_modules", "dist", "build", ".next", ".cache", "__pycache__", ".venv", "venv", "coverage"}
GENERATED = re.compile(r"(^|/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb|uv\.lock|poetry\.lock|Cargo\.lock)$|^public/(catalog\.json|llms.*\.txt)$")
ROUTINE_MSG = re.compile(r"^(chore|build|ci|style|deps?|bump|format|lint|typo|wip|merge|revert)\b|^Merge |^Monthly database snapshot", re.I)

KINDS = {
    "first": "A new capability, chart, page, tool or launch that did not exist before",
    "bug": "Fixes a failure that had a visible symptom, with its cause",
    "decision": "Records a choice or a change of direction, with the reason for it",
    "number": "Reports a measured result: a count, score, cost, time or milestone",
    "visual": "Changes how something looks, so a before and after could be shown",
    "process": "Changes how the work is done or checked: agents, tests, tooling, workflow",
    "routine": "Chores, refactors, formatting, dependency or generated-file updates, small tweaks",
}
TARGETS = {
    "first": "log.md, a render or screenshot in assets/, an angle in angles.md (demo video, X post with a GIF)",
    "bug": "log.md as symptom → cause → fix, numbers.md if it has counts (X thread)",
    "decision": "decisions.md with why and what was turned down, quotes.md for her words (short X post)",
    "number": "numbers.md with the date, log.md if it is a milestone (chart post)",
    "visual": "before and after in assets/<date>/, a log.md line linking them (image post or Reel)",
    "process": "log.md, an angle in angles.md (X Article or Substack on how it is built)",
}


def git(*a, cwd=None):
    return subprocess.run(["git", *a], cwd=cwd, text=True, capture_output=True).stdout.strip()


def commit_facts(root, rev):
    sha = git("rev-parse", rev, cwd=root)
    subject, _, body = git("log", "-1", "--format=%s%n%b", sha, cwd=root).partition("\n")
    parents = git("log", "-1", "--format=%P", sha, cwd=root).split()
    files = [l.split("\t") for l in git("show", "--format=", "--name-status", "-M", sha, cwd=root).splitlines() if l]
    paths = [f[-1] for f in files]
    stat = git("show", "--format=", "--shortstat", sha, cwd=root)
    when = int(git("log", "-1", "--format=%ct", sha, cwd=root) or time.time())
    return {"sha": sha, "short": sha[:7], "subject": subject, "body": body.strip()[:2500], "parents": len(parents),
            "files": files, "paths": paths, "stat": stat, "time": when}


def busy(root):
    gd = Path(git("rev-parse", "--absolute-git-dir", cwd=root))
    return any((gd / n).exists() for n in ("rebase-merge", "rebase-apply", "CHERRY_PICK_HEAD", "MERGE_HEAD", "REVERT_HEAD"))


def rules(c):
    """Settled without Jev: (kind, reason) or None."""
    if c["parents"] > 1: return "routine", "merge commit"
    if ROUTINE_MSG.search(c["subject"]): return "routine", "routine wording"
    real = [p for p in c["paths"] if "content/" not in p and not GENERATED.search(p)]
    if not real: return "routine", "only content/ or generated files"
    if any(re.search(r"(^|/)content/(log|decisions|numbers|quotes)\.md$", p) for p in c["paths"]): return "logged", "logged in the same commit"
    return None


def media_for(root, c, limit=3):
    """Images and videos in the commit, then renders/screenshots made in the hour before it near the changed paths."""
    root = Path(root); out = []
    for st, *p in c["files"]:
        f = root / p[-1]
        if st[0] in "AM" and f.suffix.lower() in MEDIA and f.is_file() and not p[-1].startswith("content/"): out.append(f)
    if len(out) < limit:
        words = {w for p in c["paths"] for w in re.split(r"[/._-]", p.lower()) if len(w) > 3} - {"index", "meta", "json", "src", "content", "test", "tests"}
        found, scanned = [], 0
        for d, dirs, names in os.walk(root):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not (Path(d) / x).samefile(root / "content") if (Path(d) / x).exists()]
            for n in names:
                scanned += 1
                if scanned > 20000: break
                f = Path(d) / n
                if f.suffix.lower() not in MEDIA: continue
                try: m = f.stat().st_mtime
                except OSError: continue
                if not (c["time"] - 3600 <= m <= c["time"] + 120): continue
                rel = str(f.relative_to(root)).lower(); hits = sum(w in rel for w in words)
                if hits: found.append((hits, m, f))
        out += [f for _, _, f in sorted(found, reverse=True) if f not in out][: limit - len(out)]
    return out[:limit]


def still(f):
    """A JPEG of an image, or of a video's middle frame (ffmpeg); None if it can't be read."""
    try:
        if f.suffix.lower() in {".mp4", ".mov", ".webm", ".gif"}:
            ff = shutil.which("ffmpeg")
            if not ff: return None
            r = subprocess.run([ff, "-v", "error", "-ss", "1", "-i", str(f), "-frames:v", "1", "-vf", "scale='min(1280,iw)':-2", "-f", "image2", "-c:v", "mjpeg", "-"],
                               capture_output=True, timeout=20)
            return r.stdout or None
        try:
            from PIL import Image
            im = Image.open(f).convert("RGB"); im.thumbnail((1280, 1280)); b = io.BytesIO(); im.save(b, "JPEG", quality=85); return b.getvalue()
        except ImportError:
            return f.read_bytes() if f.suffix.lower() in {".jpg", ".jpeg"} else None
    except Exception:
        return None


KEY_FROM = None


def key():
    global KEY_FROM
    for n in ("TYPESAFE_API_KEY", "JEV_API_KEY"):
        if os.environ.get(n): KEY_FROM = f"environment ({n})"; return os.environ[n]
    k = None
    inf, d = shutil.which("infisical"), os.environ.get("CONTENT_LOG_INFISICAL_DIR", os.path.expanduser("~/Neha/Content"))
    if not inf or not os.path.isdir(d): return None
    for name in ("TYPESAFE_API_KEY", "JEV_API_KEY", "TYPESAFE_API_KEY"):  # one retry: Infisical can be slow to answer
        try:
            r = subprocess.run([inf, "secrets", "get", name, "--env=dev", "--plain", "--silent"], cwd=d, text=True, capture_output=True, timeout=8)
            if r.returncode == 0 and r.stdout.strip() and "\n" not in r.stdout.strip(): KEY_FROM = f"Infisical dev in {d} ({name})"; return r.stdout.strip()
        except Exception:
            pass
    return None


def ask(k, state, questions, assets):
    fake = os.environ.get("CONTENT_LOG_JEV_FAKE")  # tests: a JSON answer map
    if fake: return json.loads(fake), 0
    body = {"model": MODEL, "state": state, "questions": questions}
    h = {"Authorization": f"Bearer {k}", "Content-Type": "application/json"}
    if assets: body["assets"] = assets; h["TypeSafe-Danger-Zone-Images"] = "true"  # an empty assets map is refused
    req = urllib.request.Request(API, data=json.dumps(body).encode(), method="POST", headers=h)
    for n in range(2):
        try:
            with urllib.request.urlopen(req, timeout=12) as r: res = json.loads(r.read())
            return res["answers"], res.get("usage", {}).get("input_tokens", 0)
        except urllib.error.HTTPError as e:
            if e.code < 500 or n: raise RuntimeError(f"Jev HTTP {e.code}") from None
        except Exception:
            if n: raise
        time.sleep(1.5)


def recent_log(root, when, days=14, n=12):
    """The log's entries from the two weeks up to the commit: what the log already tells."""
    out = []
    for log in Path(root).glob("**/content/log.md"):
        if ".git" in log.parts or "node_modules" in log.parts: continue
        for m in re.finditer(r"^## (\d{4}-\d{2}-\d{2}) · (.+)\n(?:What happened: )?(.{0,160})", log.read_text(), re.M):
            try: d = datetime.date.fromisoformat(m.group(1))
            except ValueError: continue
            day = datetime.date.fromtimestamp(when)
            if day - datetime.timedelta(days=days) <= d <= day: out.append(f"{m.group(1)} · {m.group(2)}: {m.group(3)}")
    return out[:n]


def judge(root, c, use_jev=True):
    settled = rules(c)
    if settled: return {"worth": 0.0, "kind": settled[0], "why": settled[1], "by": "rules", "media": []}
    media = [] if os.environ.get("CONTENT_LOG_NO_MEDIA") else media_for(root, c)  # no media: back-testing old commits
    k = ("fake" if os.environ.get("CONTENT_LOG_JEV_FAKE") else key()) if use_jev else None
    if not k:  # no Jev: say so, and remind only for commits that look like more than a tweak
        big = len([p for p in c["paths"] if not GENERATED.search(p)]) >= 3 or bool(media) or bool(re.search(r"\d", c["subject"]))
        return {"worth": 2.0 if big else 1.0, "kind": "unknown", "why": "Jev unavailable: path and wording rules", "by": "rules",
                "media": [str(m.relative_to(root)) for m in media]}
    files = "\n".join(f"{f[0]} {f[-1]}" for f in c["files"][:60]) + (f"\n… {len(c['files']) - 60} more" if len(c["files"]) > 60 else "")
    state = {"repo": Path(root).name, "commit_subject": c["subject"], "commit_body": c["body"], "files_changed": files, "size": c["stat"]}
    assets, refs = {}, []
    for m in media:
        b = still(m)
        if not b: continue
        ref = str(uuid.uuid4()); refs.append(ref)
        assets[ref] = {"type": "image", "format": "jpg", "data_base64": base64.b64encode(b).decode()}
    if refs: state["images_made_with_this_commit"] = refs
    told = recent_log(root, c["time"])
    if told: state["recent_log_entries"] = told
    q = {
        "worth": {"type": "score", "instructions": "How much is this commit worth recording in a public build-in-public log of the project, for a reader who follows how it is made?",
                  "criteria": ["Routine: nobody outside the team would notice or care",
                               "Minor: a small fix or tweak, at most a line in a weekly roll-up",
                               "Worth an entry: a decision with its reason, a measured number, a visible before/after, a first, or a bug with a clear symptom and cause",
                               "A story: surprising, quotable or striking enough to carry a post on its own"]},
        "kind": {"type": "choice", "instructions": "What is this commit mainly about?", "criteria": KINDS},
    }
    if told:
        q["covered"] = {"type": "noul", "instructions": "Does one of the `recent_log_entries` already tell the main story of this commit, so that a new entry would mostly repeat it (more of the same work, a follow-up, or the same fix applied to more items)?"}
    if refs:
        q["shows"] = {"type": "noul", "instructions": "Does one of the images in `images_made_with_this_commit` show a finished, readable result worth showing someone (a chart, a page, an app screen or a video frame), not a debugging or test artefact?"}
    try:
        ans, tokens = ask(k, state, q, assets)
    except Exception as e:
        return {"worth": 1.0, "kind": "unknown", "why": f"Jev failed ({str(e)[:60]})", "by": "rules", "media": [str(m.relative_to(root)) for m in media]}
    worth = float(ans["worth"]["score"]); kind = ans["kind"]["choice"]
    shows = ans.get("shows", {}).get("noul"); covered = ans.get("covered", {}).get("noul")
    if kind == "routine" and worth < 2: worth = min(worth, 1.0)
    return {"worth": round(worth, 2), "worth_conf": ans["worth"].get("confidence"), "kind": kind, "kind_conf": ans["kind"].get("confidence"),
            "kinds": ans["kind"].get("probabilities"), "shows": shows, "covered": covered, "by": "jev", "tokens": tokens, "usd": round(tokens * USD_PER_TOKEN, 5),
            "media": [str(m.relative_to(root)) for m in media if shows is None or shows >= 0.5]}


def remind(v):
    """Worth an entry the log doesn't already have, or a story whatever the log says."""
    return v["worth"] >= STORY or (v["worth"] >= WORTH and (v.get("covered") is None or v["covered"] < 0.5))


def reminder(root, c, v):
    logs = sorted({str(p.parent.relative_to(root)) for p in Path(root).glob("**/content/log.md") if ".git" not in p.parts and "node_modules" not in p.parts})
    last = ""
    if logs:
        m = re.search(r"^## (\d{4}-\d{2}-\d{2})", (Path(root) / logs[0] / "log.md").read_text(), re.M); last = m.group(1) if m else "none"
    where = TARGETS.get(v["kind"], "log.md: what happened, why it matters, numbers, assets")
    lines = [f"\nContent log: {Path(root).name} {c['short']} \"{c['subject'][:80]}\" looks worth logging ({v['kind']}, {v['worth']:.1f}/3)."]
    lines.append(f"Put it in {', '.join(logs) or 'content'}/: {where}.")
    if v.get("media"): lines.append("Media to consider: " + ", ".join(v["media"]) + " (copy with content_log.py asset <file> --slug <name>).")
    lines.append(f"With its proof ({c['short']}, the files or tests, each number's source), a screenshot or GIF if it is visible (capture one if none exists), and each angle's outcome.")
    lines.append(f"Last entry: {last or 'none'}. Stage it with the next change.")
    return "\n".join(lines)


def doctor(root):
    """Is the content triage set up here? One line per check; never prints the key. Exit 1 when the hook can't run."""
    ok = True
    def line(good, text, fix=""):
        nonlocal ok
        print(("ok    " if good else "fix   ") + text + (f"\n      → {fix}" if fix and not good else ""))
        if good is False and fix.startswith("run"): ok = False
    here = Path(__file__).resolve()
    c = Path(root) / "content"
    line(c.joinpath("log.md").is_file(), "content/log.md", "run content_log.py init")
    hook = Path(git("rev-parse", "--git-path", "hooks/post-commit", cwd=root)); hook = hook if hook.is_absolute() else Path(root) / hook
    line(hook.is_file() and "content-log dispatcher" in hook.read_text(errors="ignore"), f"git hook ({hook.relative_to(root) if str(hook).startswith(str(root)) else hook})", "run content_log.py init (hooks are local: again after a clone or new worktree)")
    pc, tp = c / ".hooks" / "post-commit.sh", c / ".hooks" / "triage.py"
    line(pc.is_file() and "post-commit v2" in pc.read_text(), "content/.hooks/post-commit.sh is v2 (Jev triage)", "run content_log.py init to upgrade")
    line(tp.is_file() and (tp.resolve() == here or tp.read_bytes() == here.read_bytes()), "content/.hooks/triage.py matches the skill's", "run content_log.py init to copy the current one")
    if os.environ.get("CONTENT_LOG_TRIAGE") == "off": print("note  CONTENT_LOG_TRIAGE=off: the hook prints nothing")
    try:
        import PIL  # noqa
        line(True, "Pillow (resizes screenshots for Jev)")
    except ImportError:
        line(None, "Pillow missing: only JPEG screenshots reach Jev (pip install pillow)")
    line(True if shutil.which("ffmpeg") else None, "ffmpeg (a still from each video)" if shutil.which("ffmpeg") else "ffmpeg missing: videos are skipped")
    k = key()
    if not k:
        line(None, "Jev key not found: commits are judged by path and wording rules only",
             "set TYPESAFE_API_KEY, or keep it in Infisical (dev) and point CONTENT_LOG_INFISICAL_DIR at the folder that holds .infisical.json")
    else:
        print(f"ok    Jev key from {KEY_FROM}")
        t0 = time.time()
        try:
            ans, tok = ask(k, {"commit_subject": "Fix typo in README"}, {"routine": {"type": "noul", "instructions": "Is this a routine change?"}}, {})
            line(True, f"Jev answered in {time.time() - t0:.1f}s ({tok} tokens; a commit costs about $0.0003)")
        except Exception as e:
            line(None, f"Jev call failed: {str(e)[:80]}", "check the network (a sandboxed agent may block api.typesafe.ai) and the key")
    return ok


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]; flags = {x for x in sys.argv[1:] if x.startswith("--")}
    root = git("rev-parse", "--show-toplevel")
    if not root: sys.exit(0)
    if "--doctor" in flags: sys.exit(0 if doctor(root) else 1)
    rev = a[0] if a else "HEAD"
    if "--print" in flags and busy(root): sys.exit(0)  # rebases and cherry-picks replay old commits
    c = commit_facts(root, rev)
    cache = Path(root) / "content" / ".triage"
    f = cache / f"{c['sha']}.json"
    if f.exists() and "--fresh" not in flags:
        v = json.loads(f.read_text())
    else:
        v = judge(root, c, use_jev="--no-jev" not in flags)
        v.update({"sha": c["sha"], "subject": c["subject"], "at": datetime.datetime.now().isoformat(timespec="seconds")})
        if (Path(root) / "content").is_dir():
            cache.mkdir(exist_ok=True); (cache / ".gitignore").write_text("*\n")
            f.write_text(json.dumps(v, indent=1) + "\n")
    if "--json" in flags: print(json.dumps(v, indent=1))
    if "--print" in flags and remind(v): print(reminder(root, c, v), file=sys.stderr)


if __name__ == "__main__":
    main()
