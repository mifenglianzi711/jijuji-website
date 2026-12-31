#!/usr/bin/env python3
"""从题字原图抠出完整横幅：三个大字 + 落款 + 两方印章，保持原有位置与顺序。

纸底/花布/折痕去除；墨迹保留浓淡飞白，印章保留朱红（不清楚的印文也原样保留）。
输出 src/assets/title-full.png（透明底）。
"""
from pathlib import Path

import numpy as np
from PIL import Image

SRC = Path.home() / "Downloads" / "集句集题字原图"
OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "title-full.png"

INK = (26, 22, 18)
SEAL = (176, 48, 36)
WHITE_CUT = 185
INK_FULL = 35


def main():
    rgb = np.asarray(Image.open(SRC).convert("RGB")).astype(np.int32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = (r * 299 + g * 587 + b * 114) // 1000
    sat = rgb.max(axis=2) - rgb.min(axis=2)

    roi = np.zeros(lum.shape, bool)
    roi[160:1000, :] = True  # 纸面区域，排除上下花布

    ink = (lum < 120) & (sat < 30) & roi
    seal = (r - g > 30) & (r - b > 20) & (lum < 230) & roi

    a_ink = np.clip((WHITE_CUT - lum) / (WHITE_CUT - INK_FULL), 0, 1) * 255
    a_ink[~ink] = 0
    a_seal = np.clip((r - g) / 75, 0, 1) * 255
    a_seal[~seal] = 0

    alpha = np.maximum(a_ink, a_seal).astype(np.uint8)
    ys, xs = np.where(alpha > 8)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    alpha = alpha[y0:y1, x0:x1]
    use_seal = a_seal[y0:y1, x0:x1] > a_ink[y0:y1, x0:x1]

    h, w = alpha.shape
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[..., 0] = np.where(use_seal, SEAL[0], INK[0])
    out[..., 1] = np.where(use_seal, SEAL[1], INK[1])
    out[..., 2] = np.where(use_seal, SEAL[2], INK[2])
    out[..., 3] = alpha
    Image.fromarray(out, "RGBA").save(OUT)
    print("saved", OUT, f"{w}x{h}", "crop", (x0, y0, x1, y1))


if __name__ == "__main__":
    main()
