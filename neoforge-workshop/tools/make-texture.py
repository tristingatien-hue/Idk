#!/usr/bin/env python3
"""Generate simple 16x16 placeholder textures for items and blocks.

No dependencies — writes the PNG by hand. The output is a clean, shaded,
Minecraft-looking placeholder so mods are visually presentable before real
pixel art exists.

Usage:
  make-texture.py <out.png> <style> <hexcolor> [seed]

  style: block  — full tile with per-pixel noise shading and darkened border
         item   — rounded diamond/blob sprite with outline and highlight
         ingot  — classic ingot bar shape with outline and highlight
         dust   — loose pile of speckles
  hexcolor: base color like d4af37 (no '#')
  seed: optional int, vary the noise (default derived from color)

Examples:
  make-texture.py assets/mymod/textures/block/ruby_block.png block  9b111e
  make-texture.py assets/mymod/textures/item/ruby.png        item   e0115f
  make-texture.py assets/mymod/textures/item/tin_ingot.png   ingot  8a9a9a
"""
import struct
import sys
import zlib
import random
import os

SIZE = 16


def clamp(v):
    return max(0, min(255, int(v)))


def shade(rgb, f):
    return tuple(clamp(c * f) for c in rgb)


def write_png(path, pixels):
    """pixels: SIZE x SIZE rows of (r, g, b, a)."""
    raw = b"".join(
        b"\x00" + b"".join(struct.pack("4B", *px) for px in row) for row in pixels
    )

    def chunk(tag, data):
        c = tag + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c))

    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def block_texture(rgb, rng):
    px = []
    for y in range(SIZE):
        row = []
        for x in range(SIZE):
            f = 0.85 + rng.random() * 0.3
            # subtle top-left light, bottom-right dark
            f += (7.5 - (x + y) / 2.0) * 0.012
            if x == 0 or y == 0:
                f *= 1.08
            if x == SIZE - 1 or y == SIZE - 1:
                f *= 0.72
            row.append(shade(rgb, f) + (255,))
        px.append(row)
    return px


def item_texture(rgb, rng):
    """A faceted gem/blob shape centered in the sprite."""
    px = [[(0, 0, 0, 0)] * SIZE for _ in range(SIZE)]
    cx, cy = 7.5, 7.5
    outline = shade(rgb, 0.35)
    for y in range(SIZE):
        for x in range(SIZE):
            d = abs(x - cx) + abs(y - cy)  # diamond distance
            if d <= 5.5:
                f = 1.15 - d * 0.09 + rng.random() * 0.08
                if x + y < 13:
                    f += 0.12  # top-left facet highlight
                px[y][x] = shade(rgb, f) + (255,)
            elif d <= 6.5:
                px[y][x] = outline + (255,)
    # sparkle
    px[5][6] = (255, 255, 255, 255)
    return px


def ingot_texture(rgb, rng):
    px = [[(0, 0, 0, 0)] * SIZE for _ in range(SIZE)]
    outline = shade(rgb, 0.3)
    # slanted bar: rows 6..11, shifting left as y grows
    for y in range(5, 12):
        shift = (y - 5) // 2
        x0, x1 = 3 - shift + 2, 13 - shift + 2
        for x in range(max(0, x0), min(SIZE, x1)):
            edge = y in (5, 11) or x in (max(0, x0), min(SIZE, x1) - 1)
            if edge:
                px[y][x] = outline + (255,)
            else:
                f = 1.0 + rng.random() * 0.1
                if y <= 7:
                    f += 0.2
                px[y][x] = shade(rgb, f) + (255,)
    px[6][11] = (255, 255, 255, 255)
    return px


def dust_texture(rgb, rng):
    px = [[(0, 0, 0, 0)] * SIZE for _ in range(SIZE)]
    for _ in range(46):
        x = clamp(rng.gauss(7.5, 2.6)) % SIZE
        y = clamp(rng.gauss(9.5, 1.8)) % SIZE
        if 2 <= y <= 14:
            px[int(y)][int(x)] = shade(rgb, 0.8 + rng.random() * 0.5) + (255,)
    return px


STYLES = {
    "block": block_texture,
    "item": item_texture,
    "ingot": ingot_texture,
    "dust": dust_texture,
}


def main():
    if len(sys.argv) < 4 or sys.argv[2] not in STYLES:
        print(__doc__)
        sys.exit(1)
    out, style, hexcolor = sys.argv[1], sys.argv[2], sys.argv[3].lstrip("#")
    rgb = tuple(int(hexcolor[i : i + 2], 16) for i in (0, 2, 4))
    seed = int(sys.argv[4]) if len(sys.argv) > 4 else sum(rgb)
    write_png(out, STYLES[style](rgb, random.Random(seed)))
    print(f"wrote {out} ({style}, #{hexcolor})")


if __name__ == "__main__":
    main()
