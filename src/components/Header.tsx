import { useEffect, useState } from 'react'
import { trad } from '../utils/trad'
import sealJi from '../assets/seal-ji.png'
import { SECTIONS, type SectionId } from './sections'

export default function Header() {
  const [active, setActive] = useState<SectionId | null>(null)
  const [scrolled, setScrolled] = useState(false)

  // 滚到哪一段，对应板块按钮就亮起（苹果分段控件的「选中态」）
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      setScrolled(window.scrollY > 8)
      const bar = document.querySelector('.topbar')?.getBoundingClientRect().height ?? 65
      const line = bar + 60 // 顶栏下缘再往下一点，进入该段才算
      let cur: SectionId | null = null
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= line) cur = s.id
      }
      setActive(cur)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <header className={`topbar${scrolled ? ' is-scrolled' : ''}`}>
      <div className="wrap topbar-in">
        <a className="brand" href="#top" aria-label="回到顶部">
          <span className="seal" aria-hidden="true">
            <img src={sealJi} alt="" />
          </span>
          <span className="brand-text">
            <strong>集句集</strong>
            <small>{trad('沈绍文 集句诗集')}</small>
          </span>
        </a>
        <nav className="seg" aria-label="板块导航">
          {SECTIONS.map((s) => {
            const on = active === s.id
            return (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={on ? 'is-active' : ''}
                aria-current={on ? 'location' : undefined}
                onClick={() => setActive(s.id)}
              >
                {trad(s.label)}
              </a>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
