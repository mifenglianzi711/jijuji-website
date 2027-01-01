import { useState } from 'react'
import { trad } from '../utils/trad'

interface QA {
  q: string
  a: string[]
}

const QA: QA[] = [
  {
    q: '什么是集句诗？',
    a: [
      '集句诗，是截取前人不同诗篇中的成句，依据新的立意重新组合、联缀成一首完整的诗。每一句都是古人原句，一字不改；妙在句意连贯、意境相融，读来浑然一体，宛若新作。用原书的话说：采古人之句，成我之心章。',
    ],
  },
  {
    q: '集句诗最早起于何时？',
    a: [
      '源头可追溯到魏晋。现存最早的集句诗，一般认为是西晋傅咸的《七经诗》——集《孝经》《论语》《毛诗》《周易》等经书里的成句成篇。明代杨慎《升庵诗话》就说：「晋傅咸作《七经诗》，此乃集句诗之始。」「集句」之名，则见于宋人陈师道《后山诗话》。',
    ],
  },
  {
    q: '集句诗什么时候最盛行？',
    a: [
      '宋代。北宋石延年、胡归仁被视为宋代集句诗的开端；到王安石手里，集句成为文人正经的诗学功夫；此后苏轼、黄庭坚、孔平仲、文天祥等都有集句之作。宋以后历代不绝，清代黄之隽《香屑集》又把集唐诗句推到极致。',
    ],
  },
  {
    q: '古代写集句诗最有名的诗人有哪些？',
    a: [
      '西晋·傅咸：《七经诗》，现存最早的集句诗。',
      '北宋·王安石：第一位大量创作集句诗的诗人，有集句诗约五十首、《胡笳十八拍》集句和集句词十余首。严羽《沧浪诗话》评：「集句惟荆公最长，《胡笳十八拍》浑然天成，绝无痕迹。」',
      '北宋·苏轼：有《南乡子·集句》等集句词。',
      '北宋·孔平仲：《寄孙元忠·俱集杜句》三十一首，专集杜甫诗句。',
      '南宋·文天祥：《集杜诗》二百首，集杜甫五言诗句，寄托故国之思。',
      '清·黄之隽：《香屑集》十八卷，集唐人诗句为香奁诗九百三十余首，《四库提要》评为「排比联络，浑若天成」。',
    ],
  },
  {
    q: '集句诗有什么规矩？',
    a: [
      '三条根本：一、句皆古人原句，不能改动原文；二、全篇须有完整主题，意境、情感统一；三、讲究气韵承接，尽量合律——押韵、平仄协调，律诗还要对仗。好的集句诗，往往看不出是「拼」出来的。',
    ],
  },
  {
    q: '集句诗和原创诗有什么不同？',
    a: [
      '原创诗逐句自创；集句诗全部用古人成句，只是重新编排——借古人笔墨，写自己当下的情思。功夫不在造句，而在选句、立意与缝合。',
    ],
  },
  {
    q: '除了集句诗，还有哪些集句？',
    a: [
      '集句诗以绝句、律诗最常见；此外还有集句词（宋代已有，如苏轼《南乡子·集句》）、集句联（集前人诗句成联，清代尤盛），也有人专集某一位诗人，如集杜、集陶、集李。明清时，集句还用到了戏曲的下场诗里。',
    ],
  },
  {
    q: '集句诗该怎么读？',
    a: [
      '先整首读一遍，看它像不像一首浑然一体的诗；再逐句看溯源——这一句是谁写的、出自哪一篇；最后回头看集句者为什么这样拼：同一句放到新位置，起了什么新意思。本站「读诗」每句可看溯源，「出处考」可以考一考你认得出多少。',
    ],
  },
  {
    q: '《集句集》是一本怎样的集子？',
    a: [
      '沈绍文的集句诗集，2026 年 10 月出版，收集句 91 首、溯源 364 句，取材自唐、宋、元、明、清历代诗人的成句。全书在本站免费在线读——可听、可考，也可以在「试笔」里照规矩自己集一首。',
    ],
  },
  {
    q: '我也能写集句诗吗？',
    a: [
      '可以。集句的门槛不在文采，在「读得多、记得住、拼得通」。打开「试笔」，按绝句四句的格式，从喜欢的古诗里挑四句，围绕同一个意思排好、押上韵，就是一首集句。写完存在你的浏览器里，随时可以回看。',
    ],
  },
]

interface HistoryItem {
  era: string
  name: string
  work: string
  text: string
}

const HISTORY: HistoryItem[] = [
  {
    era: '西晋',
    name: '傅咸',
    work: '《七经诗》',
    text: '集经书成句为诗，现存最早的集句诗。杨慎《升庵诗话》：「晋傅咸作《七经诗》，此乃集句诗之始。」',
  },
  {
    era: '北宋',
    name: '石延年 · 胡归仁',
    work: '集句先声',
    text: '被视为宋代集句诗的开端，集句自此在宋人笔下渐成风气。',
  },
  {
    era: '北宋',
    name: '王安石',
    work: '《胡笳十八拍》集句 · 集句词',
    text: '第一位大量创作集句诗的诗人，有集句诗约五十首、集句词十余首。严羽《沧浪诗话》：「集句惟荆公最长，《胡笳十八拍》浑然天成，绝无痕迹。」',
  },
  {
    era: '北宋',
    name: '苏轼 · 黄庭坚 · 孔平仲',
    work: '《南乡子·集句》·《寄孙元忠·俱集杜句》',
    text: '苏轼有《南乡子·集句》等集句词；孔平仲集杜甫诗句三十一首，开专集一人之例。',
  },
  {
    era: '南宋',
    name: '文天祥',
    work: '《集杜诗》二百首',
    text: '集杜甫五言诗句成诗二百首。自序：「予所集杜诗，自余颠沛以来，世变人事，概见于此矣。」',
  },
  {
    era: '清',
    name: '黄之隽',
    work: '《香屑集》十八卷',
    text: '集唐人诗句为香奁诗九百三十余首。《四库提要》评：「对偶工整，意义通贯，排比联络，浑若天成。」',
  },
  {
    era: '今',
    name: '沈绍文',
    work: '《集句集》',
    text: '集句九十一首、溯源三百六十四句，2026 年 10 月出版。全书在本站免费在线读。',
  },
]

export default function FaqSection() {
  const [open, setOpen] = useState<number>(0)

  return (
    <section id="faq" className="section">
      <div className="wrap">
        <div className="section-head">
          <span className="sec-kicker">04</span>
          <h2>{trad('集句十问')}</h2>
          <p>先弄明白集句诗是什么、从哪里来、古代谁写过。十个问题，后面附一份集句诗小史。</p>
        </div>

        <div className="faq-list">
          {QA.map((item, i) => {
            const isOpen = open === i
            return (
              <div key={item.q} className={`qa-item${isOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="qa-q"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                >
                  <span className="qa-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="qa-title">{item.q}</span>
                  <i className="qa-icon" aria-hidden="true" />
                </button>
                <div className="qa-a" hidden={!isOpen}>
                  {item.a.map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <div className="history">
          <div className="history-head">
            <span className="block-label">{trad('集句诗小史')}</span>
            <p>从西晋傅咸到当代，一千多年间写过集句的人。</p>
          </div>
          <ol className="history-list">
            {HISTORY.map((h) => (
              <li key={h.era + h.name} className="history-item">
                <span className="history-era">{h.era}</span>
                <div className="history-main">
                  <h3>
                    {h.name}
                    <em>{h.work}</em>
                  </h3>
                  <p>{h.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
