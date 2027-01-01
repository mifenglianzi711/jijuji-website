import { useState } from 'react'
import fmData from '../data/frontmatter.json'
import type { FrontMatter } from '../types'
import { trad } from '../utils/trad'
import Fold from './Fold'

const fm = fmData as FrontMatter

interface Card {
  key: string
  title: string
  meta: string
  paras: string[]
  mark: string
  className?: string
  defaultOpen?: boolean
}

const CARDS: Card[] = [
  {
    key: 'whatIs',
    title: fm.whatIsTitle,
    meta: '原书导读',
    paras: fm.whatIs,
    mark: '集',
    className: 'span-2 highlight',
  },
  {
    key: 'preface',
    title: fm.prefaceTitle,
    meta: '梁瑞东 作',
    paras: fm.preface,
    mark: '序',
  },
  {
    key: 'authorBio',
    title: '作者简介',
    meta: '沈绍文',
    paras: fm.authorBio,
    mark: '傳',
    defaultOpen: true,
  },
  {
    key: 'afterword',
    title: fm.afterwordTitle,
    meta: '沈绍文 作',
    paras: fm.afterword,
    mark: '跋',
    className: 'span-2',
  },
]

function cut(text: string, max = 92): string {
  const t = text.trim()
  return t.length > max ? `${t.slice(0, max)}……` : t
}

function firstPara(lines: string[]): string {
  return lines.find((l) => l.trim() && !/^[一二三四五六七八九十]+、/.test(l)) ?? lines[0] ?? ''
}

function Paragraphs({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, i) => {
        if (/^[一二三四五六七八九十]+、/.test(line)) {
          return (
            <p key={i} className="front-subhead">
              {line}
            </p>
          )
        }
        return (
          <p key={i} className="front-para">
            {line}
          </p>
        )
      })}
    </>
  )
}

export default function FrontMatterSection() {
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(CARDS.map((c) => [c.key, !!c.defaultOpen])),
  )
  const allOpen = CARDS.every((c) => open[c.key])

  const toggleAll = () => {
    const next = !allOpen
    setOpen(Object.fromEntries(CARDS.map((c) => [c.key, next])))
  }

  return (
    <section id="front" className="section">
      <div className="wrap">
        <div className="section-head">
          <span className="sec-kicker">02</span>
          <h2>{trad('卷首')}</h2>
          <p>先懂集句，再读诗。以下是原书卷首与卷末的导读文字，按原文录入。</p>
        </div>

        <div className="front-actions">
          <button type="button" className="btn small" onClick={toggleAll}>
            {allOpen ? '全部收起' : '展开全部'}
          </button>
        </div>

        <div className="front-grid">
          {CARDS.map((c) => {
            const isOpen = !!open[c.key]
            return (
              <article
                key={c.key}
                className={`front-card ${c.className ?? ''} ${isOpen ? 'is-open' : 'is-folded'}`}
                data-mark={c.mark}
              >
                <div className="front-head">
                  <h3>{trad(c.title)}</h3>
                  <span className="front-meta">{c.meta}</span>
                </div>
                <Fold
                  open={isOpen}
                  onToggle={(v) => setOpen((s) => ({ ...s, [c.key]: v }))}
                  preview={<p className="front-para front-preview">{cut(firstPara(c.paras))}</p>}
                  expandLabel={`展开全文 · 共 ${c.paras.length} 段`}
                >
                  <Paragraphs lines={c.paras} />
                </Fold>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
