-- Bone OS — схема Supabase.
-- Supabase Dashboard → SQL Editor → New query → вставить всё → Run.
-- Файл можно выполнять повторно: и на новом проекте, и поверх старой схемы.

-- ============================================================
-- 1. Данные приложения (одна JSON-строка)
-- ============================================================
create table if not exists app_state (
  id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table app_state enable row level security;

-- Старые открытые политики: доступ был у любого, кто знает anon-ключ
drop policy if exists "Allow anon read" on app_state;
drop policy if exists "Allow anon insert" on app_state;
drop policy if exists "Allow anon update" on app_state;

-- Теперь — только вошедший пользователь.
-- Регистрацию нужно выключить: Authentication → Sign In / Providers →
-- Email → "Allow new users to sign up" = off. Тогда войти может только тот,
-- кого ты сам добавил в Authentication → Users.
drop policy if exists "Owner read" on app_state;
drop policy if exists "Owner insert" on app_state;
drop policy if exists "Owner update" on app_state;
create policy "Owner read" on app_state for select to authenticated using (true);
create policy "Owner insert" on app_state for insert to authenticated with check (true);
create policy "Owner update" on app_state for update to authenticated using (true) with check (true);

-- Realtime — синк между устройствами
do $$
begin
  alter publication supabase_realtime add table app_state;
exception when duplicate_object then null;
end $$;

-- ============================================================
-- 2. Статистика видео (заполняет сервер раз в день)
-- ============================================================
create table if not exists video_stats (
  content_id text not null,
  platform text not null,
  url text,
  views bigint,
  likes bigint,
  comments bigint,
  fetched_at timestamptz not null default now(),
  primary key (content_id, platform)
);

alter table video_stats enable row level security;
drop policy if exists "Owner read stats" on video_stats;
create policy "Owner read stats" on video_stats for select to authenticated using (true);
-- Пишет только сервер (service role key обходит RLS)

-- ============================================================
-- 3. Картинки раскадровок — приватное хранилище
-- ============================================================
insert into storage.buckets (id, name, public)
values ('bone-os', 'bone-os', false)
on conflict (id) do nothing;

drop policy if exists "Bone OS read" on storage.objects;
drop policy if exists "Bone OS upload" on storage.objects;
drop policy if exists "Bone OS delete" on storage.objects;
create policy "Bone OS read" on storage.objects for select to authenticated using (bucket_id = 'bone-os');
create policy "Bone OS upload" on storage.objects for insert to authenticated with check (bucket_id = 'bone-os');
create policy "Bone OS delete" on storage.objects for delete to authenticated using (bucket_id = 'bone-os');
