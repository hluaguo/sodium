#!/bin/sh
# Publish one folder of this monorepo to its public mirror: publish-mirror.sh <prefix> <remote>.
# Splits from PUBLISH_REF (default origin/main), so unmerged local work is never published.
# git subtree split is deterministic, so each publish fast-forwards the mirror's main.
set -eu
prefix=$1
remote=$2
ref=${PUBLISH_REF:-origin/main}
[ "$ref" = origin/main ] && git fetch --quiet origin main
sha=$(git subtree split --quiet --prefix="$prefix" "$ref")
echo "Publishing $prefix at $sha to $remote"
git push "$remote" "$sha:refs/heads/main"
