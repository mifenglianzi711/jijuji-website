-- 《集句集》试笔 · 集句墙
-- 在 Supabase Dashboard -> SQL Editor 中整段执行（可重复执行）。
--
-- 权限口径：
-- 1. anon（匿名访客）：只能读未隐藏的作品（id/created_at/title/lines/sources/analysis/author），
--    只能新增作品（title/lines/sources/analysis/author），不能改、不能删、看不到 hidden 列。
-- 2. authenticated（后台管理员账号）：可查全部、可改 hidden = true 隐藏不当内容、可删除。
-- 3. service_role key 绝不放进前端。

create table if not exists public.jijuji_works (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  title text not null,
  lines text[] not null,
  sources jsonb not null default '[]'::jsonb,
  analysis text not null default '',
  author text not null default '',
  hidden boolean not null default false,

  -- 限制匿名输入长度，避免超长文本或灌水。
  constraint jijuji_works_title_len
    check (char_length(btrim(title)) between 1 and 20),
  constraint jijuji_works_lines_len
    check (
      array_length(lines, 1) = 4
      and char_length(btrim(lines[1])) between 1 and 20
      and char_length(btrim(lines[2])) between 1 and 20
      and char_length(btrim(lines[3])) between 1 and 20
      and char_length(btrim(lines[4])) between 1 and 20
    ),
  constraint jijuji_works_sources_shape
    check (jsonb_typeof(sources) = 'array' and jsonb_array_length(sources) <= 4),
  constraint jijuji_works_analysis_len
    check (char_length(analysis) <= 300),
  constraint jijuji_works_author_len
    check (char_length(btrim(author)) <= 20)
);

comment on table public.jijuji_works is
  '《集句集》试笔集句墙：匿名访客可提交并公开阅读，管理员可隐藏/删除。';
comment on column public.jijuji_works.hidden is
  '管理员隐藏标记：true = 不在架上显示。隐藏某条：update public.jijuji_works set hidden = true where id = 作品编号;';

-- 集句墙默认按最新在前读取。
create index if not exists jijuji_works_created_at_id_idx
  on public.jijuji_works (created_at desc, id desc);
create index if not exists jijuji_works_visible_idx
  on public.jijuji_works (hidden, created_at desc, id desc);

-- 先收回默认权限，再按最小权限显式授权。
revoke all on table public.jijuji_works from anon, authenticated;
revoke all on sequence public.jijuji_works_id_seq from anon, authenticated;

-- 匿名访客：只能读公开列（不含 hidden），只能写内容列。
grant select (id, created_at, title, lines, sources, analysis, author)
  on table public.jijuji_works to anon;
grant insert (title, lines, sources, analysis, author)
  on table public.jijuji_works to anon;
grant usage, select on sequence public.jijuji_works_id_seq to anon;

-- 后台管理员（authenticated）可完整管理。
grant select, insert, update, delete
  on table public.jijuji_works to authenticated;
grant usage, select on sequence public.jijuji_works_id_seq to authenticated;

alter table public.jijuji_works enable row level security;

-- 删除同名策略后再建，方便重复执行本文件。
drop policy if exists "anon_can_read_visible_jijuji_works" on public.jijuji_works;
drop policy if exists "anon_can_insert_jijuji_works" on public.jijuji_works;
drop policy if exists "authenticated_can_all_jijuji_works" on public.jijuji_works;

-- 匿名访客只能读未隐藏的作品。
create policy "anon_can_read_visible_jijuji_works"
  on public.jijuji_works
  for select
  to anon
  using (hidden = false);

-- 匿名访客只能新增，且新增的必须是可见行。
create policy "anon_can_insert_jijuji_works"
  on public.jijuji_works
  for insert
  to anon
  with check (hidden = false);

-- authenticated 是后台管理员角色，允许完整读写（含隐藏/删除）。
create policy "authenticated_can_all_jijuji_works"
  on public.jijuji_works
  for all
  to authenticated
  using (true)
  with check (true);
