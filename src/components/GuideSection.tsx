import { trad } from '../utils/trad'

interface Step {
  num: string
  title: string
  desc: string
  cta: string
  href: string
}

const STEPS: Step[] = [
  {
    num: '01',
    title: '认识集句诗',
    desc: '先弄明白集句诗是什么、从哪里来、古代谁写过。十个问题，一页看完。',
    cta: '看集句十问',
    href: 'faq',
  },
  {
    num: '02',
    title: '读一首，听一遍',
    desc: '目录里挑一首，或点「随手翻一首」。每句都标出处，点「朗读全诗」可以听。',
    cta: '去读诗',
    href: 'read',
  },
  {
    num: '03',
    title: '考一考出处',
    desc: '给出一句诗，猜它出自哪位诗人，看看你认得出多少古人。',
    cta: '去出处考',
    href: 'quiz',
  },
  {
    num: '04',
    title: '自己试一笔',
    desc: '照集句的规矩，用四句古人成句拼一首自己的集句，写完存在本机。',
    cta: '去试笔',
    href: 'compose',
  },
]

export default function GuideSection() {
  return (
    <section id="guide" className="section">
      <div className="wrap">
        <div className="section-head">
          <span className="sec-kicker">01</span>
          <h2>{trad('入门导览')}</h2>
          <p>第一次来，四步读懂《集句集》。全书免费在线读——可以听，可以考，也可以自己动笔试一首。</p>
        </div>

        <div className="guide-def">
          <span className="block-label">{trad('何谓集句')}</span>
          <p>
            集句诗，是截取前人不同诗篇里的成句，按新的立意重新组合成一首完整的诗。每一句都是古人原句，一字不改——用原书的话说，「采古人之句，成我之心章」。
          </p>
          <a className="link-btn" href="#faq">
            集句十问 →
          </a>
        </div>

        <ol className="guide-steps">
          {STEPS.map((s) => (
            <li key={s.num} className="guide-step">
              <span className="guide-step-num">{s.num}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
              <a className="guide-go" href={`#${s.href}`}>
                {s.cta} <span aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ol>

        <p className="guide-foot">
          <span>想先读原书文字？</span>
          <a className="link-btn" href="#front">
            从《何谓集句诗》看起
          </a>
          <span>或直接</span>
          <a className="link-btn" href="#read">
            从第一首读起
          </a>
        </p>
      </div>
    </section>
  )
}
