import type { ReactNode } from 'react'

export type SectionId = 'read' | 'front' | 'compose' | 'quiz'

export interface SectionLink {
  id: SectionId
  kicker: string
  label: string
  desc: string
  icon: ReactNode
}

const svg = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const SECTIONS: SectionLink[] = [
  {
    id: 'read',
    kicker: '一',
    label: '读诗',
    desc: '91 首全诗 · 朗读',
    icon: (
      <svg {...svg}>
        <path d="M12 6.5C10.4 5.2 8.2 4.5 5.5 4.5H4v13h1.5c2.7 0 4.9.7 6.5 2 1.6-1.3 3.8-2 6.5-2H20v-13h-1.5c-2.7 0-4.9.7-6.5 2z" />
        <path d="M12 6.5v13" />
      </svg>
    ),
  },
  {
    id: 'front',
    kicker: '二',
    label: '卷首',
    desc: '原书卷首导读',
    icon: (
      <svg {...svg}>
        <path d="M7 3.5h7l4 4v13H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5z" />
        <path d="M14 3.5v4h4" />
        <path d="M9 12h6M9 15.5h6" />
      </svg>
    ),
  },
  {
    id: 'compose',
    kicker: '三',
    label: '试笔',
    desc: '照规矩集一首',
    icon: (
      <svg {...svg}>
        <path d="M4 20l1.1-4.4L16.6 4.1a2.1 2.1 0 0 1 3 3L8.1 18.6z" />
        <path d="M14.8 5.9l3 3" />
      </svg>
    ),
  },
  {
    id: 'quiz',
    kicker: '四',
    label: '出处考',
    desc: '猜猜这句出自谁',
    icon: (
      <svg {...svg}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M9.6 9.6a2.5 2.5 0 1 1 3.7 2.2c-.9.5-1.3 1-1.3 1.9" />
        <circle cx="12" cy="16.8" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
]
