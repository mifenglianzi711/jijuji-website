import poemsData from './data/poems.json'
import type { Poem } from './types'
import Header from './components/Header'
import ReadSection from './components/ReadSection'
import FrontMatterSection from './components/FrontMatterSection'
import ComposeSection from './components/ComposeSection'
import QuizSection from './components/QuizSection'
import Footer from './components/Footer'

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
    <section id="top" className="masthead">
      <div className="wrap masthead-in">
        <div className="masthead-kicker">A COLLECTION OF CENTO-VERSES</div>
        <h1 className="masthead-title">集句集</h1>
        <div className="masthead-sub">沈绍文 集句诗集</div>
        <p className="masthead-tag">采古人之句，成我之心章</p>
        <div className="masthead-stats">
          <span>{poems.length} 首集句</span>
          <span>{sourceCount} 句溯源</span>
          <span>{dynastyLine}</span>
        </div>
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
