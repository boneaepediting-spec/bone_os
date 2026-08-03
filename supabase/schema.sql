-- Bone OS — схема Supabase
-- Выполни в Supabase Dashboard → SQL Editor → New query → Run

create table if not exists app_state (
  id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table app_state enable row level security;

-- Приложение личное, однопользовательское, без Supabase Auth —
-- доступ открыт по anon-ключу. Ключ не секретный (он в браузере),
-- но если хочешь закрыть доступ чужим — не публикуй ссылку на сайт широко.
create policy "Allow anon read" on app_state
  for select using (true);

create policy "Allow anon insert" on app_state
  for insert with check (true);

create policy "Allow anon update" on app_state
  for update using (true);

-- Realtime — синк между устройствами без перезагрузки страницы
alter publication supabase_realtime add table app_state;
