#!/usr/bin/env python3
"""从《集句集》PDF 提取结构化数据（poems.json / frontmatter.json）与 Markdown 分首文件。

用法: python3 scripts/extract.py [pdf路径]
依赖: PyMuPDF (pip install pymupdf)
"""
import json
import re
import sys
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_PDF = Path.home() / "Downloads" / "集句集145-210.pdf"
OUT_JSON = ROOT / "src" / "data"
OUT_MD = ROOT / "content" / "poems"

# 已知版面（0-indexed PDF 页）
P_COPYRIGHT = 1
P_AUTHOR = 2
P_PREFACE = 4
P_WHATIS = 6
P_FIRST_POEM = 12
P_LAST_POEM = 193  # 后记从 index 194 开始
P_AFTERWORD = 194


def squeeze(s: str) -> str:
    """去掉中文排版产生的所有空白。"""
    return re.sub(r"\s+", "", s)


def page_lines(doc, idx):
    return [ln for ln in doc[idx].get_text().splitlines() if ln.strip()]


def section_paras(doc, pages, skip_titles):
    """按版面缩进把逐行文本还原成自然段（每段首行缩进约 21pt）。"""
    paras = []
    for idx in pages:
        lines = []
        for b in doc[idx].get_text("blocks"):
            x0, y0, x1, y1, text = b[:5]
            if y1 > 585:  # 页脚页码
                continue
            for ln in text.splitlines():
                s = squeeze(ln)
                if not s or s in skip_titles or re.fullmatch(r"[IVXLC]+", s):
                    continue
                lines.append((x0, y0, s))
        if not lines:
            continue
        lines.sort(key=lambda t: (round(t[1]), t[0]))
        min_x = min(l[0] for l in lines)
        for x0, y0, s in lines:
            if x0 > min_x + 10 or not paras:
                paras.append(s)
            else:
                paras[-1] += s
    return paras


def clean_block(lines):
    """把多行中文段落合并成一个段落，去除空白与页码/书名页眉。"""
    out = []
    for ln in lines:
        s = squeeze(ln)
        if not s or s == "集句集" or re.fullmatch(r"[IVXLC0-9]+", s):
            continue
        out.append(s)
    return out


def parse_frontmatter(doc):
    fm = {}

    # 版权页
    fm["copyrightRaw"] = doc[P_COPYRIGHT].get_text().strip()

    # 作者简介
    fm["authorBio"] = section_paras(doc, [P_AUTHOR], {"作者简介", "集句集"})

    # 序——别等
    fm["prefaceTitle"] = "序——别等"
    fm["preface"] = section_paras(doc, [P_PREFACE], {"序——别等", "集句集"})

    # 何谓集句诗
    fm["whatIsTitle"] = "何谓集句诗"
    fm["whatIs"] = section_paras(doc, [P_WHATIS], {"何谓集句诗", "集句集"})

    # 后记（跨两页）
    fm["afterwordTitle"] = "后记"
    fm["afterword"] = section_paras(
        doc, [P_AFTERWORD, P_AFTERWORD + 1], {"后记", "集句集"}
    )
    return fm


def parse_poems(doc):
    # 拼接诗歌区全部页面文本，保留换行
    chunks = []
    for idx in range(P_FIRST_POEM, P_LAST_POEM + 1):
        chunks.append(doc[idx].get_text())
    raw = "\n".join(chunks)

    # 以 “N、标题” 为分首锚点（行首）
    parts = re.split(r"(?m)^\s*(\d{1,2})、([^\n]+)\n", raw)
    # parts[0] 为第一首之前的空串；之后按 3 个一组
    poems = []
    for i in range(1, len(parts), 3):
        num = int(parts[i])
        title = squeeze(parts[i + 1])
        body = parts[i + 2]
        poems.append(build_poem(num, title, body))
    return poems


def build_poem(num, title, body):
    # 拆出诗歌行
    m = re.search(r"————\s*【逐句溯源】", body)
    head = body[: m.start()] if m else body
    rest = body[m.start():] if m else ""

    # 去掉页眉行（页码 / 集句集 / 解析标记行之前的杂项）
    head_lines = []
    for ln in head.splitlines():
        s = squeeze(ln)
        if not s or s == "集句集" or re.fullmatch(r"\d{1,3}", s):
            continue
        head_lines.append(s)
    lines = []
    for l in head_lines:
        for seg in re.split(r"[，。；！？]", l):
            if seg:
                lines.append(seg)

    # 溯源块
    src_block = ""
    if rest:
        m2 = re.search(r"【逐句溯源】(.*?)(?:【集句解析】|$)", rest, re.S)
        if m2:
            src_block = squeeze(m2.group(1))
    sources = []
    for m in re.finditer(r"句(\d)：(.+?)出处：(.+?)。", src_block):
        order = int(m.group(1))
        line_raw = m.group(2)
        parts = m.group(3).split("，")
        if len(parts) >= 3:
            work, author, dynasty = "，".join(parts[:-2]), parts[-2], parts[-1]
        elif len(parts) == 2:
            work, author, dynasty = parts[0], parts[1], ""
        else:
            work, author, dynasty = parts[0], "", ""
        # 诗句本身以正文为准；溯源行允许有 PDF 抓取残留（如末尾多字）
        poem_line = lines[order - 1] if 0 < order <= len(lines) else line_raw
        if not line_raw.startswith(poem_line):
            poem_line = line_raw
        sources.append(
            {
                "order": order,
                "line": poem_line,
                "work": work,
                "author": author,
                "dynasty": dynasty,
            }
        )

    # 解析块
    analysis = ""
    m3 = re.search(r"【集句解析】(.*)$", rest, re.S)
    if m3:
        analysis = "".join(clean_block(m3.group(1).splitlines()))
        # 解析可能串入下一首前的页眉（已被分首锚点切开，一般不会）

    return {
        "num": num,
        "title": title,
        "lines": lines,
        "sources": sources,
        "analysis": analysis,
    }


def to_md(p):
    out = [f"# {p['num']}、{p['title']}", ""]
    out.append("　".join(p["lines"][:2]))
    out.append("　".join(p["lines"][2:]))
    out.append("")
    out.append("## 逐句溯源")
    out.append("")
    for s in p["sources"]:
        tail = "，".join(x for x in (s["author"], s["dynasty"]) if x)
        out.append(
            f"- 句{s['order']}：{s['line']} —— "
            + (f"{s['work']}，{tail}。" if tail else (f"{s['work']}。" if s["work"] else ""))
        )
    out.append("")
    out.append("## 集句解析")
    out.append("")
    out.append(p["analysis"])
    out.append("")
    return "\n".join(out)


def main():
    pdf = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PDF
    doc = fitz.open(str(pdf))
    fm = parse_frontmatter(doc)
    poems = parse_poems(doc)

    # 校验
    problems = []
    for p in poems:
        if len(p["lines"]) != 4:
            problems.append(f"{p['num']} {p['title']}: 行数 {len(p['lines'])}")
        if len(p["sources"]) != 4:
            problems.append(f"{p['num']} {p['title']}: 溯源 {len(p['sources'])} 条")
        else:
            for s, src in zip(p["lines"], p["sources"]):
                if s != src["line"]:
                    problems.append(
                        f"{p['num']} {p['title']} 句{src['order']} 不一致: 诗[{s}] vs 源[{src['line']}]"
                    )
                if not src["author"] and "暂未考订" not in src["work"]:
                    problems.append(f"{p['num']} {p['title']} 句{src['order']} 缺作者")
        if not p["analysis"]:
            problems.append(f"{p['num']} {p['title']}: 缺解析")

    OUT_JSON.mkdir(parents=True, exist_ok=True)
    (OUT_JSON / "poems.json").write_text(
        json.dumps(poems, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    (OUT_JSON / "frontmatter.json").write_text(
        json.dumps(fm, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    OUT_MD.mkdir(parents=True, exist_ok=True)
    for p in poems:
        (OUT_MD / f"{p['num']:02d}-{p['title']}.md").write_text(
            to_md(p), encoding="utf-8"
        )

    print(f"poems: {len(poems)}  problems: {len(problems)}")
    for x in problems[:30]:
        print("  !", x)
    print("frontmatter chars:", {k: len(v) for k, v in fm.items() if k != "copyrightRaw"})


if __name__ == "__main__":
    main()
