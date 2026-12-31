import type { CSSProperties } from 'react'
import poemsData from './data/poems.json'
import type { Poem } from './types'
import titleFull from './assets/title-full.png'
import coverOrnament from './assets/cover-ornament.png'
import Header from './components/Header'
import ReadSection from './components/ReadSection'
import FrontMatterSection from './components/FrontMatterSection'
import ComposeSection from './components/ComposeSection'
import QuizSection from './components/QuizSection'
import Footer from './components/Footer'
import { SECTIONS } from './components/sections'
import { trad } from './utils/trad'

const poems = poemsData as Poem[]
const sourceCount = poems.reduce((n, p) => n + p.sources.length, 0)
const dynastyCounts = poems
  .flatMap((p) => p.sources)
  .reduce<Record<string, number>>((acc, s) => {
    if (s.dynasty) acc[s.dynasty] = (acc[s.dynasty] ?? 0) + 1
    return acc
  }, {})

const dynastyLine = ['唐', '宋', '元', '明', '清']
  .filter((d) => dynastyCounts[d])
  .map((d) => `${d} ${dynastyCounts[d]}`)
  .join(' · ')

function Masthead() {
  return (
    <section
      id="top"
      className="masthead"
      style={{ '--orn': `url(${coverOrnament})` } as CSSProperties}
    >
      <div className="wrap masthead-in">
        <div className="masthead-scroll">
          <span className="masthead-mark" aria-hidden="true">
            集
          </span>
          <div className="masthead-kicker">A COLLECTION OF CENTO-VERSES</div>
          <h1 className="sr-only">集句集 · 沈绍文集句诗集</h1>
          <img
            className="masthead-calligraphy"
            src={titleFull}
            alt="集句集 书法题字全幅（含落款与印章）"
          />
          <p className="masthead-credit">书名题字 · 彭淼</p>
          <div className="masthead-sub">{trad('沈绍文 集句诗集')}</div>
          <p className="masthead-tag">采古人之句，成我之心章</p>
          <div className="masthead-stats">
            <span>{poems.length} 首集句</span>
            <span>{sourceCount} 句溯源</span>
            <span>{dynastyLine}</span>
          </div>
        </div>
        <nav className="hero-nav" aria-label="板块入口">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="hero-nav-card">
              <span className="hero-nav-icon" aria-hidden="true">
                {s.icon}
              </span>
              <span className="hero-nav-text">
                <strong>{trad(s.label)}</strong>
                <small>{s.desc}</small>
              </span>
              <span className="hero-nav-chev" aria-hidden="true" />
            </a>
          ))}
        </nav>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Masthead />
        <ReadSection />
        <FrontMatterSection />
        <ComposeSection />
        <QuizSection />
      </main>
      <Footer />
    </>
  )
}
