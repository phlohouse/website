#!/usr/bin/env bash
# Adds the downloads of the phlo program to the built site in FOLDER:
#
#     phlo-program.sh FOLDER
#
#     /install                          the installer
#     /download/VERSION/phlo-SYSTEM     the program of each version
#     /download/latest/phlo-SYSTEM      the newest one that is not a preview
#
# phlohouse/phlo publishes the files, as GitHub releases called program-VERSION. The programs
# here are small, and download the rest from there: GitHub Pages takes no file over 100 MB.
set -euo pipefail

site=$(realpath "$1")
repository=phlohouse/phlo
systems=(linux-x86_64 macos-arm64)

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

gh api --paginate "repos/$repository/releases?per_page=100" --jq '
  .[] | select(.draft | not) | select(.tag_name | startswith("program-"))
  | [(.tag_name | ltrimstr("program-")), .prerelease] | @tsv' >"$work/versions"

latest=$(awk '$2 == "false" { print $1 }' "$work/versions" | sort -V | tail -n 1)
if [ -z "$latest" ]; then
    echo "::error::$repository has published no phlo program yet, so /install would lead nowhere"
    exit 1
fi

while read -r version _; do
    [[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-preview\.[0-9]+)?$ ]] ||
        { echo "::error::program-$version is not a version"; exit 1; }
    folder=$site/download/$version
    mkdir -p "$folder"
    cd "$folder"
    for name in SHA256SUMS install "${systems[@]/#/phlo-}"; do
        curl -fsSL --retry 5 --retry-all-errors -O \
            "https://github.com/$repository/releases/download/program-$version/$name"
    done
    # The packs and the files for machines without internet stay on GitHub.
    sha256sum --check --strict --ignore-missing SHA256SUMS
    for name in install "${systems[@]/#/phlo-}"; do
        grep -Eq "^[0-9a-f]{64} [ *]$name\$" SHA256SUMS || { echo "::error::$version has no checksum of $name"; exit 1; }
    done
done <"$work/versions"

mkdir -p "$site/download/latest"
cp "$site/download/$latest/"phlo-* "$site/download/latest"
cp "$site/download/$latest/install" "$site/install"
echo "phlo $latest is the latest of $(wc -l <"$work/versions")"
