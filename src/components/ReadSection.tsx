import { useEffect, useMemo, useRef, useState } from 'react'
import poemsData from '../data/poems.json'
import type { Poem } from '../types'
import PoemReader from './PoemReader'
import { trad } from '../utils/trad'

const poems = poemsData as Poem[]
const DYNASTIES = ['唐', '宋', '元', '明', '清']

export default function ReadSection() {
  const [selected, setSelected] = useState(1)
  const [query, setQuery] = useState('')
  const [dynasty, setDynasty] = useState('全部')
  const [author, setAuthor] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim()
    return poems.filter((p) => {
      if (dynasty !== '全部' && !p.sources.some((s) => s.dynasty === dynasty)) return false
      if (author && !p.sources.some((s) => s.author === author)) return false
      if (q) {
        const hay = [
          p.title,
          ...p.lines,
          ...p.sources.flatMap((s) => [s.work, s.author]),
          p.analysis,
        ].join('')
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [query, dynasty, author])

  const poem = poems.find((p) => p.num === selected) ?? poems[0]

  // 筛选变化后，若当前首不在结果里，自动跳到结果第一首
  useEffect(() => {
    if (filtered.length && !filtered.some((p) => p.num === selected)) {
      setSelected(filtered[0].num)
    }
  }, [filtered, selected])

  // 只在目录框内部滚动到选中项，别把整页带下去（首屏会被卷走）
  const listRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const el = list.querySelector<HTMLElement>('.cat-item.active')
    if (!el) return
    const lr = list.getBoundingClientRect()
    const er = el.getBoundingClientRect()
    if (er.top < lr.top) list.scrollTop += er.top - lr.top
    else if (er.bottom > lr.bottom) list.scrollTop += er.bottom - lr.bottom
  }, [selected, filtered])

  return (
    <section id="read" className="section">
      <div className="wrap">
      <div className="section-head">
        <span className="sec-kicker">一</span>
        <h2>{trad('读诗')}</h2>
        <p>全书 91 首，完整收录。从目录点开任意一首，右侧看诗句、逐句溯源与集句解析，可整首朗读。</p>
      </div>

      <div className="read-grid">
        <aside className="catalog" aria-label="诗目录">
          <div className="cat-search">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索题名、诗句、作者、出处…"
              aria-label="搜索诗"
            />
          </div>
          <div className="chips" role="group" aria-label="按朝代筛选">
            {['全部', ...DYNASTIES].map((d) => (
              <button
                key={d}
                type="button"
                className={`chip ${dynasty === d ? 'active' : ''}`}
                onClick={() => setDynasty(d)}
              >
                {d}
              </button>
            ))}
          </div>
          {(query || dynasty !== '全部' || author) && (
            <div className="cat-meta">
              <span>
                共 {filtered.length} 首
                {author && ` · 作者：${author}`}
              </span>
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setQuery('')
                  setDynasty('全部')
                  setAuthor('')
                }}
              >
                清除筛选
              </button>
            </div>
          )}
          <div className="cat-list" role="list" ref={listRef}>
            {filtered.length === 0 && <p className="empty">没有符合条件的诗，试试别的关键词。</p>}
            {filtered.map((p) => (
              <button
                key={p.num}
                type="button"
                role="listitem"
                data-active={p.num === selected ? '1' : '0'}
                className={`cat-item ${p.num === selected ? 'active' : ''}`}
                onClick={() => setSelected(p.num)}
              >
                <span className="cat-num">{String(p.num).padStart(2, '0')}</span>
                <span className="cat-title">{p.title}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn random-btn"
            onClick={() => {
              const pool = filtered.length ? filtered : poems
              const p = pool[Math.floor(Math.random() * pool.length)]
              setSelected(p.num)
            }}
          >
            随手翻一首
          </button>
        </aside>

        <PoemReader
          poem={poem}
          onPrev={() => setSelected(Math.max(1, poem.num - 1))}
          onNext={() => setSelected(Math.min(poems.length, poem.num + 1))}
          onPickAuthor={(name) => {
            setAuthor((cur) => (cur === name ? '' : name))
            setDynasty('全部')
          }}
        />
      </div>
      </div>
    </section>
  )
}
