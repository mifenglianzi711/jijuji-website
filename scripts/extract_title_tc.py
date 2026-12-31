#!/usr/bin/env python3
"""标题繁体宋体支持：生成繁简映射 + 从思源宋体繁体（OFL 免费商用）挑子集。

1. 用 opencc s2t 把全站标题转繁体，输出 src/data/trad.json（整串优先、逐字兜底）。
2. 解析 @fontsource/noto-serif-tc 的 400.css，只拷贝覆盖标题用字的 woff2 子集，
   生成 src/fonts-tc.css（family: TitleSongTC），避免整包几 MB 进仓库。
"""
import json
import re
import shutil
from pathlib import Path

from opencc import OpenCC

ROOT = Path(__file__).resolve().parent.parent
PKG = ROOT / "node_modules" / "@fontsource" / "noto-serif-tc"
FONT_DIR = ROOT / "src" / "assets" / "fonts"

FIXED = [
    "读诗",
    "卷首",
    "试笔",
    "出处考",
    "作者简介",
    "我的集句",
    "沈绍文 集句诗集",
    "集句集",
]


def main():
    cc = OpenCC("s2t")
    poems = json.loads((ROOT / "src" / "data" / "poems.json").read_text("utf-8"))
    fm = json.loads((ROOT / "src" / "data" / "frontmatter.json").read_text("utf-8"))
    originals = FIXED + [p["title"] for p in poems] + [
        fm["prefaceTitle"],
        fm["whatIsTitle"],
        fm["afterwordTitle"],
    ]
    strings = {}
    for s in originals:
        t = cc.convert(s)
        if t != s:
            strings[s] = t
    charset = set("".join(strings.values())) | set("".join(originals))
    chars = {}
    for ch in sorted(set("".join(originals))):
        t = cc.convert(ch)
        if t != ch and len(t) == 1:
            chars[ch] = t
    (ROOT / "src" / "data" / "trad.json").write_text(
        json.dumps({"strings": strings, "chars": chars}, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )

    css = (PKG / "400.css").read_text("utf-8")
    faces = []
    n = 0
    for block in re.findall(r"@font-face\s*{([^}]+)}", css):
        m_url = re.search(r"url\(['\"]?\./files/([^'\")]+)['\"]?\)", block)
        m_ur = re.search(r"unicode-range:\s*([^;]+);", block)
        if not m_url or not m_ur:
            continue
        ranges = []
        for part in m_ur.group(1).split(","):
            part = part.strip().replace("U+", "")
            if "-" in part:
                a, b = part.split("-")
                ranges.append((int(a, 16), int(b, 16)))
            else:
                ranges.append((int(part, 16), int(part, 16)))
        if not any(lo <= ord(c) <= hi for c in charset for lo, hi in ranges):
            continue
        src = PKG / "files" / m_url.group(1)
        dst = FONT_DIR / f"tc-{n}.woff2"
        shutil.copyfile(src, dst)
        faces.append((dst.name, m_ur.group(1).strip(), dst.stat().st_size))
        n += 1

    lines = ["/* 由 scripts/extract_title_tc.py 生成，勿手改 */"]
    for fname, ur, _size in faces:
        lines.append(
            "@font-face {\n"
            "  font-family: 'TitleSongTC';\n"
            "  font-style: normal;\n"
            "  font-weight: 400;\n"
            "  font-display: swap;\n"
            f"  src: url('./assets/fonts/{fname}') format('woff2');\n"
            f"  unicode-range: {ur};\n"
            "}"
        )
    (ROOT / "src" / "fonts-tc.css").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("strings", len(strings), "chars", len(chars), "charset", len(charset))
    print("faces", len(faces), "total KB", round(sum(f[2] for f in faces) / 1024, 1))


if __name__ == "__main__":
    main()
