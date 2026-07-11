# Repo guide

Two unrelated projects live in this repository:

1. **Shop Tycoon Console** (repo root: `src/`, `scripts/`, `package.json`) —
   an Electron desktop selling console for a woodworking business. See
   `README.md`.
2. **NeoForge Mod Workshop** (`neoforge-workshop/`) — a production line for
   Minecraft NeoForge mods. **If the task involves Minecraft or mods, read
   `neoforge-workshop/CLAUDE.md` first and follow its playbook.**

Keep the two worlds separate: mod work never touches the Electron app's files
and vice versa. The root `.gitignore`'s `/data/` rule is intentionally
root-anchored — don't broaden it back to `data/` (it would swallow Minecraft
datagen output).
