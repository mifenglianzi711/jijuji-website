import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../data/supabase'
import type { WallInput, WallWork } from '../types'

export const WALL_PAGE = 24

const WALL_COLUMNS = 'id,created_at,title,lines,sources,analysis,author'

function headers(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    ...extra,
  }
}

/** 读取集句墙：最新在前；隐藏（hidden）的行由数据库 RLS 过滤，前端拿不到。 */
export async function fetchWall(offset = 0, limit = WALL_PAGE): Promise<WallWork[]> {
  const qs = new URLSearchParams({
    select: WALL_COLUMNS,
    order: 'created_at.desc,id.desc',
    limit: String(limit),
    offset: String(offset),
  })
  const res = await fetch(`${SUPABASE_URL}/rest/v1/jijuji_works?${qs.toString()}`, {
    headers: headers(),
  })
  if (!res.ok) throw new Error(`wall fetch ${res.status}`)
  const data: unknown = await res.json()
  return Array.isArray(data) ? (data as WallWork[]) : []
}

/** 把一首集句贴到集句墙，返回数据库里的那条记录。 */
export async function postWall(input: WallInput): Promise<WallWork> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/jijuji_works`, {
    method: 'POST',
    headers: headers({
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    }),
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error(`wall post ${res.status}`)
  const data: unknown = await res.json()
  return (Array.isArray(data) ? data[0] : data) as WallWork
}
