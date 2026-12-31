#!/usr/bin/env python3
"""从图书 PDF 提取内嵌字体子集，转 woff2 并生成 fonts.css（按图书原版字体）。

字体对应关系（取自 PDF 实际用字）：
  FZSSK--GBK1-0   方正书宋   -> BookSong      正文/诗句/溯源/解析
  FZBWKSK--GBK1-0 方正北魏楷书 -> BookTitleKai  诗题/篇名/作者名
  FZKTK--GBK1-0   方正楷体   -> BookKai       目录
  HYa9gj          汉仪标签黑 -> BookLabel     【逐句溯源】【集句解析】
子集仅含书中用字；站外文字由 CSS 字体栈回退到系统字体。
"""
import io
import re
from pathlib import Path

import fitz
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

ROOT = Path(__file__).resolve().parent.parent
PDF = Path.home() / "Downloads" / "集句集145-210.pdf"
FONT_DIR = ROOT / "src" / "assets" / "fonts"
CSS = ROOT / "src" / "fonts.css"

FAMILY = {
    "FZSSK--GBK1-0": "BookSong",
    "FZBWKSK--GBK1-0": "BookTitleKai",
    "FZKTK--GBK1-0": "BookKai",
    "HYa9gj": "BookLabel",
}


def ranges(codes):
    out = []
    start = prev = codes[0]
    for c in codes[1:]:
        if c == prev + 1:
            prev = c
            continue
        out.append((start, prev))
        start = prev = c
    out.append((start, prev))
    return ",".join(
        f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out
    )


def tounicode_map(doc, xref):
    """读 PDF 的 ToUnicode CMap，得到 CID(gid) -> unicode。"""
    kind, val = doc.xref_get_key(xref, "ToUnicode")
    if kind != "xref":
        return {}
    ref = int(val.split()[0])
    data = doc.xref_stream(ref).decode("latin-1")
    m = {}
    for seg in re.findall(r"beginbfchar(.*?)endbfchar", data, re.S):
        for a, b in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", seg):
            m[int(a, 16)] = int(b[:4], 16)
    for seg in re.findall(r"beginbfrange(.*?)endbfrange", data, re.S):
        for a, b, c in re.findall(
            r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", seg
        ):
            lo, hi, dst = int(a, 16), int(b, 16), int(c[:4], 16)
            for g in range(lo, hi + 1):
                m[g] = dst + (g - lo)
    return m


def main():
    doc = fitz.open(str(PDF))
    FONT_DIR.mkdir(parents=True, exist_ok=True)
    for old in FONT_DIR.glob("*.woff2"):
        old.unlink()

    faces = []
    seen = set()
    counters = {}
    covered = {}
    for pg in range(doc.page_count):
        for f in doc[pg].get_fonts(full=True):
            xref = f[0]
            if xref in seen:
                continue
            seen.add(xref)
            base, ext, _subtype, buf = doc.extract_font(xref)
            if not buf or ext != "ttf":
                continue
            name = base.split("+")[-1]
            fam = FAMILY.get(name)
            mapping = tounicode_map(doc, xref)
            if not fam or not mapping:
                continue
            font = TTFont(io.BytesIO(buf))
            order = font.getGlyphOrder()
            cmap = {}
            for gid, code in mapping.items():
                if gid < len(order) and code >= 0x20:
                    cmap[code] = order[gid]
            if not cmap:
                continue
            sub = CmapSubtable.newSubtable(4)
            sub.platformID = 3
            sub.platEncID = 1
            sub.language = 0
            sub.cmap = cmap
            table = newTable("cmap")
            table.tableVersion = 0
            table.tables = [sub]
            font["cmap"] = table
            # PDF 子集缺 post 表，浏览器 OTS 会拒收；补齐 post 与 name 必备记录
            if "post" not in font:
                post = newTable("post")
                post.formatType = 3.0
                post.italicAngle = 0
                post.underlinePosition = 0
                post.underlineThickness = 0
                post.isFixedPitch = 0
                post.minMemType42 = 0
                post.maxMemType42 = 0
                post.minMemType1 = 0
                post.maxMemType1 = 0
                font["post"] = post
            nt = font["name"]
            for nid, val in {
                1: fam,
                2: "Regular",
                3: f"{fam}-Regular",
                4: f"{fam} Regular",
                6: f"{fam}-Regular",
            }.items():
                if not nt.getDebugName(nid):
                    nt.setName(val, nid, 3, 1, 0x409)
            codes = sorted(cmap)
            done = covered.setdefault(fam, set())
            if set(codes) <= done:
                continue  # 该子集用字已被前面的子集覆盖，跳过冗余文件
            done.update(codes)
            idx = counters.get(fam, 0)
            counters[fam] = idx + 1
            path = FONT_DIR / f"{fam}-{idx}.woff2"
            font.flavor = "woff2"
            font.save(path)
            faces.append((fam, path.name, ranges(codes), len(codes), path.stat().st_size))

    lines = ["/* 由 scripts/extract_fonts.py 从图书 PDF 生成，勿手改 */"]
    for fam, fname, ur, n, size in faces:
        lines.append(
            "@font-face {\n"
            f"  font-family: '{fam}';\n"
            "  font-style: normal;\n"
            "  font-weight: 400;\n"
            "  font-display: swap;\n"
            f"  src: url('./assets/fonts/{fname}') format('woff2');\n"
            f"  unicode-range: {ur};\n"
            "}"
        )
    CSS.write_text("\n".join(lines) + "\n", encoding="utf-8")
    for fam, fname, ur, n, size in faces:
        print(f"{fam:14s} {fname:18s} glyphs={n:4d} {size/1024:7.1f}KB")
    print("total KB", round(sum(f[4] for f in faces) / 1024, 1))


if __name__ == "__main__":
    main()
