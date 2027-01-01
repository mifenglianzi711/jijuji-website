export type SectionId = 'read' | 'front' | 'compose' | 'quiz'

export interface SectionLink {
  id: SectionId
  kicker: string
  label: string
  desc: string
}

export const SECTIONS: SectionLink[] = [
  { id: 'read', kicker: '01', label: '读诗', desc: '91 首全诗，可整首朗读' },
  { id: 'front', kicker: '02', label: '卷首', desc: '原书卷首与卷末导读' },
  { id: 'compose', kicker: '03', label: '试笔', desc: '照规矩自己集一首' },
  { id: 'quiz', kicker: '04', label: '出处考', desc: '猜猜这句出自谁' },
]
