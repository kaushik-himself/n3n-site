#!/bin/sh
# content-log post-commit v2. Runs after successful commits; never changes tracked files.
# Asks triage.py whether this commit is worth a content entry (Jev, about $0.0003 a commit; routine commits, merges,
# rebases and commits that log themselves need no call) and prints a reminder only when it is. Verdicts are cached in
# content/.triage/ (ignored). CONTENT_LOG_TRIAGE=off turns the triage off and prints nothing.
[ "${CONTENT_LOG_TRIAGE:-on}" = off ] && exit 0
root=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0
for t in "$root/content/.hooks/triage.py" "$HOME/.claude/skills/content-log/scripts/triage.py" "$HOME/.codex/skills/content-log/scripts/triage.py"; do
  if [ -f "$t" ]; then
    cd "$root" && python3 "$t" HEAD --print >/dev/null || :
    exit 0
  fi
done
exit 0
