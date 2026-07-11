#!/usr/bin/env bash
# Check whether this machine/session can actually build and run NeoForge mods,
# and say exactly what is missing if not.
set -uo pipefail

ok=0; bad=0
pass() { echo "  [ok]   $1"; ok=$((ok+1)); }
fail() { echo "  [FAIL] $1"; bad=$((bad+1)); }

echo "Toolchain"
if command -v java >/dev/null 2>&1; then
    v="$(java -version 2>&1 | grep -oP 'version "\K[0-9]+' | head -1)"
    if [[ "${v:-0}" -ge 21 ]]; then pass "java $v (need 21+)"; else fail "java $v — NeoForge 1.20.5+ needs Java 21"; fi
else
    fail "java not found"
fi
command -v gradle >/dev/null 2>&1 && pass "gradle $(gradle --version 2>/dev/null | sed -n 's/^Gradle //p')" || echo "  [info] no system gradle (fine — projects ship ./gradlew)"
command -v python3 >/dev/null 2>&1 && pass "python3 (texture generator)" || fail "python3 missing — tools/make-texture.py won't run"

echo
echo "Network (hosts a NeoForge build needs)"
declare -A hosts=(
    [repo.maven.apache.org]="Maven Central (library deps)"
    [plugins.gradle.org]="Gradle plugin portal (ModDevGradle)"
    [services.gradle.org]="Gradle wrapper distributions"
    [maven.neoforged.net]="NeoForge + NeoForm artifacts (REQUIRED to compile)"
    [piston-meta.mojang.com]="Minecraft version manifests (REQUIRED to compile)"
    [piston-data.mojang.com]="Minecraft client/server jars (REQUIRED to compile)"
    [libraries.minecraft.net]="Minecraft libraries (REQUIRED to compile)"
    [resources.download.minecraft.net]="Game assets (only needed for runClient)"
    [maven.parchmentmc.org]="Parchment mappings (optional, nicer parameter names)"
)
blocked=()
for h in repo.maven.apache.org plugins.gradle.org services.gradle.org maven.neoforged.net piston-meta.mojang.com piston-data.mojang.com libraries.minecraft.net resources.download.minecraft.net maven.parchmentmc.org; do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 8 "https://$h/" 2>/dev/null)"
    if [[ "$code" != "000" && "$code" != "403" && "$code" != "407" ]]; then
        pass "$h — ${hosts[$h]}"
    else
        fail "$h — ${hosts[$h]}"
        blocked+=("$h")
    fi
done

echo
if [[ ${#blocked[@]} -gt 0 ]]; then
    echo "Some hosts are blocked. In a Claude Code web/remote session, add them to the"
    echo "environment's network allowlist: claude.ai/code -> your environment -> Network"
    echo "access -> allowed domains. Domains to add:"
    for h in "${blocked[@]}"; do echo "  - $h"; done
    echo
    echo "Until then: code + datagen review happen here; compile/run on a machine with access."
fi
echo "Result: $ok ok, $bad failing"
[[ $bad -eq 0 ]]
