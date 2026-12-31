// 朗读封装：
// 1. 诗作与集句解析 —— 播放预生成的 neural 女声朗诵音频（见 scripts/generate_audio.py）
// 2. 用户自写内容（「我的集句」）—— 没有预生成音频，退回浏览器语音合成，并优先挑中文女声

export const speechSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window

export const recitationSupported = typeof window !== 'undefined' && typeof Audio !== 'undefined'

export interface SpeakOptions {
  rate?: number
  onSegment?: (index: number) => void
  onDone?: () => void
  onError?: (message: string) => void
}

let session = 0
let audio: HTMLAudioElement | null = null
let currentRate = 0.95
let gapTimer = 0

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function audioUrl(name: string) {
  return new URL(`audio/${name}`, document.baseURI).href
}

function getAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'auto'
  }
  return audio
}

/** 语速（0.75 / 0.95 / 1.15）：朗读中切换也立即生效 */
export function setRecitationRate(rate: number) {
  currentRate = rate
  if (audio) audio.playbackRate = rate
}

function clearGap() {
  if (gapTimer) {
    window.clearTimeout(gapTimer)
    gapTimer = 0
  }
}

function detachAudio() {
  if (!audio) return
  audio.onended = null
  audio.onerror = null
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
}

function playUrls(urls: string[], opts: SpeakOptions, gapMs: number) {
  const my = ++session
  clearGap()
  if (speechSupported) window.speechSynthesis.cancel()
  const el = getAudio()
  let index = 0

  const finish = (fn?: () => void) => {
    if (my !== session) return
    el.onended = null
    el.onerror = null
    fn?.()
  }

  const playAt = (i: number) => {
    if (my !== session) return
    if (i >= urls.length) {
      finish(() => opts.onDone?.())
      return
    }
    index = i
    opts.onSegment?.(i)
    el.src = urls[i]
    el.playbackRate = currentRate
    const p = el.play()
    if (p) {
      p.catch((err: unknown) => {
        if (my !== session) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        finish(() => opts.onError?.('朗诵没能开始播放，请再点一次试试'))
      })
    }
  }

  el.onended = () => {
    if (my !== session) return
    const next = index + 1
    if (next >= urls.length) {
      finish(() => opts.onDone?.())
      return
    }
    if (gapMs > 0) {
      gapTimer = window.setTimeout(() => playAt(next), gapMs)
    } else {
      playAt(next)
    }
  }

  el.onerror = () => {
    finish(() => opts.onError?.('朗诵音频加载失败，请检查网络后再试'))
  }

  playAt(0)
}

/** 朗诵一首诗：逐句播放，每句之间留一口停顿，播到哪句高亮哪句 */
export function speakPoem(num: number, lineCount: number, opts: SpeakOptions = {}) {
  const urls = Array.from({ length: lineCount }, (_, i) => audioUrl(`p${pad2(num)}-${i + 1}.mp3`))
  playUrls(urls, opts, 420)
}

/** 朗读整段集句解析 */
export function speakAnalysis(num: number, opts: SpeakOptions = {}) {
  playUrls([audioUrl(`a${pad2(num)}.mp3`)], opts, 0)
}

export function stopSpeaking() {
  session++
  clearGap()
  detachAudio()
  if (speechSupported) window.speechSynthesis.cancel()
}

/* ---------------- 浏览器语音（自写内容兜底） ---------------- */

const FEMALE_HINT = /xiaoxiao|xiaoyi|xiaobei|xiaoni|tingting|ting-ting|meijia|mei-jia|sinji|sin-ji|yaoyao|huihui|yaoyao|hanhan|lili|xiaohan|xiaomo|xiaoxuan|xiaorui|xiaoshuang|晓晓|晓伊|婷婷|美佳|慧慧|瑶瑶|女/i
const MALE_HINT = /yunxi|yunjian|yunyang|yunxia|kangkang|zhiwei|danny|wanlung|yunjhe|云希|云健|云扬|云夏|康康|男/i

function pickChineseVoice(): SpeechSynthesisVoice | null {
  if (!speechSupported) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const zh = voices.filter(
    (v) => /^zh(-|_)?(CN|Hans)?/i.test(v.lang) || /chinese|中文|普通话/i.test(v.name),
  )
  if (!zh.length) return null
  return (
    zh.find((v) => FEMALE_HINT.test(v.name) && !MALE_HINT.test(v.name)) ||
    zh.find((v) => /zh[-_]CN/i.test(v.lang) && !MALE_HINT.test(v.name)) ||
    zh.find((v) => !MALE_HINT.test(v.name)) ||
    zh[0]
  )
}

export function speakSegments(segments: string[], opts: SpeakOptions = {}) {
  if (!speechSupported) {
    opts.onError?.('当前浏览器不支持语音朗读，建议使用 Chrome、Edge 或 Safari')
    return
  }
  const synth = window.speechSynthesis
  stopSpeaking()
  const mySession = session
  const voice = pickChineseVoice()
  let i = 0

  const next = () => {
    if (mySession !== session) return
    if (i >= segments.length) {
      opts.onDone?.()
      return
    }
    const text = segments[i].trim()
    if (!text) {
      i++
      next()
      return
    }
    opts.onSegment?.(i)
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'zh-CN'
    if (voice) u.voice = voice
    u.rate = (opts.rate ?? 0.95) * 0.92
    u.pitch = 1.02
    u.onend = () => {
      if (mySession !== session) return
      i++
      next()
    }
    u.onerror = (e) => {
      if (mySession !== session) return
      if (e.error === 'interrupted' || e.error === 'canceled') return
      opts.onError?.('朗读未能启动，请检查系统是否安装中文语音')
    }
    synth.speak(u)
  }

  if (synth.paused) synth.resume()
  next()
}

/** 把整段文字按句子切开，避免单条朗读过长被浏览器截断 */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。；！？])/)
    .map((s) => s.trim())
    .filter(Boolean)
}
