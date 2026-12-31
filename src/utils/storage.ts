import type { MyWork } from '../types'

const KEY = 'jijuji_works_v1'

export function loadWorks(): MyWork[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const data = JSON.parse(raw)
    return Array.isArray(data) ? (data as MyWork[]) : []
  } catch {
    return []
  }
}

export function saveWorks(works: MyWork[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(works))
  } catch {
    // 隐私模式或存储已满时静默忽略
  }
}
