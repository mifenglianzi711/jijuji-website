import { useState } from 'react'
import type { MyWork } from '../types'
import { loadWorks, saveWorks } from '../utils/storage'
import { speakSegments, speechSupported, stopSpeaking } from '../utils/speech'
import { trad } from '../utils/trad'

const emptySources = () => [0, 1, 2, 3].map(() => ({ work: '', author: '', dynasty: '' }))

function formatWork(w: MyWork): string {
  const src = w.sources
    .map((s, i) => {
      const tail = [s.work, s.author, s.dynasty].map((x) => x.trim()).filter(Boolean).join('，')
      if (!tail) return ''
      return `句${i + 1}：${w.lines[i]} —— ${tail}`
    })
    .filter(Boolean)
  return [
    `《${w.title}》`,
    `${w.lines[0]}，${w.lines[1]}。`,
    `${w.lines[2]}，${w.lines[3]}。`,
    '',
    src.length ? `逐句溯源：\n${src.join('\n')}` : '',
    w.analysis.trim() ? `集句解析：\n${w.analysis.trim()}` : '',
  ]
    .filter((x) => x !== '')
    .join('\n')
}

export default function ComposeSection() {
  const [title, setTitle] = useState('')
  const [lines, setLines] = useState(['', '', '', ''])
  const [sources, setSources] = useState(emptySources)
  const [analysis, setAnalysis] = useState('')
  const [works, setWorks] = useState<MyWork[]>(() => loadWorks())
  const [message, setMessage] = useState('')
  const [speakingId, setSpeakingId] = useState('')

  const updateLine = (i: number, v: string) => {
    setLines((cur) => cur.map((x, idx) => (idx === i ? v : x)))
  }
  const updateSource = (i: number, key: 'work' | 'author' | 'dynasty', v: string) => {
    setSources((cur) => cur.map((s, idx) => (idx === i ? { ...s, [key]: v } : s)))
  }

  const save = () => {
    const t = title.trim()
    if (!t) {
      setMessage('先给这首集句起个题。')
      return
    }
    const cleanLines = lines.map((l) => l.trim())
    const missing = cleanLines.findIndex((l) => !l)
    if (missing >= 0) {
      setMessage(`第 ${missing + 1} 句还空着，把四句填齐再存。`)
      return
    }
    const work: MyWork = {
      id: `${Date.now()}`,
      title: t,
      lines: cleanLines,
      sources: sources.map((s) => ({
        work: s.work.trim(),
        author: s.author.trim(),
        dynasty: s.dynasty.trim(),
      })),
      analysis: analysis.trim(),
      createdAt: Date.now(),
    }
    const next = [work, ...works]
    setWorks(next)
    saveWorks(next)
    setTitle('')
    setLines(['', '', '', ''])
    setSources(emptySources())
    setAnalysis('')
    setMessage('已存入「我的集句」，只保存在你这台设备的浏览器里。')
  }

  const remove = (id: string) => {
    if (speakingId === id) {
      stopSpeaking()
      setSpeakingId('')
    }
    const next = works.filter((w) => w.id !== id)
    setWorks(next)
    saveWorks(next)
    setMessage('已从「我的集句」删除。')
  }

  const speak = (w: MyWork) => {
    if (speakingId === w.id) {
      stopSpeaking()
      setSpeakingId('')
      return
    }
    setSpeakingId(w.id)
    speakSegments(w.lines, {
      rate: 0.95,
      onDone: () => setSpeakingId(''),
      onError: () => setSpeakingId(''),
    })
  }

  const copy = async (w: MyWork) => {
    const text = formatWork(w)
    let ok = false
    try {
      await navigator.clipboard.writeText(text)
      ok = true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        ta.remove()
        ok = true
      } catch {
        ok = false
      }
    }
    setMessage(ok ? `已复制《${w.title}》的全文。` : '复制没有成功，可以长按文字手动复制。')
  }

  return (
    <section id="compose" className="section">
      <div className="wrap">
      <div className="section-head">
        <span className="sec-kicker">05</span>
        <h2>{trad('试笔')}</h2>
        <p>
          照书里的规矩自己拼一首：先定题，再各取古人一句凑成四句，逐句写明出处。写好存下来，可朗读、可复制。
        </p>
      </div>

      <div className="compose-grid">
        <form
          className="compose-form"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <div className="field">
            <label htmlFor="c-title">题</label>
            <input
              id="c-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给这首集句起个题目，如：秋思"
              maxLength={20}
            />
          </div>

          <div className="field">
            <label>四句诗</label>
            <div className="line-inputs">
              {lines.map((l, i) => (
                <input
                  key={i}
                  type="text"
                  value={l}
                  onChange={(e) => updateLine(i, e.target.value)}
                  placeholder={`第 ${i + 1} 句（古人的原句，七言）`}
                  maxLength={20}
                  aria-label={`第 ${i + 1} 句`}
                />
              ))}
            </div>
          </div>

          <div className="field">
            <label>逐句溯源（可只填作者，出处不记得可空着）</label>
            <div className="src-inputs">
              {sources.map((s, i) => (
                <div key={i} className="src-input-row">
                  <span className="src-idx">句{i + 1}</span>
                  <input
                    type="text"
                    value={s.work}
                    onChange={(e) => updateSource(i, 'work', e.target.value)}
                    placeholder="篇名"
                    maxLength={30}
                    aria-label={`第 ${i + 1} 句篇名`}
                  />
                  <input
                    type="text"
                    value={s.author}
                    onChange={(e) => updateSource(i, 'author', e.target.value)}
                    placeholder="作者"
                    maxLength={12}
                    aria-label={`第 ${i + 1} 句作者`}
                  />
                  <input
                    type="text"
                    value={s.dynasty}
                    onChange={(e) => updateSource(i, 'dynasty', e.target.value)}
                    placeholder="朝代"
                    maxLength={6}
                    aria-label={`第 ${i + 1} 句朝代`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="c-ana">集句解析（选填）</label>
            <textarea
              id="c-ana"
              value={analysis}
              onChange={(e) => setAnalysis(e.target.value)}
              rows={4}
              placeholder="写几句：四句如何起承转合，为什么这样拼。"
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary">
              存入我的集句
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setTitle('')
                setLines(['', '', '', ''])
                setSources(emptySources())
                setAnalysis('')
                setMessage('')
              }}
            >
              清空
            </button>
            {message && <span className="form-msg">{message}</span>}
          </div>
        </form>

        <div className="works">
          <h3 className="works-title">{trad('我的集句')}（{works.length}）</h3>
          {works.length === 0 && (
            <p className="empty">
              还没有存下的作品。左边写好一首，点「存入我的集句」，它就会留在这里，下次打开还在。
            </p>
          )}
          {works.map((w) => (
            <article key={w.id} className="work-card">
              <div className="work-head">
                <h4>{trad(w.title)}</h4>
                <div className="work-actions">
                  {speechSupported && (
                    <button type="button" className="btn small" onClick={() => speak(w)}>
                      {speakingId === w.id ? '◼ 停止' : '▶ 朗读'}
                    </button>
                  )}
                  <button type="button" className="btn small" onClick={() => copy(w)}>
                    复制
                  </button>
                  <button type="button" className="btn small danger" onClick={() => remove(w.id)}>
                    删除
                  </button>
                </div>
              </div>
              <div className="work-verse">
                <p>
                  {w.lines[0]}，{w.lines[1]}。
                </p>
                <p>
                  {w.lines[2]}，{w.lines[3]}。
                </p>
              </div>
              {w.sources.some((s) => s.work || s.author || s.dynasty) && (
                <ul className="work-src">
                  {w.sources.map((s, i) => {
                    const tail = [s.work, s.author, s.dynasty].filter(Boolean).join('，')
                    return tail ? (
                      <li key={i}>
                        句{i + 1}：{w.lines[i]} —— {tail}
                      </li>
                    ) : null
                  })}
                </ul>
              )}
              {w.analysis && <p className="work-ana">{w.analysis}</p>}
            </article>
          ))}
        </div>
      </div>
      </div>
    </section>
  )
}
