import { useEffect, useRef, useState } from 'react'
import type { Poem } from '../types'
import {
  recitationSupported,
  setRecitationRate,
  speakAnalysis as playAnalysis,
  speakPoem as playPoem,
  stopSpeaking,
} from '../utils/speech'
import { trad } from '../utils/trad'
import Fold from './Fold'

interface Props {
  poem: Poem
  onPrev: () => void
  onNext: () => void
  onPickAuthor: (name: string) => void
}

type Mode = 'idle' | 'poem' | 'analysis'

const RATES: { label: string; value: number }[] = [
  { label: '慢', value: 0.75 },
  { label: '适中', value: 0.95 },
  { label: '快', value: 1.15 },
]

const TOTAL = 91
const LINE_NO = ['一', '二', '三', '四']
const DYN_CLASS: Record<string, string> = {
  唐: 'dyn-tang',
  宋: 'dyn-song',
  元: 'dyn-yuan',
  明: 'dyn-ming',
  清: 'dyn-qing',
}

function previewOf(text: string, max = 78): string {
  const t = text.trim()
  return t.length > max ? `${t.slice(0, max)}……` : t
}

export default function PoemReader({ poem, onPrev, onNext, onPickAuthor }: Props) {
  const [mode, setMode] = useState<Mode>('idle')
  const [activeLine, setActiveLine] = useState(-1)
  const [rate, setRate] = useState(0.95)
  const [scale, setScale] = useState(1)
  const [error, setError] = useState('')
  const [analysisOpen, setAnalysisOpen] = useState(false)
  const readerRef = useRef<HTMLElement | null>(null)

  // 切换诗作时停止朗读并复位
  useEffect(() => {
    stopSpeaking()
    setMode('idle')
    setActiveLine(-1)
    setError('')
    setAnalysisOpen(false)
  }, [poem.num])

  useEffect(() => {
    return () => stopSpeaking()
  }, [])

  // 语速切换立即作用到正在播放的音频
  useEffect(() => {
    setRecitationRate(rate)
  }, [rate])

  const speakPoem = () => {
    setError('')
    if (mode === 'poem') {
      stopSpeaking()
      setMode('idle')
      setActiveLine(-1)
      return
    }
    setMode('poem')
    playPoem(poem.num, poem.lines.length, {
      rate,
      onSegment: (i) => setActiveLine(i),
      onDone: () => {
        setMode('idle')
        setActiveLine(-1)
      },
      onError: (msg) => {
        setError(msg)
        setMode('idle')
        setActiveLine(-1)
      },
    })
  }

  const speakAnalysis = () => {
    setError('')
    if (mode === 'analysis') {
      stopSpeaking()
      setMode('idle')
      return
    }
    setActiveLine(-1)
    setAnalysisOpen(true) // 要听解析，先把折起的全文打开
    setMode('analysis')
    playAnalysis(poem.num, {
      rate,
      onDone: () => setMode('idle'),
      onError: (msg) => {
        setError(msg)
        setMode('idle')
      },
    })
  }

  const stop = () => {
    stopSpeaking()
    setMode('idle')
    setActiveLine(-1)
  }

  // 切到下一首时把阅读区滚回可见位置（窄屏有用）
  const go = (fn: () => void) => {
    fn()
    readerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const authorCount = new Set(poem.sources.map((s) => s.author).filter(Boolean)).size

  return (
    <article className="reader" ref={readerRef}>
      <div className="reader-head">
        <div className="reader-title">
          <span className="num-badge">第 {String(poem.num).padStart(2, '0')} 首</span>
          <h3>{trad(poem.title)}</h3>
        </div>
        <div className="reader-tools">
          <div className="tool-group" role="group" aria-label="朗读">
            <button
              type="button"
              className={`btn ${mode === 'poem' ? 'active' : ''}`}
              onClick={speakPoem}
              disabled={!recitationSupported}
            >
              {mode === 'poem' ? '◼ 朗诵中' : '▶ 朗诵诗'}
            </button>
            <button
              type="button"
              className={`btn ${mode === 'analysis' ? 'active' : ''}`}
              onClick={speakAnalysis}
              disabled={!recitationSupported}
            >
              {mode === 'analysis' ? '◼ 朗读中' : '▶ 朗读解析'}
            </button>
            {mode !== 'idle' && (
              <button type="button" className="btn" onClick={stop}>
                停止
              </button>
            )}
          </div>
          <div className="tool-group" role="group" aria-label="语速">
            <span className="tool-label">语速</span>
            {RATES.map((r) => (
              <button
                key={r.value}
                type="button"
                className={`chip ${rate === r.value ? 'active' : ''}`}
                onClick={() => setRate(r.value)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="tool-group" role="group" aria-label="字号">
            <span className="tool-label">字号</span>
            <button
              type="button"
              className="chip"
              onClick={() => setScale((s) => Math.max(0.8, +(s - 0.1).toFixed(2)))}
              aria-label="缩小字号"
            >
              小
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => setScale((s) => Math.min(1.5, +(s + 0.1).toFixed(2)))}
              aria-label="放大字号"
            >
              大
            </button>
          </div>
        </div>
      </div>

      {!recitationSupported && (
        <p className="tts-note">当前浏览器不支持音频播放，建议改用 Chrome、Edge 或 Safari 打开。</p>
      )}
      {error && <p className="tts-note">{error}</p>}

      <div className="verse" style={{ fontSize: `${32 * scale}px` }}>
        {[0, 2].map((start) => (
          <div className="verse-couplet" key={start}>
            {poem.lines.slice(start, start + 2).map((line, j) => {
              const i = start + j
              const isRhyme = i === 1 || i === 3
              return (
                <div key={i} className={`verse-line ${activeLine === i ? 'speaking' : ''}`}>
                  <span className="verse-no" aria-hidden="true">
                    {LINE_NO[i]}
                  </span>
                  <span className="verse-text">
                    {isRhyme && line.length > 1 ? (
                      <>
                        {line.slice(0, -1)}
                        <span className="rhyme-char" title="韵脚">
                          {line.slice(-1)}
                        </span>
                      </>
                    ) : (
                      line
                    )}
                  </span>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p className="verse-hint">二、四句末字为韵脚，以朱色标出</p>

      <section className="src-block">
        <div className="block-head">
          <h4 className="block-label">逐句溯源</h4>
          <span className="block-meta">
            四句出自 {authorCount} 位诗人
          </span>
        </div>
        <ol className="src-list">
          {poem.sources.map((s) => (
            <li key={s.order} className={`src-row ${DYN_CLASS[s.dynasty] ?? ''}`}>
              <span className="src-idx">句{s.order}</span>
              <div className="src-main">
                <div className="src-line">{s.line}</div>
                <div className="src-meta">
                  <span className="src-work">{s.work}</span>
                  {s.dynasty && <span className={`dyn-chip ${DYN_CLASS[s.dynasty] ?? ''}`}>{s.dynasty}</span>}
                  {s.author && (
                    <button
                      type="button"
                      className="author-link"
                      title={`查看所有含 ${s.author} 句的诗`}
                      onClick={() => onPickAuthor(s.author)}
                    >
                      {s.author}
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={`ana-block ${mode === 'analysis' ? 'is-reading' : ''}`}>
        <div className="block-head">
          <h4 className="block-label">集句解析</h4>
          {mode === 'analysis' && <span className="reading-tag">正在朗读</span>}
        </div>
        <Fold
          open={analysisOpen}
          onToggle={setAnalysisOpen}
          preview={<p className="analysis analysis-preview">{previewOf(poem.analysis)}</p>}
          expandLabel={`展开全文 · ${poem.analysis.length} 字`}
        >
          <p className="analysis">{poem.analysis}</p>
        </Fold>
      </section>

      <div className="pager">
        <button type="button" className="btn" disabled={poem.num <= 1} onClick={() => go(onPrev)}>
          ← 上一首
        </button>
        <div className="pager-mid">
          <span className="pager-pos">
            {poem.num} / {TOTAL}
          </span>
          <span className="pager-bar" aria-hidden="true">
            <i style={{ width: `${(poem.num / TOTAL) * 100}%` }} />
          </span>
        </div>
        <button type="button" className="btn" disabled={poem.num >= TOTAL} onClick={() => go(onNext)}>
          下一首 →
        </button>
      </div>
    </article>
  )
}
