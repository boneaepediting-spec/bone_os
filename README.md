# Bone OS

Личная операционная система бренда Bone.aep.
React + Vite. База — Supabase (Postgres, бесплатный тариф бессрочно).
Хостинг — Vercel.

---

## Что где лежит

```
src/config/brand.js      — KPI, пилары, цвета, соцсети, расценки (правь тут)
src/hooks/useStore.jsx   — всё состояние и CRUD-методы
src/services/storage.js  — Supabase + fallback на localStorage
src/App.jsx              — все экраны и навигация
supabase/schema.sql      — SQL для создания таблицы
```

---

# ШАГ 1. Проверь, что запускается

```bash
npm install
npm run dev
```

Открой `http://localhost:5173`. Все твои проекты и расходы уже внутри — работает пока на localStorage, база подключится на шаге 2.

**Если тут ошибка — стоп, пришли текст.** Дальше идти нет смысла.

---

# ШАГ 2. Создай проект Supabase

1. **supabase.com** → войди (можно через GitHub) → **New project**
2. Название: `bone-os`, задай пароль базы (сохрани его куда-нибудь), регион — ближайший к тебе
3. **Create new project**, подожди 1-2 минуты, пока поднимется

---

# ШАГ 3. Создай таблицу

1. В левом меню → **SQL Editor** → **New query**
2. Открой файл `supabase/schema.sql` из архива, скопируй всё содержимое
3. Вставь в редактор → **Run** (или Ctrl+Enter)
4. Должно появиться "Success. No rows returned"

---

# ШАГ 4. Получи ключи

1. Левое меню → **Project Settings** (шестерёнка внизу) → **API**
2. Скопируй два значения:
   - **Project URL** (вида `https://xxxxx.supabase.co`)
   - **anon public** ключ (длинная строка начинается на `eyJ...`)

---

# ШАГ 5. Впиши ключи локально

```bash
cp .env.example .env
```

Открой `.env`, впиши:

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

Перезапусти:

```bash
npm run dev
```

**Проверка:** добавь карточку → обнови страницу → карточка на месте. В Supabase Dashboard → **Table Editor** → `app_state` — должна появиться строка с id `bone-os`.

---

# ШАГ 6. Деплой на Vercel

1. Залей проект в GitHub:

```bash
git init
git add .
git commit -m "Bone OS"
git branch -M main
git remote add origin https://github.com/ТВОЙ_ЮЗЕР/bone-os.git
git push -u origin main
```

2. **vercel.com** → **Add New** → **Project** → выбери репозиторий `bone-os`
3. Vercel сам определит Vite. Framework Preset: **Vite**
4. Разверни **Environment Variables**, добавь оба ключа:
   - `VITE_SUPABASE_URL` = тот же URL
   - `VITE_SUPABASE_ANON_KEY` = тот же ключ
5. **Deploy**

Через минуту получишь ссылку вида `bone-os.vercel.app`.

---

# Финальная проверка

1. Открой ссылку на компьютере, добавь карточку
2. Открой ту же ссылку на телефоне
3. Карточка должна появиться сама — это и есть синк в реальном времени

---

# Если что-то не так

| Что видишь | Причина |
|---|---|
| Данные не сохраняются, в консоли тихо | `.env` не заполнен — приложение молча на localStorage |
| Локально работает, на сайте нет | Ключи не добавлены в Vercel → Environment Variables |
| В консоли ошибка от Supabase про permissions | Не выполнен `schema.sql` или RLS-политики не применились — перепроверь шаг 3 |
| После Deploy старые данные видны, новых нет | Vercel закэшировал билд — Settings → Deployments → **Redeploy** |

Консоль браузера — **F12** → вкладка Console — там всегда написана точная причина.

---

# Важно понимать

- **Ключи Supabase не секретные** — anon-ключ specifically для браузера, это нормально.
- **localStorage пишется всегда**, даже с подключённой базой. Отвалится интернет — ничего не потеряешь.
- **Realtime работает из коробки** — при сохранении на одном устройстве другое обновится само, без перезагрузки.
- Данные — **одна JSON-строка** в таблице `app_state`. Для личного инструмента это проще, чем 18 таблиц.
