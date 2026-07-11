# NeoForge mod workshop — working guide

This directory is a production line for NeoForge Minecraft mods. When the user
asks for a mod (or a change to one), follow this playbook instead of starting
from scratch.

## Layout

- `template/` — canonical mod skeleton (MC **1.21.1**, NeoForge **21.1.x**,
  ModDevGradle 2). Tokens: `__MODID__`, `__MODNAME__`, `__PACKAGE__`,
  `__PACKAGE_PATH__` (dir name), `__CLASSNAME__`, `__AUTHOR__`,
  `__DESCRIPTION__`. Includes one example item + block wired through the full
  pipeline (registry → creative tab → datagen models/lang/recipes/loot/tags →
  placeholder textures).
- `mods/<modid>/` — one standalone Gradle project per mod. Never edit
  `template/` to build a specific mod.
- `tools/new-mod.sh <modid> "<Name>" ["Desc"] [ClassName]` — stamps a new mod.
- `tools/make-texture.py <out.png> <block|item|ingot|dust> <hexcolor>` —
  dependency-free placeholder textures.
- `tools/update-versions.sh` — bumps `neo_version` to latest from NeoForge
  maven (needs network).
- `tools/doctor.sh` — verifies toolchain + which build hosts are reachable.
- `docs/PATTERNS.md` — verified 1.21.1 API patterns (items, blocks, events,
  networking, data components, registration rules). **Read before writing mod
  code.**
- `docs/CHECKLIST.md` — polish checklist; walk it before declaring a mod done.

## Standard workflow for "make me a mod that does X"

1. `tools/doctor.sh` — know up front whether compiles are possible this
   session (see "Environment reality" below).
2. `tools/new-mod.sh <modid> "<Name>" "<one-line description>"`.
3. Rename/replace the example item + block into the first real content;
   grep for `example_` afterwards — nothing should remain.
4. Implement content using `docs/PATTERNS.md`. Registry classes stay in
   `registry/`, datagen in `datagen/`; one class per concern, matching the
   template's style.
5. Textures for every new item/block: `tools/make-texture.py` with a color
   palette that fits the theme (pick 1-2 base colors per material).
6. `./gradlew runData` (regenerates into `src/generated/resources` — commit
   that output), then `./gradlew build`.
7. Walk `docs/CHECKLIST.md`. Write the mod's README.md (what it adds, key
   recipes, install instructions).
8. Commit with a clear message; tell the user where the jar is
   (`mods/<modid>/build/libs/<modid>-<version>.jar`) and what to test.

For changes to an existing mod: skip to step 4, bump `mod_version`, re-run
datagen, re-walk the checklist for anything touched.

## Environment reality (remote sessions)

The default remote-session network policy allows Maven Central and the Gradle
plugin portal but **blocks maven.neoforged.net and Mojang's hosts** — so
`gradlew build`/`runData` fail at dependency resolution unless the user has
allowlisted the domains listed in README.md ("Network access").

When blocked, do NOT silently skip verification:
- Say clearly that compile/datagen couldn't run here and why.
- Still deliver: complete code, hand-written generated-resource JSONs are NOT
  a substitute — instead tell the user to run `./gradlew runData && ./gradlew
  build` locally (Java 21 required), or to allowlist the domains so the next
  session can.
- Double-check code against `docs/PATTERNS.md` extra carefully, since the
  compiler didn't.

`gradle` 8.14.3 and Java 21 are preinstalled in remote sessions; the template
also ships `./gradlew` (validation disabled so it works behind the proxy).

## Version policy

- Template targets **MC 1.21.1 / NeoForge 21.1.x** (long-supported line with
  the biggest mod/tooling ecosystem). `neo_version` in the template is a
  known-good floor; run `tools/update-versions.sh` when network allows.
- If the user wants a newer MC version, that is a real porting task:
  1.21.2+ requires `Properties.setId(...)` on items/blocks, 1.21.4+ replaced
  item model JSONs with client items. Check current NeoForge docs
  (docs.neoforged.net) before touching registration code, and don't trust the
  1.21.1 patterns blindly.

## Hard rules

- Registry names lowercase `[a-z0-9_]`; modid `^[a-z][a-z0-9_]{1,63}$`.
- Datagen output gets committed; never hand-edit files under
  `src/generated/resources` (they're overwritten by the next `runData`).
- Every user-visible string goes through the language provider.
- Mod bus vs game bus mix-ups crash at startup — see PATTERNS.md "Events".
- One mod = one directory under `mods/`. Shared code between mods gets copied,
  not cross-referenced (each mod must build standalone).
