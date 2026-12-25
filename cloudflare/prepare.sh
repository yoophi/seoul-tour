#!/bin/sh
# Local build only. Run from the repository root. Never invoke Wrangler here.
set -eu
root=$(pwd)
mkdir -p .openai
stage=$(mktemp -d "$root/.openai/seoul-game.XXXXXX")
echo "Preparing $stage"
# Keep optional local exports and review-only files off the public site.
git ls-files -z -- public ':(exclude)public/shots/**' ':(exclude)public/studies/**' \
  ':(exclude,glob)**/private/**' ':(exclude,glob)**/Private/**' > "$stage/public-files"
tar -cf - --null -T "$stage/public-files" | tar -xf - -C "$stage"
for dir in src scripts node_modules; do ln -s "$root/$dir" "$stage/$dir"; done
mkdir -p "$stage/research/evidence/walks"
cd "$stage"
TRAFFIC_FEED='' sh "$root/build.sh"
node "$root/cloudflare/check.js"
cp "$root/cloudflare/wrangler.json" .
printf 'Static files checked. Local configuration: %s/wrangler.json\n' "$stage"
