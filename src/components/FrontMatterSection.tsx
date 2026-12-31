import fmData from '../data/frontmatter.json'
import type { FrontMatter } from '../types'
import { trad } from '../utils/trad'

const fm = fmData as FrontMatter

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
  return (
    <section id="front" className="section">
      <div className="wrap">
        <div className="section-head">
        <span className="sec-kicker">二</span>
        <h2>{trad('卷首')}</h2>
        <p>先懂集句，再读诗。以下是原书卷首与卷末的导读文字，按原文录入。</p>
      </div>

      <div className="front-grid">
        <article className="front-card span-2 highlight">
          <div className="front-head">
            <h3>{trad(fm.whatIsTitle)}</h3>
            <span className="front-meta">原书导读</span>
          </div>
          <Paragraphs lines={fm.whatIs} />
        </article>

        <article className="front-card">
          <div className="front-head">
            <h3>{trad(fm.prefaceTitle)}</h3>
            <span className="front-meta">梁瑞东 作</span>
          </div>
          <Paragraphs lines={fm.preface} />
        </article>

        <article className="front-card">
          <div className="front-head">
            <h3>{trad('作者简介')}</h3>
            <span className="front-meta">沈绍文</span>
          </div>
          <Paragraphs lines={fm.authorBio} />
        </article>

        <article className="front-card span-2">
          <div className="front-head">
            <h3>{trad(fm.afterwordTitle)}</h3>
            <span className="front-meta">沈绍文 作</span>
          </div>
          <Paragraphs lines={fm.afterword} />
        </article>
      </div>
      </div>
    </section>
  )
}
