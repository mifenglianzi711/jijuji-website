#!/usr/bin/env python3
"""从 PDF 封面提取书法书名「集句集」，输出透明底 PNG 供网站使用。"""
from pathlib import Path

import fitz
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PDF = Path.home() / "Downloads" / "集句集145-210.pdf"
OUT = ROOT / "src" / "assets" / "title-calligraphy.png"
ORNAMENT = ROOT / "src" / "assets" / "cover-ornament.png"

# 封面书名 bbox（汉仪尚巍手书），四周留白
CLIP = fitz.Rect(138, 203, 358, 300)
ZOOM = 8
INK = (24, 20, 16)


def main():
    doc = fitz.open(str(PDF))
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(ZOOM, ZOOM), clip=CLIP, alpha=False)
    img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)

    # 白底转透明：越黑越不透明，保留笔锋灰度过渡
    rgba = Image.new("RGBA", img.size)
    src = img.load()
    dst = rgba.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b = src[x, y]
            lum = (r * 299 + g * 587 + b * 114) // 1000
            alpha = 255 - lum
            dst[x, y] = (*INK, alpha)

    # 裁掉透明边
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    rgba.save(OUT)
    print("saved", OUT, rgba.size)

    # 封面顶部云纹/莲纹装饰，转为淡金透明底
    opix = page.get_pixmap(
        matrix=fitz.Matrix(4, 4), clip=fitz.Rect(52, 30, 432, 196), alpha=False
    )
    oimg = Image.frombytes("RGB", (opix.width, opix.height), opix.samples)
    orna = Image.new("RGBA", oimg.size)
    osrc = oimg.load()
    odst = orna.load()
    for y in range(oimg.height):
        for x in range(oimg.width):
            r, g, b = osrc[x, y]
            lum = (r * 299 + g * 587 + b * 114) // 1000
            alpha = min(255, (255 - lum) * 2)
            odst[x, y] = (146, 124, 86, alpha)
    obbox = orna.getbbox()
    if obbox:
        orna = orna.crop(obbox)
    orna.save(ORNAMENT)
    print("saved", ORNAMENT, orna.size)


if __name__ == "__main__":
    main()
