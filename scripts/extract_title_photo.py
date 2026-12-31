#!/usr/bin/env python3
"""从老师好友题字原图（~/Downloads/集句集题字原图）抠出「集句集」三字。

原图为横幅手书照片：三字自右向左书写，左侧另有落款与印章。
本脚本只抠三个大字，按网站从左到右阅读习惯重排（原右起第一字放最左），
输出透明底 PNG 覆盖 src/assets/title-calligraphy.png。
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

SRC = Path.home() / "Downloads" / "集句集题字原图"
OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "title-calligraphy.png"

INK = (26, 22, 18)
WHITE_CUT = 185  # 亮于此值视为纸底/折痕，全透明
INK_FULL = 35  # 暗于此值视为满墨
GAP = 64  # 字间留白（像素）
PAD = 12


def main():
    rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.int32)
    lum = (rgb[..., 0] * 299 + rgb[..., 1] * 587 + rgb[..., 2] * 114) // 1000
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    ink = (lum < 120) & (sat < 30)  # 黑墨：暗且中性，排除红印与花布

    # 只取三个大字所在区域，排除左侧落款
    roi = np.zeros_like(ink)
    roi[280:860, 340:1700] = True
    ink &= roi
    ink[370:445, 330:410] = False  # 落款末笔飞白，非大字笔画

    cols = ink.sum(axis=0)
    # 按空白列切分出三个字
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
    # 合并间隔小于 25px 的碎段（同一字内的飞白断笔）
    merged = []
    for s in spans:
        if merged and s[0] - merged[-1][1] < 25:
            merged[-1] = (merged[-1][0], s[1])
        else:
            merged.append(list(s))
    assert len(merged) == 3, f"期望 3 个字，实际 {len(merged)}: {merged}"

    chars = []
    for x0, x1 in merged:
        sub = ink[:, x0:x1]
        ys, xs = np.where(sub)
        y0, y1 = ys.min(), ys.max() + 1
        x0b, x1b = x0 + xs.min(), x0 + xs.max() + 1
        lum_c = lum[y0:y1, x0b:x1b]
        alpha = np.clip((WHITE_CUT - lum_c) / (WHITE_CUT - INK_FULL), 0, 1)
        alpha = (alpha * 255).astype(np.uint8)
        h, w = alpha.shape
        tile = np.zeros((h, w, 4), dtype=np.uint8)
        tile[..., 0], tile[..., 1], tile[..., 2] = INK
        tile[..., 3] = alpha
        chars.append(tile)
        print(f"char x[{x0b}:{x1b}] y[{y0}:{y1}] {w}x{h}")

    chars.reverse()  # 原右起 -> 网站左起
    H = max(c.shape[0] for c in chars) + PAD * 2
    W = sum(c.shape[1] for c in chars) + GAP * (len(chars) - 1) + PAD * 2
    canvas = np.zeros((H, W, 4), dtype=np.uint8)
    x = PAD
    for c in chars:
        y = PAD + (H - PAD * 2 - c.shape[0]) // 2
        canvas[y : y + c.shape[0], x : x + c.shape[1]] = c
        x += c.shape[1] + GAP
    # 清除碎点：印章残迹、落款飞白等实墨小于 400px 的孤立连通域（连淡墨晕一起清）
    solid = canvas[..., 3] > 40
    lab, n = ndimage.label(canvas[..., 3] > 8)
    solid_areas = ndimage.sum(solid, lab, range(1, n + 1))
    for i, a in enumerate(solid_areas):
        if a < 400:
            canvas[..., 3][lab == i + 1] = 0
    Image.fromarray(canvas, "RGBA").save(OUT)
    print("saved", OUT, f"{W}x{H}")


if __name__ == "__main__":
    main()
