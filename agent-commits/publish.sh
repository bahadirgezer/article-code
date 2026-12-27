#!/bin/bash
# Commits what an agent wrote, from a clone it has never seen:
# publish.sh <its folder, once it has stopped> <repository> <the commit its folder was cloned from>
# Keep it a script of its own. In a function that is called from an `if`, bash ignores the -e of the next line, and a
# clone that failed passes for a success.
set -euo pipefail
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
work=$(cd "$1" && pwd)
fresh=$(mktemp -d); trap 'rm -rf "$fresh"' EXIT
git clone -q --bare "$2" "$fresh"
cd "$fresh"
git config user.name agent
git config user.email agent@example.com
git read-tree HEAD
start=$(git rev-parse --verify "$3^{commit}")
(cd "$work" && find .agent -type f -print0) |
  while IFS= read -r -d '' name; do
    case "/$name/" in
      # Hidden files, and what the next agent would take for its instructions.
      /.agent/.* | /.agent/*/.* | */AGENTS.md/* | */AGENTS.override.md/* | */CLAUDE.md/* | */CLAUDE.local.md/* | */GEMINI.md/*)
        printf 'refused: %q\n' "$name" >&2; continue ;;
    esac
    id=$(git hash-object -w --no-filters "$work/$name")
    # What the agent left alone may have changed in the repository since. (Compared by bytes: if git converts line ends
    # on checkout, every file looks changed.)
    [ "$id" != "$(git rev-parse -q --verify "$start:$name")" ] || continue
    git update-index --add --cacheinfo "100644,$id,$name"
  done
tree=$(git write-tree)
[ "$tree" != "$(git rev-parse 'HEAD^{tree}')" ] || exit 0
commit=$(git commit-tree -p HEAD -m 'From the agent' "$tree")
git push -q origin "$commit:$(git symbolic-ref HEAD)"
