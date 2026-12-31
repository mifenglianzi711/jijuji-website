// 朗读封装：
// 1. 诗作与集句解析 —— 播放预生成的 neural 女声朗诵音频（见 scripts/generate_audio.py）
//    诗作每首一条完整音频，停顿、顿挫、韵脚拖长都烘在音频里；
//    按 audio/timeline.json 记录的句首时间高亮当前句。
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

interface TimelineEntry {
  lines: number[]
  duration: number
}

type Timeline = Record<string, TimelineEntry>

let session = 0
let audio: HTMLAudioElement | null = null
let currentRate = 0.95

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function audioUrl(name: string) {
  return new URL(`audio/${name}`, document.baseURI).href
}

/* ---------------- 句首时间表（音频文件全局共用一份） ---------------- */

let timeline: Timeline | null = null
let timelinePromise: Promise<Timeline> | null = null

function loadTimeline(): Promise<Timeline> {
  if (timeline) return Promise.resolve(timeline)
  if (!timelinePromise) {
    timelinePromise = fetch(audioUrl('timeline.json'))
      .then((r) => (r.ok ? r.json() : {}))
      .then((data: Timeline) => {
        timeline = data && typeof data === 'object' ? data : {}
        return timeline
      })
      .catch(() => {
        timelinePromise = null
        return {}
      })
  }
  return timelinePromise
}

// 页面一打开就在后台把时间表取回来，点「朗诵」时就不必等网络
if (typeof window !== 'undefined') void loadTimeline()

/* ---------------- 音频播放 ---------------- */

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

function detachAudio() {
  if (!audio) return
  audio.ontimeupdate = null
  audio.onended = null
  audio.onerror = null
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
}

function playTrack(url: string, opts: SpeakOptions, key?: string, lineCount = 0) {
  const my = ++session
  if (speechSupported) window.speechSynthesis.cancel()
  const el = getAudio()

  let starts: number[] = []
  let lastIdx = -1

  const finish = (fn?: () => void) => {
    if (my !== session) return
    el.ontimeupdate = null
    el.onended = null
    el.onerror = null
    fn?.()
  }

  const sync = () => {
    if (my !== session || !starts.length) return
    const t = el.currentTime + 0.05
    let idx = 0
    for (let i = 1; i < starts.length; i++) {
      if (t >= starts[i]) idx = i
    }
    if (idx !== lastIdx) {
      lastIdx = idx
      opts.onSegment?.(idx)
    }
  }

  const useTimeline = (tl: Timeline) => {
    if (my !== session || !key) return
    const entry = tl[key]
    if (entry && Array.isArray(entry.lines) && entry.lines.length) {
      starts = entry.lines
    } else if (!starts.length && lineCount > 0 && el.duration) {
      // 时间表缺这一首时，按句数平分，保证高亮还能走
      starts = Array.from({ length: lineCount }, (_, i) => (i / lineCount) * el.duration!)
    }
    sync()
  }

  if (key && lineCount > 0) {
    el.ontimeupdate = sync
    void loadTimeline().then(useTimeline)
  }

  el.src = url
  el.playbackRate = currentRate
  el.onended = () => finish(() => opts.onDone?.())
  el.onerror = () => finish(() => opts.onError?.('朗诵音频加载失败，请检查网络后再试'))

  const p = el.play()
  if (p) {
    p.then(() => {
      if (my === session) sync()
    }).catch((err: unknown) => {
      if (my !== session) return
      if (err instanceof DOMException && err.name === 'AbortError') return
      finish(() => opts.onError?.('朗诵没能开始播放，请再点一次试试'))
    })
  }
}

/** 朗诵一首诗：整首一条音频，播到哪句高亮哪句 */
export function speakPoem(num: number, lineCount: number, opts: SpeakOptions = {}) {
  const file = `p${pad2(num)}`
  // timeline.json 里的键是诗序号（"1"、"91"），与音频文件名分开
  playTrack(audioUrl(`${file}.mp3`), opts, String(num), lineCount)
}

/** 朗读整段集句解析 */
export function speakAnalysis(num: number, opts: SpeakOptions = {}) {
  playTrack(audioUrl(`a${pad2(num)}.mp3`), opts)
}

export function stopSpeaking() {
  session++
  detachAudio()
  if (speechSupported) window.speechSynthesis.cancel()
}

/* ---------------- 浏览器语音（自写内容兜底） ---------------- */

const FEMALE_HINT = /xiaoxiao|xiaoyi|xiaobei|xiaoni|tingting|ting-ting|meijia|mei-jia|sinji|sin-ji|yaoyao|huihui|hanhan|lili|xiaohan|xiaomo|xiaoxuan|xiaorui|xiaoshuang|晓晓|晓伊|婷婷|美佳|慧慧|瑶瑶|女/i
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
