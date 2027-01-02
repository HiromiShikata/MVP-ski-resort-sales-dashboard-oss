#!/bin/sh
# Reads the pre-push ref lines ("<local ref> <local sha> <remote ref> <remote sha>") from stdin.
# Prints nothing when every ref is a deletion. Otherwise prints "pushed" and then the files that
# the commits each push newly sends change, one per line. The base of a ref is its remote sha when
# the remote branch exists and that commit is an ancestor of the pushed commit; otherwise it is the
# merge base with origin/main.
set -e
zero=0000000000000000000000000000000000000000
pushed=0
files=""
while read -r local_ref local_sha remote_ref remote_sha; do
  case "$local_sha" in
    "" | "$zero") continue ;;
  esac
  pushed=1
  if [ "$remote_sha" != "$zero" ] \
    && git cat-file -e "$remote_sha^{commit}" 2>/dev/null \
    && git merge-base --is-ancestor "$remote_sha" "$local_sha"; then
    base="$remote_sha"
  else
    base="$(git merge-base "$local_sha" origin/main)"
  fi
  files="$files$(git diff --name-only --diff-filter=d "$base" "$local_sha")
"
done
if [ "$pushed" = 1 ]; then
  echo "pushed"
  printf '%s' "$files" | sed '/^$/d' | sort -u
fi
