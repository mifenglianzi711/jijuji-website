import poemsData from './data/poems.json'
import type { Poem } from './types'
import titleFull from './assets/title-full.png'
import Header from './components/Header'
import GuideSection from './components/GuideSection'
import ReadSection from './components/ReadSection'
import FrontMatterSection from './components/FrontMatterSection'
import FaqSection from './components/FaqSection'
import ComposeSection from './components/ComposeSection'
import QuizSection from './components/QuizSection'
import EssaysSection from './components/EssaysSection'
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
  .join(' / ')

function Masthead() {
  return (
    <section id="top" className="masthead">
      <div className="wrap masthead-in">
        <div className="masthead-meta">
          <span>
            <strong>{trad('沈绍文 集句诗集')}</strong>
          </span>
          <span>第一版　二〇二六年十月</span>
        </div>
        <div className="masthead-grid">
          <div className="masthead-lead">
            <h1 className="masthead-title">集句集</h1>
            <p className="masthead-tag">采古人之句，成我之心章</p>
            <div className="masthead-stats">
              <span>
                <b>{poems.length}</b> 首集句
              </span>
              <span>
                <b>{sourceCount}</b> 句溯源
              </span>
            </div>
            <p className="masthead-dyn">{dynastyLine}</p>
          </div>
          <figure className="masthead-plate">
            <img
              className="masthead-calligraphy"
              src={titleFull}
              alt="集句集 书法题字全幅（含落款与印章）"
            />
            <figcaption className="masthead-credit">书名题字　彭淼</figcaption>
          </figure>
        </div>
        <nav className="hero-nav" aria-label="板块入口">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="hero-nav-card">
              <span className="hero-nav-num">{s.kicker}</span>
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
        <GuideSection />
        <ReadSection />
        <FrontMatterSection />
        <FaqSection />
        <ComposeSection />
        <QuizSection />
        <EssaysSection />
      </main>
      <Footer />
    </>
  )
}
