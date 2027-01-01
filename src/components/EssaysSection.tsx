import { useState } from 'react'
import fmData from '../data/frontmatter.json'
import essaysData from '../data/essays.json'
import type { Essay, FrontMatter } from '../types'
import { trad } from '../utils/trad'
import Fold from './Fold'
import VideoFeature from './VideoFeature'

const fm = fmData as FrontMatter
const essays = essaysData as Essay[]

interface Career {
  time: string
  text: string
}

const CAREER: Career[] = [
  { time: '1956', text: '3 月出生。' },
  {
    time: '少年时',
    text: '就读北京实验中学，受沈心天先生教诲，打下文学根底；家中楹联「书山有路勤为径，学海无涯苦作舟」，是他最早的国学启蒙。',
  },
  { time: '1978', text: '1977 年恢复高考后，参加 1978 年高考，一举即中。' },
  {
    time: '国家大剧院',
    text: '全程参与国家大剧院建设，并从事九年管理工作，历任工程部副部长、行政事务部部长。',
  },
  { time: '台湖', text: '主持建设国家大剧院台湖舞美艺术中心。' },
  {
    time: '2019',
    text: '退休。机缘巧合，协助海南生态软件园建成海南微城剧场，并继续管理运营，为海南演艺事业和艺术普及教育出力。',
  },
  {
    time: '现在',
    text: '中国剧院发展研究中心特聘专家、海南省演艺集团艺委会专家组成员、海南师范大学音乐学院校外硕士生导师。',
  },
  { time: '2026', text: '《集句集》出版（2026 年 10 月第 1 版）。' },
]

function cut(text: string, max = 92): string {
  const t = text.trim()
  return t.length > max ? `${t.slice(0, max)}……` : t
}

export default function EssaysSection() {
  const [open, setOpen] = useState<Record<string, boolean>>({})

  return (
    <section id="essays" className="section">
      <div className="wrap">
        <div className="section-head">
          <span className="sec-kicker">07</span>
          <h2>{trad('文章')}</h2>
          <p>作者沈绍文的小传、半生行履、讲座影像，以及他写下的文章。</p>
        </div>

        <VideoFeature />

        <div className="essays-grid">
          <aside className="front-card author-card" data-mark="傳">
            <div className="front-head">
              <h3>{trad('作者简介')}</h3>
              <span className="front-meta">沈绍文</span>
            </div>
            {fm.authorBio.map((p, i) => (
              <p key={i} className="front-para">
                {p}
              </p>
            ))}
          </aside>

          <div className="essays-main">
            <div className="essays-block">
              <div className="essays-subhead">
                <span className="block-label">{trad('行履')}</span>
                <span className="essays-count">一步一步</span>
              </div>
              <ol className="career-list">
                {CAREER.map((c) => (
                  <li key={c.time} className="career-item">
                    <span className="career-time">{c.time}</span>
                    <p>{c.text}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="essays-block">
              <div className="essays-subhead">
                <span className="block-label">文章</span>
                <span className="essays-count">共 {essays.length} 篇</span>
              </div>
              {essays.map((e) => {
                const isOpen = !!open[e.id]
                return (
                  <article key={e.id} className="essay-card" data-mark={e.mark}>
                    <div className="front-head">
                      <h3>{trad(e.title)}</h3>
                      <span className="front-meta">{e.meta}</span>
                    </div>
                    <Fold
                      open={isOpen}
                      onToggle={(v) => setOpen((s) => ({ ...s, [e.id]: v }))}
                      preview={<p className="front-para front-preview">{cut(e.paras[0] ?? '')}</p>}
                      expandLabel={`展开全文 · 共 ${e.paras.length} 段`}
                    >
                      {e.paras.map((p, i) => (
                        <p key={i} className="front-para">
                          {p}
                        </p>
                      ))}
                    </Fold>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
