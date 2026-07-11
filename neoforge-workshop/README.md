# 🧱 NeoForge Mod Workshop

A ready-to-go production line for making Minecraft mods (NeoForge, Minecraft
**1.21.1**). Instead of starting every mod from a blank folder, each new mod is
stamped from a battle-tested template with registration, config, creative tab,
data generation (models, recipes, loot tables, tags, translations) and
placeholder textures already wired up — so the time goes into the actual mod
content and polish.

## How to ask for a mod

Just describe it — for example:

> "Make me a mod that adds ruby ore, ruby gems, and a full ruby tool set."
>
> "Add a machine block that pulls drops toward it."
>
> "Update the ruby mod: the sword should set things on fire."

Each mod becomes its own folder under `mods/`, and the finished jar ends up in
`mods/<modid>/build/libs/` — drop it into the `mods` folder of a NeoForge
1.21.1 installation.

## Layout

| Path | What it is |
|---|---|
| `template/` | The mod skeleton every new mod starts from |
| `mods/` | The actual mods, one folder each, each builds standalone |
| `tools/new-mod.sh` | Stamps a new mod from the template |
| `tools/make-texture.py` | Generates decent placeholder textures (no dependencies) |
| `tools/update-versions.sh` | Bumps to the latest NeoForge release |
| `tools/doctor.sh` | Checks that this machine/session can build mods |
| `docs/` | API patterns + the polish checklist used for every mod |
| `CLAUDE.md` | The playbook Claude follows when building mods here |

## One-time setup: network access (important)

Remote Claude Code sessions can write all the mod code, but **compiling needs
a few extra domains allowlisted** in this environment's network settings
(claude.ai/code → environment → network access):

```
maven.neoforged.net
piston-meta.mojang.com
piston-data.mojang.com
libraries.minecraft.net
resources.download.minecraft.net
maven.parchmentmc.org
```

The first four are required to compile at all; the last two are for running
the game client in-session and nicer debug names. Until they're allowlisted,
Claude will deliver complete, checked code and you build locally (see below) —
after allowlisting, Claude can compile, datagen, and hand you a finished jar.

`tools/doctor.sh` tells you at any time what's reachable and what's missing.

## Building on your own PC

1. Install Java 21 (e.g. [Adoptium Temurin 21](https://adoptium.net)).
2. In the mod's folder: `./gradlew build` (or `gradlew.bat build` on Windows).
3. Jar is in `build/libs/` — copy it into your NeoForge instance's `mods/`
   folder. `./gradlew runClient` starts a dev copy of the game for testing.

## Versions

Template pins Minecraft **1.21.1** with NeoForge **21.1.x** — the
long-supported line with the largest mod ecosystem. Run
`tools/update-versions.sh` to pick up the newest 21.1.x release. Targeting a
newer Minecraft version is possible but is a porting task (registration APIs
changed after 1.21.1) — just ask.
