// 《集句集》集句墙后端（Supabase，与「羊年春联选联页」同一个 Project）。
// 这里只放 Project URL 和 Publishable（anon）key：本来就是要发到浏览器的公开值，
// 数据权限由数据库 RLS 决定（匿名只能读未隐藏的作品、只能新增）。
// 绝不能把 service_role key 放进这个文件。
export const SUPABASE_URL = 'https://kbkpnffxfcdqfayuehfi.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_YlCVSzbB3ZbLks25Ca9-xg_9RaRc3Tn'
