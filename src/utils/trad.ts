import tradData from '../data/trad.json'

const strings = tradData.strings as Record<string, string>
const chars = tradData.chars as Record<string, string>

/** 标题繁化：整串映射优先（opencc 语境转换），逐字兜底（用户自拟标题等）。 */
export function trad(s: string): string {
  const whole = strings[s]
  if (whole) return whole
  return Array.from(s)
    .map((c) => chars[c] ?? c)
    .join('')
}
