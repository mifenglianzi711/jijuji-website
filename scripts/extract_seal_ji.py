#!/usr/bin/env python3
"""从题字原图抠出单个「集」字（右起第一字），供顶栏印章式 logo 使用。

复用 extract_title_photo.py 的掩膜与切字逻辑，只输出一个字，
透明底、保留浓淡飞白，输出 src/assets/seal-ji.png。
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

SRC = Path.home() / "Downloads" / "集句集题字原图"
OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "seal-ji.png"

INK = (26, 22, 18)
WHITE_CUT = 185
INK_FULL = 35
PAD = 16


def main():
    rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.int32)
    lum = (rgb[..., 0] * 299 + rgb[..., 1] * 587 + rgb[..., 2] * 114) // 1000
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    ink = (lum < 120) & (sat < 30)

    roi = np.zeros_like(ink)
    roi[280:860, 340:1700] = True
    ink &= roi
    ink[370:445, 330:410] = False

    cols = ink.sum(axis=0)
    spans = []
    start = None
    for x, v in enumerate(cols):
        if v > 0 and start is None:
            start = x
        elif v == 0 and start is not None:
            if x - start > 40:
                spans.append((start, x))
            start = None
    if start is not None:
        spans.append((start, len(cols)))
    merged = []
    for s in spans:
        if merged and s[0] - merged[-1][1] < 25:
            merged[-1] = (merged[-1][0], s[1])
        else:
            merged.append(list(s))
    assert len(merged) == 3, f"期望 3 个字，实际 {len(merged)}: {merged}"

    # 右起第一字即「集」（原图自右向左书写）
    x0, x1 = merged[-1]
    sub = ink[:, x0:x1]
    ys, xs = np.where(sub)
    y0, y1 = ys.min(), ys.max() + 1
    x0b, x1b = x0 + xs.min(), x0 + xs.max() + 1
    lum_c = lum[y0:y1, x0b:x1b]
    alpha = np.clip((WHITE_CUT - lum_c) / (WHITE_CUT - INK_FULL), 0, 1)
    alpha = (alpha * 255).astype(np.uint8)
    h, w = alpha.shape
    tile = np.zeros((h + PAD * 2, w + PAD * 2, 4), dtype=np.uint8)
    tile[PAD : PAD + h, PAD : PAD + w, 0] = INK[0]
    tile[PAD : PAD + h, PAD : PAD + w, 1] = INK[1]
    tile[PAD : PAD + h, PAD : PAD + w, 2] = INK[2]
    tile[PAD : PAD + h, PAD : PAD + w, 3] = alpha

    solid = tile[..., 3] > 40
    lab, n = ndimage.label(tile[..., 3] > 8)
    solid_areas = ndimage.sum(solid, lab, range(1, n + 1))
    for i, a in enumerate(solid_areas):
        if a < 400:
            tile[..., 3][lab == i + 1] = 0
    Image.fromarray(tile, "RGBA").save(OUT)
    print("saved", OUT, f"{tile.shape[1]}x{tile.shape[0]}", f"char x[{x0b}:{x1b}] y[{y0}:{y1}]")


if __name__ == "__main__":
    main()