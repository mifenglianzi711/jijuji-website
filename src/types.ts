export interface Source {
  order: number
  line: string
  work: string
  author: string
  dynasty: string
}

export interface Poem {
  num: number
  title: string
  lines: string[]
  sources: Source[]
  analysis: string
}

export interface FrontMatter {
  copyrightRaw: string
  authorBio: string[]
  prefaceTitle: string
  preface: string[]
  whatIsTitle: string
  whatIs: string[]
  afterwordTitle: string
  afterword: string[]
}

export interface Essay {
  id: string
  title: string
  meta: string
  mark?: string
  paras: string[]
}

export interface MyWork {
  id: string
  title: string
  lines: string[]
  sources: { work: string; author: string; dynasty: string }[]
  analysis: string
  createdAt: number
}
