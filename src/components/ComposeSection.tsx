import { useEffect, useState } from 'react'
import poemsData from '../data/poems.json'
import type { MyWork, Poem, WallWork } from '../types'
import { loadWorks, saveWorks } from '../utils/storage'
import { speakSegments, speechSupported, stopSpeaking } from '../utils/speech'
import { trad } from '../utils/trad'
import { WALL_PAGE, fetchWall, postWall } from '../utils/wall'
import { WALL_ENABLED } from '../data/supabase'

const emptySources = () => [0, 1, 2, 3].map(() => ({ work: '', author: '', dynasty: '' }))

type SourceMap = { work: string; author: string; dynasty: string }
type Verse = {
  title: string
  lines: string[]
  sources: SourceMap[]
  analysis: string
}

const poems = poemsData as Poem[]
const DEMO = poems[0]
const TOTAL_LINES = poems.reduce((n, p) => n + p.lines.length, 0)

/** 书里全部原句 + 出处，供「借一句」抽用 */
const ALL_LINES: { line: string; work: string; author: string; dynasty: string }[] = poems.flatMap((p) =>
  p.lines.map((line, i) => {
    const src = p.sources.find((x) => x.order === i + 1) ?? p.sources[i]
    return {
      line,
      work: src?.work ?? '',
      author: src?.author ?? '',
      dynasty: src?.dynasty ?? '',
    }
  }),
)

function formatWork(w: Verse): string {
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

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const md = `${d.getMonth() + 1}月${d.getDate()}日`
  return d.getFullYear() === new Date().getFullYear() ? md : `${d.getFullYear()}年${md}`
}

const wallKey = (id: number) => `wall-${id}`

export default function ComposeSection() {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [lines, setLines] = useState(['', '', '', ''])
  const [sources, setSources] = useState(emptySources)
  const [analysis, setAnalysis] = useState('')
  const [works, setWorks] = useState<MyWork[]>(() => loadWorks())
  const [message, setMessage] = useState('')
  const [speakingId, setSpeakingId] = useState('')
  const [hint, setHint] = useState('')
  const [demoOpen, setDemoOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [wall, setWall] = useState<WallWork[]>([])
  const [wallState, setWallState] = useState<'loading' | 'ready' | 'error'>(WALL_ENABLED ? 'loading' : 'ready')
  const [wallMore, setWallMore] = useState(false)
  const [wallMoreLoading, setWallMoreLoading] = useState(false)

  useEffect(() => {
    if (!WALL_ENABLED) return
    let alive = true
    fetchWall(0)
      .then((rows) => {
        if (!alive) return
        setWall(rows)
        setWallMore(rows.length >= WALL_PAGE)
        setWallState('ready')
      })
      .catch(() => {
        if (alive) setWallState('error')
      })
    return () => {
      alive = false
    }
  }, [])

  const loadMore = async () => {
    if (wallMoreLoading) return
    setWallMoreLoading(true)
    try {
      const rows = await fetchWall(wall.length)
      setWall((cur) => {
        const seen = new Set(cur.map((w) => w.id))
        return [...cur, ...rows.filter((w) => !seen.has(w.id))]
      })
      setWallMore(rows.length >= WALL_PAGE)
    } catch {
      // 加载更多失败时保留已有列表，按钮可再点一次
    } finally {
      setWallMoreLoading(false)
    }
  }

  const updateLine = (i: number, v: string) => {
    setLines((cur) => cur.map((x, idx) => (idx === i ? v : x)))
  }
  const updateSource = (i: number, key: 'work' | 'author' | 'dynasty', v: string) => {
    setSources((cur) => cur.map((s, idx) => (idx === i ? { ...s, [key]: v } : s)))
  }

  const save = async () => {
    if (submitting) return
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
    const cleanSources = sources.map((s) => ({
      work: s.work.trim(),
      author: s.author.trim(),
      dynasty: s.dynasty.trim(),
    }))
    const cleanAnalysis = analysis.trim()
    const cleanAuthor = author.trim()
    const work: MyWork = {
      id: `${Date.now()}`,
      title: t,
      lines: cleanLines,
      sources: cleanSources,
      analysis: cleanAnalysis,
      createdAt: Date.now(),
    }
    const next = [work, ...works]
    setWorks(next)
    saveWorks(next)
    setTitle('')
    setLines(['', '', '', ''])
    setSources(emptySources())
    setAnalysis('')
    setHint('')

    if (!WALL_ENABLED) {
      setMessage('已存入「我的集句」，只保存在你这台设备的浏览器里。')
      return
    }

    setSubmitting(true)
    setMessage('正在贴到集句墙…')
    try {
      const posted = await postWall({
        title: t,
        lines: cleanLines,
        sources: cleanSources,
        analysis: cleanAnalysis,
        author: cleanAuthor,
      })
      setWall((cur) => [posted, ...cur.filter((w) => w.id !== posted.id)])
      setWallState('ready')
      setMessage('已存入「我的集句」，并贴上了集句墙，所有人都能看到。')
    } catch {
      setMessage(
        `已存入「我的集句」。集句墙暂时没连上，这首没能贴上去（${t}）。`,
      )
    } finally {
      setSubmitting(false)
    }
  }

  const borrow = () => {
    const idx = lines.findIndex((l) => !l.trim())
    if (idx < 0) {
      setHint(WALL_ENABLED ? '四句都齐了，直接点「存入并贴到集句墙」吧。' : '四句都齐了，直接点「存入我的集句」吧。')
      return
    }
    const used = new Set(lines.map((l) => l.trim()).filter(Boolean))
    const pool = ALL_LINES.filter((x) => !used.has(x.line))
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (!pick) return
    updateLine(idx, pick.line)
    updateSource(idx, 'work', pick.work)
    updateSource(idx, 'author', pick.author)
    updateSource(idx, 'dynasty', pick.dynasty)
    const from = [pick.dynasty, pick.author].filter(Boolean).join(' · ')
    setHint(`第 ${idx + 1} 句借自 ${from}${pick.work}，出处已帮你填好。`)
  }

  const remove = (id: string) => {
    if (speakingId === id) {
      stopSpeaking()
      setSpeakingId('')
    }
    const next = works.filter((w) => w.id !== id)
    setWorks(next)
    saveWorks(next)
    setMessage(WALL_ENABLED ? '已从「我的集句」删除（集句墙上的那一首不受影响）。' : '已从「我的集句」删除。')
  }

  const speak = (id: string, verse: string[]) => {
    if (speakingId === id) {
      stopSpeaking()
      setSpeakingId('')
      return
    }
    setSpeakingId(id)
    speakSegments(verse, {
      rate: 0.95,
      onDone: () => setSpeakingId(''),
      onError: () => setSpeakingId(''),
    })
  }

  const copy = async (w: Verse) => {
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
        <span className="sec-kicker">06</span>
        <h2>{trad('试笔')}</h2>
        <p>
          {WALL_ENABLED
            ? '照书里的规矩自己拼一首：先定题，再各取古人一句凑成四句，逐句写明出处。写好后存入「我的集句」，并贴到下面的集句墙给所有人看。'
            : '照书里的规矩自己拼一首：先定题，再各取古人一句凑成四句，逐句写明出处。写好存下来，可朗读、可复制。'}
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
          <div className="compose-hint">
            <div className="compose-hint-head">
              <span className="block-label">{trad('怎么集一首')}</span>
              <span className="compose-hint-note">
                不用自己作诗：书里 {poems.length} 首、{TOTAL_LINES} 句，句句可以借。
              </span>
            </div>
            <ol className="compose-steps">
              <li>
                <b>一</b>定题：两个字就够，如「秋思」
              </li>
              <li>
                <b>二</b>借句：四句各取古人一句，凑成起承转合
              </li>
              <li>
                <b>三</b>标出处：朝代、作者、篇名，记不全可只写作者
              </li>
            </ol>
            <div className="compose-hint-actions">
              <button type="button" className="btn small" onClick={borrow}>
                ✦ {trad('借一句开头')}
              </button>
              <button type="button" className="btn small" onClick={() => setDemoOpen((v) => !v)}>
                {demoOpen ? trad('收起范例') : trad('看个范例')}
              </button>
              {hint && <span className="form-msg">{hint}</span>}
            </div>
            {demoOpen && (
              <div className="compose-demo">
                <div className="compose-demo-head">
                  <span className="compose-demo-title">《{trad(DEMO.title)}》</span>
                  <span className="essays-count">
                    书里第 {DEMO.num} 首 · {DEMO.lines.length} 句借自古人
                  </span>
                </div>
                <div className="compose-demo-lines">
                  {DEMO.lines.map((l, i) => {
                    const src = DEMO.sources.find((x) => x.order === i + 1) ?? DEMO.sources[i]
                    return (
                      <div key={i} className="compose-demo-line">
                        <span>{l}</span>
                        <em>{src ? `${src.dynasty} · ${src.author}${src.work}` : ''}</em>
                      </div>
                    )
                  })}
                </div>
                <p className="compose-demo-foot">
                  {WALL_ENABLED
                    ? '照这个样式来：先摆四句，再逐句写明出处，最后用几句话说说四句怎么起承转合。写好点「存入并贴到集句墙」，大家都能看到。'
                    : '照这个样式来：先摆四句，再逐句写明出处，最后用几句话说说四句怎么起承转合。存在这里只留给自己看，不用怕写不好。'}
                </p>
              </div>
            )}
          </div>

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

          {WALL_ENABLED && (
            <div className="field">
              <label htmlFor="c-author">署名（选填，会公开显示在集句墙上）</label>
              <input
                id="c-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="可不填，默认「无名氏」"
                maxLength={20}
              />
            </div>
          )}

          <div className="field">
            <label>四句诗</label>
            <div className="line-inputs">
              {lines.map((l, i) => (
                <input
                  key={i}
                  type="text"
                  value={l}
                  onChange={(e) => updateLine(i, e.target.value)}
                  placeholder={`第 ${i + 1} 句 · 借古人的一句`}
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
              maxLength={300}
              placeholder="如：首句起，次句承，三句转，末句合——说说四句为什么这样拼。"
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={submitting}>
              {!WALL_ENABLED ? '存入我的集句' : submitting ? '正在贴到集句墙…' : '存入并贴到集句墙'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setTitle('')
                setAuthor('')
                setLines(['', '', '', ''])
                setSources(emptySources())
                setAnalysis('')
                setMessage('')
                setHint('')
              }}
            >
              清空
            </button>
            {message && <span className="form-msg">{message}</span>}
          </div>
        </form>

        <div className="works">
          <h3 className="works-title">{trad('我的集句')}（{works.length}）</h3>
          <p className="works-note">这一栏存在你这台设备的浏览器里，只给自己看。</p>
          {works.length === 0 && (
            <p className="empty">
              {WALL_ENABLED
                ? '还没有存下的作品。左边写好一首，点「存入并贴到集句墙」，它就会留在这里，下次打开还在。'
                : '还没有存下的作品。左边写好一首，点「存入我的集句」，它就会留在这里，下次打开还在。'}
            </p>
          )}
          {works.map((w) => (
            <article key={w.id} className="work-card">
              <div className="work-head">
                <h4>{trad(w.title)}</h4>
                <div className="work-actions">
                  {speechSupported && (
                    <button type="button" className="btn small" onClick={() => speak(w.id, w.lines)}>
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

      {WALL_ENABLED && (
      <div className="wall">
        <div className="wall-head">
          <div>
            <h3 className="works-title">
              {trad('集句墙')}
              {wallState === 'ready' && (
                <span className="wall-count">
                  {wall.length}
                  {wallMore ? '+' : ''} 首
                </span>
              )}
            </h3>
            <p className="wall-sub">
              大家贴在这里的集句，最新在前。你写好的诗存入后也会贴到墙上，所有人都能看到。
            </p>
          </div>
          {wallState === 'ready' && wallMore && (
            <button type="button" className="btn small" onClick={loadMore} disabled={wallMoreLoading}>
              {wallMoreLoading ? '正在加载…' : '加载更多'}
            </button>
          )}
        </div>

        {wallState === 'loading' && <p className="empty">正在揭开集句墙…</p>}
        {wallState === 'error' && (
          <p className="empty">
            集句墙暂时没连上，过会儿再来看看。你写的诗可以先存在「我的集句」。
          </p>
        )}
        {wallState === 'ready' && wall.length === 0 && (
          <p className="empty">墙上还空着，等你来贴第一首。</p>
        )}

        {wall.length > 0 && (
          <div className="wall-grid">
            {wall.map((w) => {
              const key = wallKey(w.id)
              return (
                <article key={w.id} className="wall-card">
                  <div className="work-head">
                    <h4>{trad(w.title)}</h4>
                    <div className="work-actions">
                      {speechSupported && (
                        <button type="button" className="btn small" onClick={() => speak(key, w.lines)}>
                          {speakingId === key ? '◼ 停止' : '▶ 朗读'}
                        </button>
                      )}
                      <button type="button" className="btn small" onClick={() => copy(w)}>
                        复制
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
                  <div className="wall-meta">
                    <span className="wall-by">{w.author ? trad(w.author) : trad('无名氏')}</span>
                    <span>{formatDate(w.created_at)}</span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
      )}
      </div>
    </section>
  )
}
