#!/usr/bin/env bash
# Stamp a new NeoForge mod project out of the template.
#
# Usage:
#   tools/new-mod.sh <modid> "<Mod Name>" ["Description"] [MainClassName]
#
# Examples:
#   tools/new-mod.sh rubytools "Ruby Tools" "Adds ruby ore, gems and tools."
#   tools/new-mod.sh coolgadgets "Cool Gadgets" "Gadgets!" CoolGadgets
#
# Optional environment overrides:
#   MOD_AUTHOR   (default: Tristin)
#   MOD_PACKAGE  (default: io.github.tristingatien.<modid>)
set -euo pipefail

WORKSHOP="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEMPLATE="$WORKSHOP/template"
MODS="$WORKSHOP/mods"

MODID="${1:-}"
MODNAME="${2:-}"
DESCRIPTION="${3:-$MODNAME}"
CLASSNAME="${4:-}"
AUTHOR="${MOD_AUTHOR:-Tristin}"
PACKAGE="${MOD_PACKAGE:-io.github.tristingatien.$MODID}"

if [[ -z "$MODID" || -z "$MODNAME" ]]; then
    sed -n '2,12p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
    exit 1
fi

if ! [[ "$MODID" =~ ^[a-z][a-z0-9_]{1,63}$ ]]; then
    echo "error: modid '$MODID' is invalid (lowercase letters, digits, underscores; must start with a letter)" >&2
    exit 1
fi

if [[ -e "$MODS/$MODID" ]]; then
    echo "error: $MODS/$MODID already exists" >&2
    exit 1
fi

# Derive a PascalCase main class name from the mod name if not given.
if [[ -z "$CLASSNAME" ]]; then
    CLASSNAME="$(echo "$MODNAME" | sed 's/[^a-zA-Z0-9 ]//g' | awk '{for(i=1;i<=NF;i++) printf "%s%s", toupper(substr($i,1,1)), substr($i,2)}')"
fi

PACKAGE_PATH="${PACKAGE//./\/}"
DEST="$MODS/$MODID"

echo "Creating mod:"
echo "  modid:    $MODID"
echo "  name:     $MODNAME"
echo "  class:    $CLASSNAME"
echo "  package:  $PACKAGE"
echo "  author:   $AUTHOR"
echo "  dest:     $DEST"
echo

cp -r "$TEMPLATE" "$DEST"

# Relocate token-named paths.
mkdir -p "$DEST/src/main/java/$(dirname "$PACKAGE_PATH")"
mv "$DEST/src/main/java/__PACKAGE_PATH__" "$DEST/src/main/java/$PACKAGE_PATH"
mv "$DEST/src/main/java/$PACKAGE_PATH/__CLASSNAME__.java" \
   "$DEST/src/main/java/$PACKAGE_PATH/$CLASSNAME.java"
mv "$DEST/src/main/resources/assets/__MODID__" "$DEST/src/main/resources/assets/$MODID"

# Replace tokens in all text files (leave binaries like .png/.jar alone).
find "$DEST" -type f \( -name '*.java' -o -name '*.gradle' -o -name '*.properties' -o -name '*.toml' -o -name '*.md' -o -name '*.json' \) -print0 |
    while IFS= read -r -d '' f; do
        sed -i \
            -e "s|__MODID__|$MODID|g" \
            -e "s|__MODNAME__|$MODNAME|g" \
            -e "s|__DESCRIPTION__|$DESCRIPTION|g" \
            -e "s|__PACKAGE__|$PACKAGE|g" \
            -e "s|__CLASSNAME__|$CLASSNAME|g" \
            -e "s|__AUTHOR__|$AUTHOR|g" \
            "$f"
    done

chmod +x "$DEST/gradlew"

echo "Done. Next steps:"
echo "  cd $DEST"
echo "  # rename/replace the example item and block, then:"
echo "  ./gradlew runData    # regenerate models/recipes/loot/lang"
echo "  ./gradlew build      # jar lands in build/libs/"
