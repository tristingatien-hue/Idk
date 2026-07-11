#!/usr/bin/env bash
# Update neo_version in gradle.properties to the newest NeoForge release
# for the Minecraft version the project targets.
#
# Usage:
#   tools/update-versions.sh [project-dir ...]
#
# With no arguments it updates the template plus every mod in mods/.
# Requires network access to maven.neoforged.net (see README.md if blocked).
set -euo pipefail

WORKSHOP="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
METADATA_URL="https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml"

metadata="$(curl -fsS --max-time 30 "$METADATA_URL")" || {
    echo "error: could not reach maven.neoforged.net — is it on the network allowlist?" >&2
    echo "See neoforge-workshop/README.md ('Network access') for setup." >&2
    exit 1
}

targets=("$@")
if [[ ${#targets[@]} -eq 0 ]]; then
    targets=("$WORKSHOP/template")
    for d in "$WORKSHOP"/mods/*/; do
        [[ -f "$d/gradle.properties" ]] && targets+=("$d")
    done
fi

for dir in "${targets[@]}"; do
    props="$dir/gradle.properties"
    [[ -f "$props" ]] || { echo "skip: no gradle.properties in $dir"; continue; }

    mc_version="$(sed -n 's/^minecraft_version=//p' "$props")"
    current="$(sed -n 's/^neo_version=//p' "$props")"
    # MC 1.21.1 -> NeoForge line 21.1.*
    line="${mc_version#1.}"

    latest="$(echo "$metadata" | grep -o "<version>${line}\.[0-9]*</version>" |
        sed 's/<[^>]*>//g' | sort -t. -k3 -n | tail -1)"

    if [[ -z "$latest" ]]; then
        echo "warn: no NeoForge release found for MC $mc_version in $dir" >&2
        continue
    fi

    if [[ "$latest" == "$current" ]]; then
        echo "up to date: $dir (neo_version=$current)"
    else
        sed -i "s/^neo_version=.*/neo_version=$latest/" "$props"
        echo "updated: $dir  $current -> $latest"
    fi
done
