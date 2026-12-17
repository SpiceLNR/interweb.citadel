#!/usr/bin/env bash
# Only download the named public JSON. Never request private health artifacts.
set -euo pipefail
case "$1" in
  patrons)
    repo=SpiceLNR/interweb-integrations
    workflow=support-honours.yml
    branch=main
    name=support-honours-public
    if [[ -z "${GH_TOKEN:-}" ]]; then
      echo "::warning::Honours: INTERWEB_RANKINGS_READER missing. Retaining the last patrons."
      exit 0
    fi
    ;;
  previous)
    repo="$GITHUB_REPOSITORY"
    branch="$GITHUB_REF_NAME"
    workflow=editorial-preview.yml
    if [[ "$branch" == main ]]; then workflow=pages.yml; fi
    name=citadel-honours
    ;;
  *) exit 1 ;;
esac
dest="$RUNNER_TEMP/honours-$1"
runs=$(gh api "repos/$repo/actions/workflows/$workflow/runs?branch=$branch&status=success&per_page=30" --jq '.workflow_runs[] | select(.event=="push" or .event=="schedule" or .event=="workflow_dispatch") | .id')
for id in $runs; do
  names=$(gh api "repos/$repo/actions/runs/$id/artifacts" --jq '.artifacts[] | select(.expired==false) | .name')
  if grep -Fxq "$name" <<< "$names"; then
    mkdir -p "$dest"
    gh run download "$id" --repo "$repo" --name "$name" --dir "$dest"
    test -f "$dest/support-honours.json"
    if [[ "$1" == patrons ]]; then echo "available=true" >> "$GITHUB_OUTPUT"; fi
    echo "Honours: $1 snapshot downloaded."
    exit 0
  fi
done
echo "Honours: no previous $1 snapshot available."
