export type SectionId = 'guide' | 'read' | 'front' | 'faq' | 'compose' | 'quiz' | 'essays'

export interface SectionLink {
  id: SectionId
  kicker: string
  label: string
  desc: string
}

export const SECTIONS: SectionLink[] = [
  { id: 'guide', kicker: '01', label: '入门导览', desc: '第一次来，四步入门' },
  { id: 'read', kicker: '02', label: '读诗', desc: '91 首全诗，可整首朗读' },
  { id: 'front', kicker: '03', label: '卷首', desc: '原书导读与序' },
  { id: 'faq', kicker: '04', label: '集句十问', desc: '集句诗是什么，谁写过' },
  { id: 'quiz', kicker: '05', label: '出处考', desc: '猜猜这句出自谁' },
  { id: 'compose', kicker: '06', label: '试笔', desc: '照规矩自己集一首' },
  { id: 'essays', kicker: '07', label: '文章', desc: '作者小传、行履与文章' },
]
