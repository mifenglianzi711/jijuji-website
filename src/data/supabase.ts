// 《集句集》集句墙后端（Supabase，与「羊年春联选联页」同一个 Project）。
// 这里只放 Project URL 和 Publishable（anon）key：本来就是要发到浏览器的公开值，
// 数据权限由数据库 RLS 决定（匿名只能读未隐藏的作品、只能新增）。
// 绝不能把 service_role key 放进这个文件。
export const SUPABASE_URL = 'https://kbkpnffxfcdqfayuehfi.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_YlCVSzbB3ZbLks25Ca9-xg_9RaRc3Tn'

// 集句墙（公开列表）开关：2027-01-01 王老师定「公开列表先隐藏，先体验集句的乐趣」→ false。
// false 时试笔只存本机「我的集句」，不显示署名栏、不显示集句墙、不发任何请求。
// 以后要开：在 Supabase Dashboard 恢复 Project（或换新项目改上面两行）→ SQL Editor 跑 supabase/schema.sql → 把这里改 true → build 推送。
export const WALL_ENABLED = false
