import { useEffect, useMemo, useState } from 'react'
import poemsData from '../data/poems.json'
import type { Poem } from '../types'
import { trad } from '../utils/trad'

const poems = poemsData as Poem[]

interface QuestionItem {
  line: string
  author: string
  dynasty: string
  work: string
  poemNum: number
  poemTitle: string
}

interface Question {
  item: QuestionItem
  options: string[]
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 题库：去掉无作者与重复句，一句一题
const bank: QuestionItem[] = (() => {
  const seen = new Set<string>()
  const list: QuestionItem[] = []
  for (const p of poems) {
    for (const s of p.sources) {
      if (!s.author || seen.has(s.line)) continue
      seen.add(s.line)
      list.push({
        line: s.line,
        author: s.author,
        dynasty: s.dynasty,
        work: s.work,
        poemNum: p.num,
        poemTitle: p.title,
      })
    }
  }
  return list
})()

const allAuthors = Array.from(new Set(bank.map((b) => b.author)))

function makeQuestion(): Question {
  const item = bank[Math.floor(Math.random() * bank.length)]
  const distractors = shuffle(allAuthors.filter((a) => a !== item.author)).slice(0, 3)
  return { item, options: shuffle([item.author, ...distractors]) }
}

export default function QuizSection() {
  const [question, setQuestion] = useState<Question | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [stats, setStats] = useState({ total: 0, correct: 0, streak: 0 })

  useEffect(() => {
    setQuestion(makeQuestion())
  }, [])

  const next = () => {
    setQuestion(makeQuestion())
    setPicked(null)
  }

  const pick = (opt: string) => {
    if (!question || picked) return
    setPicked(opt)
    const right = opt === question.item.author
    setStats((s) => ({
      total: s.total + 1,
      correct: s.correct + (right ? 1 : 0),
      streak: right ? s.streak + 1 : 0,
    }))
  }

  const srcDesc = useMemo(() => {
    if (!question) return ''
    const { work, dynasty, poemNum, poemTitle } = question.item
    if (work.includes('暂未考订')) {
      return `此句出处原书暂未考订${dynasty ? `（${dynasty}）` : ''}，收录于第 ${poemNum} 首《${poemTitle}》。`
    }
    return `此句${work}${dynasty ? `（${dynasty}）` : ''}，收录于第 ${poemNum} 首《${poemTitle}》。`
  }, [question])

  const right = question && picked === question.item.author

  return (
    <section id="quiz" className="section">
      <div className="wrap">
      <div className="section-head">
        <span className="sec-kicker">05</span>
        <h2>{trad('出处考')}</h2>
        <p>读完诗，来试眼力：给出书里的一句诗，从四位诗人中挑出它的原作者。</p>
      </div>

      <div className="quiz-card">
        {question && (
          <>
            <div className="quiz-progress">
              第 {stats.total + (picked ? 0 : 1)} 题 · 答对 {stats.correct} / {stats.total}
              {stats.streak > 1 ? ` · 连对 ${stats.streak}` : ''}
            </div>
            <p className="quiz-ask">下面这句诗，出自哪位诗人之手？</p>
            <p className="quiz-line">{question.item.line}</p>
            <div className="quiz-options">
              {question.options.map((opt) => {
                let cls = ''
                if (picked) {
                  if (opt === question.item.author) cls = 'correct'
                  else if (opt === picked) cls = 'wrong'
                  else cls = 'dim'
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`quiz-opt ${cls}`}
                    onClick={() => pick(opt)}
                    disabled={!!picked}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
            {picked && (
              <div className="quiz-feedback">
                <p>
                  {right ? '答对了。' : `应是「${question.item.author}」。`}
                  {srcDesc}
                </p>
                <button type="button" className="btn primary" onClick={next}>
                  下一题 →
                </button>
              </div>
            )}
          </>
        )}
      </div>
      </div>
    </section>
  )
}
