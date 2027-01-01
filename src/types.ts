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

export interface VideoItem {
  id: string
  title: string
  meta: string
  desc: string
  points?: string[]
  /** 视频号链接（形如 https://weixin.qq.com/sph/xxxxx）；留空 = 未上线占位 */
  src: string
  /** 封面图，放 public/video/ 下，如 video/poster.jpg；留空 = 用深咖色占位封面 */
  poster: string
  /** 二维码图，如 video/qr.png；留空 = 不显示扫码 */
  qr: string
}

export interface MyWork {
  id: string
  title: string
  lines: string[]
  sources: { work: string; author: string; dynasty: string }[]
  analysis: string
  createdAt: number
}

/** 集句墙上的一条公开作品（Supabase public.jijuji_works） */
export interface WallWork {
  id: number
  created_at: string
  title: string
  lines: string[]
  sources: { work: string; author: string; dynasty: string }[]
  analysis: string
  author: string
}

export type WallInput = Omit<WallWork, 'id' | 'created_at'>
