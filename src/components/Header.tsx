import { trad } from '../utils/trad'
import sealJi from '../assets/seal-ji.png'

const links = [
  { href: '#read', label: '读诗' },
  { href: '#front', label: '卷首' },
  { href: '#compose', label: '试笔' },
  { href: '#quiz', label: '出处考' },
]

export default function Header() {
  return (
    <header className="topbar">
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
        <nav className="nav" aria-label="板块导航">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {trad(l.label)}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
