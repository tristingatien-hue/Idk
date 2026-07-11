# Mod polish checklist

Run through this before calling any mod "done". It is the difference between
"compiles" and "feels like a real mod".

## Content completeness
- [ ] Every item/block has an English name in the language provider — no raw
      `item.modid.thing` keys anywhere (check creative menu AND tooltips).
- [ ] Every item/block appears in a creative tab (the mod's own tab, and
      consider `BuildCreativeModeTabContentsEvent` to also slot items into
      matching vanilla tabs).
- [ ] Every block has: BlockItem, loot table (drops itself or its ore drop),
      blockstate + model, `mineable/<tool>` tag, `needs_<tier>_tool` tag if it
      requires one.
- [ ] Every craftable thing has a recipe, every recipe has an `unlockedBy`
      criterion (recipe unlocks in the recipe book).
- [ ] Ore/raw material chains are complete: ore → drop → smelt/craft → block
      form and back.
- [ ] Textures exist for everything (placeholder via `tools/make-texture.py`
      is fine, missing/purple-black checker is not).

## Datagen hygiene
- [ ] `./gradlew runData` runs clean and its output is committed
      (`src/generated/resources`).
- [ ] No hand-written JSON that datagen could have generated (hand-written =
      drift later).

## Metadata & repo
- [ ] `gradle.properties` mod_name/description/authors are real, not tokens.
- [ ] Mod version bumped if this is a change to an existing mod (semver-ish:
      content adds = minor, fixes = patch).
- [ ] Mod has a short README.md: what it adds, crafting recipes worth knowing,
      MC/NeoForge version, how to install the jar.

## Verification
- [ ] `./gradlew build` succeeds; jar in `build/libs/` (the plain one, not
      `-sources`).
- [ ] If a client can be run: `./gradlew runClient`, then actually check the
      creative tab, place/break blocks, craft one recipe, read every tooltip.
- [ ] Config file generates without errors (check `runs/client/config/`).
- [ ] Server-safe: no client-only classes touched from common code
      (`./gradlew runServer` starts = good signal).

## Balance sanity (easy to forget)
- [ ] Tool/armor stats compared against vanilla neighbours (iron/diamond).
- [ ] Food nutrition/saturation compared against vanilla (steak = 8 / 0.8).
- [ ] Recipe costs feel fair for what the item does.
