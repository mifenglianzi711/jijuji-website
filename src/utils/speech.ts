// 浏览器内置语音合成（Web Speech API）封装：按句排队朗读，可逐句回调高亮。

export const speechSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window

export interface SpeakOptions {
  rate?: number
  onSegment?: (index: number) => void
  onDone?: () => void
  onError?: (message: string) => void
}

let session = 0

function pickChineseVoice(): SpeechSynthesisVoice | null {
  if (!speechSupported) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const zh = voices.filter((v) => /^zh(-|_)?(CN|Hans)?/i.test(v.lang) || /chinese|中文|普通话/i.test(v.name))
  const preferred =
    zh.find((v) => /xiaoxiao|tingting|ting-ting|yaoyao|yunxi|普通话/i.test(v.name)) ||
    zh.find((v) => /zh[-_]CN/i.test(v.lang)) ||
    zh[0]
  return preferred || null
}

/** 当前设备是否已就绪可用 */
export function hasChineseVoice(): boolean {
  return speechSupported && window.speechSynthesis.getVoices().length > 0
}

/** 列表变化时通知（部分浏览器语音异步加载） */
export function onVoicesReady(cb: () => void): () => void {
  if (!speechSupported) return () => {}
  window.speechSynthesis.addEventListener('voiceschanged', cb)
  return () => window.speechSynthesis.removeEventListener('voiceschanged', cb)
}

export function stopSpeaking() {
  session++
  if (speechSupported) window.speechSynthesis.cancel()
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
    u.rate = opts.rate ?? 1
    u.pitch = 1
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
