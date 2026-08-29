import React, { createContext, useContext, useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { createClient } from "@supabase/supabase-js";

/* ============================================================
   BONE OS — единый файл.
   Порядок: конфиг бренда → storage (Supabase) → store → интерфейс.
   Облако и синхронизация работают как раньше (нужны env-переменные
   VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY на Vercel).
   ============================================================ */

/* ===== КОНФИГ БРЕНДА ===== */
/* Все факты, KPI, пилары, бренд-цвета. Правь тут — не по компонентам. */
const CONFIG = {
  brand: {
    name: "Bone.aep",
    vision: "Личный бренд вокруг контента, видеопродакшна и пути к своему бизнесу.",
    seasonGoal: "Создать первое настоящее ядро аудитории",
    deadline: "2026-08-31",
  },
  platforms: ["TikTok", "YouTube", "Instagram", "Telegram"],
  // Куда обычно уходит один и тот же вертикальный ролик — кнопка «Шорт везде»
  shortPlatforms: ["TikTok", "YouTube", "Instagram"],
  // Форматы контента — у шортсов и длинных роликов разная логика и цели
  // Типы источников дохода. tab — куда ведёт кнопка «Открыть»
  // Bonepacks
  packStatuses: [
    { id: "idea", label: "Идея", color: "#8A8296" },
    { id: "dev", label: "In Development", color: "#D9A03B" },
    { id: "ready", label: "Готов", color: "#6E9CD9" },
    { id: "live", label: "В продаже", color: "#3D9A5C" },
  ],
  packStages: ["Pre-launch", "Launch", "Post-launch", "Scaling"],
  feedbackTypes: [
    { id: "request", label: "Запрос", color: "#9146FF" },
    { id: "review", label: "Отзыв", color: "#3D9A5C" },
    { id: "problem", label: "Проблема", color: "#D96E6E" },
    { id: "idea", label: "Идея", color: "#D9A03B" },
  ],
  roadmapColumns: [
    { id: "now", label: "Сейчас", color: "#3D9A5C" },
    { id: "next", label: "Дальше", color: "#D9A03B" },
    { id: "later", label: "Потом", color: "#8A8296" },
  ],

  incomeTypes: [
    { id: "products", label: "Цифровые продукты", color: "#9146FF" },
    { id: "clients", label: "Клиентская работа", color: "#3D9A5C" },
    { id: "commercial", label: "Коммерческие съёмки", color: "#6E9CD9" },
    { id: "other", label: "Другое", color: "#8A8296" },
  ],

  contentFormats: [
    { id: "short", label: "Шортс", color: "#9146FF", platforms: ["TikTok", "YouTube", "Instagram"] },
    { id: "long", label: "Длинное видео", color: "#E0616F", platforms: ["YouTube"] },
  ],
  pillars: [
    { id: "bip", name: "Путь и бизнес", target: 40, color: "#9146FF", desc: "Как строю Ethena Visuals: клиенты, доходы, ошибки, закулисье работы" },
    { id: "edit", name: "Монтаж и польза", target: 30, color: "#3D9A5C", desc: "Приёмы монтажа, разборы, советы новичкам — то, чему учишь" },
    { id: "self", name: "Развитие", target: 20, color: "#6E9CD9", desc: "Дисциплина, обучение, мышление, как расту как специалист" },
    { id: "life", name: "Личное", target: 10, color: "#B07FD9", desc: "Жизнь, путешествия, что происходит вне работы" },
  ],
  // Недельные цели. source: откуда брать факт автоматически
  //   content_published — опубликованные видео за неделю (из вкладки Контент)
  //   tg_posts          — посты в Telegram за неделю (из вкладки Telegram)
  //   outreach_sent     — отправленные аутрич-сообщения (из вкладки Клиенты)
  //   manual            — вводишь цифру руками
  // Источники факта для целей. auto — считается из данных, manual — вводишь сам.
  goalMetrics: [
    { id: "tg", label: "Подписчики Telegram", auto: true, unit: "" },
    { id: "ig", label: "Подписчики Instagram", auto: true, unit: "" },
    { id: "tt", label: "Подписчики TikTok", auto: true, unit: "" },
    { id: "yt", label: "Подписчики YouTube", auto: true, unit: "" },
    { id: "videos_published", label: "Опубликовано видео (всё)", auto: true, unit: "" },
    { id: "shorts_published", label: "Опубликовано шортсов", auto: true, unit: "" },
    { id: "long_published", label: "Опубликовано длинных видео", auto: true, unit: "" },
    { id: "total_views", label: "Просмотры всего", auto: true, unit: "" },
    { id: "earned", label: "Заработано", auto: true, unit: "$" },
    { id: "clients", label: "Клиентов", auto: true, unit: "" },
    { id: "outreach_total", label: "Написал лидам (аутрич)", auto: true, unit: "" },
    { id: "outreach_clients", label: "Лидов стали клиентами", auto: true, unit: "" },
    { id: "manual", label: "Свой счётчик (ввожу сам)", auto: false, unit: "" },
  ],

  weeklyGoals: [
    { id: "videos", label: "Видео опубликовано", target: 3, source: "content_published" },
    { id: "tg_posts", label: "Постов в Telegram", target: 3, source: "tg_posts" },
    { id: "outreach", label: "Написал клиентам", target: 5, source: "outreach_sent" },
    { id: "ideas", label: "Записал идей", target: 5, source: "ideas_added" },
  ],
  statuses: ["Идея", "Сценарий", "Съёмка", "Монтаж", "Опубликовано"],
  tgTags: [
    { id: "live", label: "Live", color: "#E0616F" },
    { id: "insight", label: "Инсайт", color: "#9146FF" },
    { id: "case", label: "Кейс", color: "#3D9A5C" },
    { id: "behind", label: "Закулисье", color: "#B07FD9" },
    { id: "process", label: "Процесс", color: "#6EBFD9" },
    { id: "mistake", label: "Ошибка", color: "#D96E6E" },
    { id: "howto", label: "Разбор", color: "#6E9CD9" },
    { id: "tools", label: "Инструменты", color: "#D9A03B" },
    { id: "personal", label: "Личное", color: "#E88BA0" },
    { id: "product", label: "Продукт", color: "#7FD9C4" },
    { id: "news", label: "Новость", color: "#8A7BE8" },
    { id: "opinion", label: "Мнение", color: "#D98B5F" },
    { id: "question", label: "Вопрос", color: "#C4A85F" },
    { id: "result", label: "Результат", color: "#5FBF8A" },
  ],
  // Цвета, из которых выбирается оформление для своей рубрики
  tagColors: ["#9146FF", "#3D9A5C", "#D96E6E", "#6E9CD9", "#D9A03B", "#E88BA0", "#7FD9C4", "#8A7BE8", "#D98B5F", "#B07FD9"],
  tgStatuses: ["Идея", "Готово", "Опубликовано"],
  clientRegions: ["CIS", "US", "Другое"],
  clientCurrencies: ["USD", "PLN", "RUB", "Другое"],
  rateCard: [
    { id: "rc1", service: "Short-form монтаж (до 60 сек)", price: 50, currency: "USD" },
    { id: "rc2", service: "YouTube видео (5-15 мин)", price: 200, currency: "USD" },
    { id: "rc3", service: "Motion-графика / анимация", price: 120, currency: "USD" },
    { id: "rc4", service: "Цветокоррекция (за минуту)", price: 15, currency: "USD" },
  ],
  clientStatuses: ["Бриф", "В работе", "Ревью", "Сдано", "Оплачено"],
  trendStatuses: ["Замечено", "В работе", "Использовано"],
  insightTags: ["Идея для видео", "Частый вопрос", "Похвала", "Критика"],
  outreachStatuses: [
    { id: "new", label: "Не отправлял", color: "#8A8296" },
    { id: "sent", label: "Отправил", color: "#6E9CD9" },
    { id: "replied", label: "Ответили", color: "#D9A03B" },
    { id: "client", label: "Стал клиентом", color: "#3D9A5C" },
    { id: "rejected", label: "Отказ", color: "#D96E6E" },
  ],
  niches: ["Финансы", "Фитнес", "Бизнес", "Крипто", "Гейминг", "Обучение", "Lifestyle", "Тех", "Другое"],

  // Расходы

  // Банк вдохновения — теги приёмов
  inspirationTags: [
    { id: "vfx", label: "Visual Effects", color: "#D9843B" },
    { id: "subs", label: "Subtitles / Fonts", color: "#6E9CD9" },
    { id: "comp", label: "Composition / Colours", color: "#5FA86E" },
    { id: "sound", label: "Music / Sound Design", color: "#B07FD9" },
    { id: "transition", label: "Transitions", color: "#D96E6E" },
    { id: "hook", label: "Hooks / Intros", color: "#9146FF" },
  ],

  // Ресурсы
  resourceTypes: [
    // Монтаж и постпродакшн
    "Монтаж", "Цветокор", "Звук", "Графика/моушн", "VFX", "Титры/субтитры",
    // Материалы
    "Пресеты", "LUTs", "Плагины", "Шрифты", "Музыка", "SFX", "Футаж", "Шаблоны",
    // Съёмка
    "Съёмка", "Свет", "Техника",
    // Работа и рост
    "Софт", "Клиенты", "Продвижение", "Обучение", "Референсы", "Другое",
  ],

  // Автоподсказка категории по ключевым словам в тексте конспекта.
  // Проверяется сверху вниз, первое совпадение выигрывает.
  // Блоки сценария по умолчанию. Пользователь может менять их под себя.
  defaultScriptBlocks: [
    { id: "hook", label: "Хук", hint: "Первые 3 секунды — зачем смотреть дальше" },
    { id: "conflict", label: "Конфликт", hint: "Какая проблема или боль" },
    { id: "solution", label: "Решение", hint: "Как решается, по шагам" },
    { id: "cta", label: "Финал / CTA", hint: "Вывод или призыв" },
  ],
  // Готовые наборы блоков — переключаются одной кнопкой
  scriptPresets: [
    { name: "Шортс", blocks: ["Хук", "Конфликт", "Решение", "Финал / CTA"] },
    { name: "Обучающий", blocks: ["Хук", "Проблема", "Шаг 1", "Шаг 2", "Шаг 3", "Итог"] },
    { name: "Кейс", blocks: ["Хук", "Задача", "Что сделал", "Результат", "CTA"] },
    { name: "Простой", blocks: ["Хук", "Основное", "Финал"] },
  ],
  // Планы кадров для раскадровки
  shotTypes: ["Крупный", "Средний", "Общий", "Деталь", "Экран", "B-roll"],

  // Группы категорий — чтобы фильтр не превращался в длинную ленту
  resourceGroups: [
    { name: "Пост", types: ["Монтаж", "Цветокор", "Звук", "Графика/моушн", "VFX", "Титры/субтитры"] },
    { name: "Материалы", types: ["Пресеты", "LUTs", "Плагины", "Шрифты", "Музыка", "SFX", "Футаж", "Шаблоны"] },
    { name: "Съёмка", types: ["Съёмка", "Свет", "Техника"] },
    { name: "Работа", types: ["Софт", "Клиенты", "Продвижение", "Обучение", "Референсы", "Другое"] },
  ],

  categoryHints: [
    { category: "Звук", words: ["sfx", "звук", "аудио", "audio", " db", "дб", "громкост", "sound", "миксинг", "эквалайзер", "шумоподав", "denoise", "нормализ", "компрессор", "реверб"] },
    { category: "Музыка", words: ["музык", "трек", "epidemic", "artlist", "audio library", "лицензионн", "бит ", "саундтрек"] },
    { category: "Цветокор", words: ["цветокор", "color", "грейдинг", "экспозиц", "баланс белого", "контраст", "насыщенност", "кривые", "curves", "hsl", "тени и свет"] },
    { category: "LUTs", words: ["lut", "лут", "куб файл", ".cube"] },
    { category: "Графика/моушн", words: ["моушн", "motion", "анимац", "keyframe", "кейфрейм", "easing", "траектор", "инфографик", "плашк", "нижняя треть"] },
    { category: "VFX", words: ["vfx", "композит", "трекинг", "tracking", "маск", "rotoscop", "ротоскоп", "хромакей", "green screen", "партикл"] },
    { category: "Титры/субтитры", words: ["субтитр", "титр", "caption", "текст на экран", "автосубтитр", "whisper"] },
    { category: "Пресеты", words: ["пресет", "preset", "заготовк"] },
    { category: "Плагины", words: ["плагин", "plugin", "расширени", "скрипт", "extension"] },
    { category: "Шрифты", words: ["шрифт", "font", "типографик", "гарнитур"] },
    { category: "Футаж", words: ["футаж", "footage", "b-roll", "броллы", "стоков", "pexels", "storyblocks"] },
    { category: "Шаблоны", words: ["шаблон", "template", "mogrt", "проект aep"] },
    { category: "Монтаж", words: ["монтаж", "склейк", "нарезк", "ритм", "timeline", "таймлайн", "джамп кат", "jump cut", "переход", "transition", "темп"] },
    { category: "Съёмка", words: ["съёмк", "съемк", "камер", "объектив", "композиц", "кадр", "штатив", "стабилизац", "iso", "выдержк", "диафрагм", "фокус"] },
    { category: "Свет", words: ["свет", "освещен", "софтбокс", "кольцев", "трёхточеч", "lighting", "экспонир"] },
    { category: "Техника", words: ["микрофон", "петличк", "sd карт", "накопител", "ssd", "штатив", "риг", "оборудован"] },
    { category: "Софт", words: ["premiere", "after effects", "davinci", "резолв", "фотошоп", "photoshop", "blender", "capcut", "final cut", "софт"] },
    { category: "Клиенты", words: ["клиент", "бриф", "договор", "предоплат", "смет", "прайс", "правк", "техзадан", "тз "] },
    { category: "Продвижение", words: ["хук", "hook", "алгоритм", "охват", "просмотр", "ретеншн", "retention", "тренд", "виральн", "удержан", "подписчик"] },
    { category: "Обучение", words: ["курс", "урок", "модуль", "лекци", "книг", "глава", "конспект"] },
    { category: "Референсы", words: ["референс", "reference", "вдохновени", "пример работ", "разбор ролик"] },
  ],

  // Апгрейды самого приложения
  upgradePriorities: [
    { id: "must", label: "Очень нужно", color: "#E06B6B" },
    { id: "want", label: "Хочу", color: "#D9A03B" },
    { id: "maybe", label: "Когда-нибудь", color: "#635a75" },
  ],
  upgradeStatuses: ["Идея", "В работе", "Готово"],
  social: [
    { id: "tiktok", label: "TikTok", handle: "@bone_aep", url: "https://www.tiktok.com/@bone_aep" },
    { id: "youtube", label: "YouTube", handle: "@bone_aep", url: "https://youtube.com/@bone_aep" },
    { id: "instagram", label: "Instagram", handle: "@bone_aep", url: "https://www.instagram.com/bone_aep" },
    { id: "telegram", label: "Telegram", handle: "@bone_aep", url: "https://t.me/bone_aep" },
  ],
  website: "boneaep.com",
  brandColors: {
    primary: [
      { name: "Violet", hex: "#7F00FF", pantone: "266 C" },
      { name: "Dark Purple", hex: "#11001C", pantone: "Black 6 C" },
      { name: "Violet Haze", hex: "#E7DFEA", pantone: "663 C" },
    ],
    secondary: [
      { name: "Deep Royal Violet", hex: "#311B92", pantone: "2735 C" },
      { name: "Electric Purple", hex: "#9146FF", pantone: "2665 C" },
      { name: "Lavender Mist", hex: "#8A3BD9", pantone: "7442 C" },
      { name: "Soft Lilac", hex: "#BAA2EB", pantone: "Violet 0631 C" },
    ],
  },
  typography: {
    display: "Geist Bold / SemiBold — заголовки, логотип",
    body: "Geist Regular / Medium — основной текст",
    numbers: "Geist tabular-nums — все цифры и суммы",
    accent: "Playfair Display Italic — только слоган",
  },
  logoRules: [
    "Кость всегда слева от текста, наклон −18°",
    "Точка между bone и aep — всегда Electric Purple #9146FF",
    "Минимальный размер по высоте — 20px, иначе кость теряет форму",
    "На тёмном фоне текст белый, на светлом — Dark Purple #11001C",
    "Слоган ставится только под логотипом, не рядом",
  ],
  tagline: "makes video better",
};

/* ===== STORAGE (SUPABASE) ===== */
/**
 * Storage-адаптер Bone OS — Supabase.
 *
 * Данные пишутся В ОБА места: облако (Supabase) и localStorage (кэш/страховка).
 *
 * Защита от потери данных:
 *  - Если облако настроено, но при старте не ответило (пауза/сеть) — мы НЕ
 *    даём приложению затереть облачные данные локальными. Сохранение в облако
 *    блокируется до тех пор, пока хотя бы одно успешное чтение не подтвердит связь.
 *  - localStorage пишется всегда, поэтому данные не теряются даже офлайн.
 */



const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const ROW_ID = 'bone-os';

// Уникальный ID этого клиента (вкладки/устройства на время сессии).
// Нужен, чтобы отличать СВОИ записи в realtime от чужих и не применять
// собственное эхо — именно оно откатывало только что добавленные элементы.
const CLIENT_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
const LOCAL_KEY = 'bone-os-state-v1';

// Статус связи с облаком. Пока не подтверждён успешным чтением —
// в облако не пишем, чтобы не затереть реальные данные.
let cloudConfirmed = false;
let cloudReachable = isConfigured; // оптимистично, уточнится при первом чтении

function getStorageStatus() {
  if (!isConfigured) return 'local';        // облако вообще не настроено
  if (!cloudReachable) return 'offline';    // настроено, но не отвечает
  return 'cloud';                           // всё работает
}

/**
 * Загружает состояние.
 * Возвращает объект с данными, либо null — но null означает строго
 * «данных точно нет, это первый запуск». Если связь не удалось проверить,
 * возвращается пустой объект {} — чтобы приложение НЕ подставило
 * стартовые примеры поверх реальных данных.
 */
async function loadState() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('app_state')
        .select('state')
        .eq('id', ROW_ID)
        .maybeSingle();

      if (error) {
        // База не ответила (пауза/сеть/права) — НЕ подтверждаем связь,
        // сохранение в облако заблокировано, локальные данные не затрут облачные.
        cloudReachable = false;
        console.error('Supabase недоступна при загрузке — работаю из localStorage:', error);
        const local = loadLocal();
        // Нет и локальных? Возвращаем {}, а не null: неизвестно, есть ли данные
        // в облаке, поэтому примеры показывать нельзя.
        return local !== null ? local : {};
      }

      // Связь есть — ответу можно доверять
      cloudConfirmed = true;
      cloudReachable = true;

      if (data && data.state) return data.state;

      // Строки в базе нет. Если есть локальные — берём их, иначе это
      // действительно первый запуск (null → приложение покажет примеры).
      return loadLocal();
    } catch (e) {
      cloudReachable = false;
      console.error('Supabase недоступна (исключение):', e);
      const local = loadLocal();
      return local !== null ? local : {};
    }
  }
  // Облако не настроено (нет ключей). Локальные данные вернём, но
  // NULL не возвращаем: иначе приложение решит, что это первый запуск,
  // и покажет демо-примеры поверх реальных данных, лежащих в облаке.
  const local = loadLocal();
  return local !== null ? local : {};
}

async function saveState(state) {
  // localStorage — всегда
  saveLocal(state);

  if (!supabase) return;

  // Если связь ещё не подтверждена (база могла спать на старте) —
  // пробуем разбудить её чтением. Получилось — продолжаем и сохраняем.
  // Не получилось — данные уже в localStorage, потери нет.
  if (!cloudConfirmed) {
    const woke = await retryCloud();
    if (!woke) {
      console.warn('Облако недоступно, данные сохранены локально. Повторю при следующем изменении.');
      return;
    }
  }

  try {
    const { error } = await supabase
      .from('app_state')
      .upsert({ id: ROW_ID, state: { ...state, __writer: CLIENT_ID }, updated_at: new Date().toISOString() });

    if (error) {
      cloudReachable = false;
      console.error('Supabase save failed (сохранено локально):', error);
    } else {
      cloudReachable = true;
    }
  } catch (e) {
    cloudReachable = false;
    console.error('Supabase save failed (исключение):', e);
  }
}

/**
 * Повторная попытка «разбудить» облако — вызвать, когда захотим
 * восстановить связь без перезагрузки страницы. Возвращает true при успехе.
 */
async function retryCloud() {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from('app_state').select('id').eq('id', ROW_ID).maybeSingle();
    if (!error) {
      cloudConfirmed = true;
      cloudReachable = true;
      return true;
    }
  } catch (e) {
    // ignore
  }
  cloudReachable = false;
  return false;
}

function subscribeToState(onChange) {
  if (!supabase) return () => {};

  const channel = supabase
    .channel('app_state_changes')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'app_state', filter: `id=eq.${ROW_ID}` },
      (payload) => {
        const incoming = payload.new && payload.new.state;
        if (!incoming) return;
        // Игнорируем собственное эхо — иначе оно затирает свежие изменения
        if (incoming.__writer === CLIENT_ID) return;
        onChange(incoming);
      }
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocal(state) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('localStorage write failed:', e);
  }
}

/* ===== STORE ===== */
const seedContent = [
  { id: "c1", title: "Как я ушёл в монтаж без опыта", platform: "TikTok", pillarId: "bip", status: "Опубликовано", date: "2026-06-10", views: 8400, likes: 612 },
  { id: "c2", title: "3 ошибки в цветокоре новичков", platform: "YouTube", pillarId: "edit", status: "Монтаж", date: "2026-06-20" },
  { id: "c4", title: "День из жизни — съёмка в Варшаве", platform: "Instagram", pillarId: "life", status: "Сценарий", date: "2026-06-21" },
  { id: "c5", title: "Первый клиент Ethena Visuals — кейс", platform: "Telegram", pillarId: "bip", status: "Съёмка", date: "2026-06-23" },
];

const seedAudience = [
  { id: "a1", date: "2026-06-18", tt: 1100, tg: 700, yt: 76, ig: 54 },
];

const seedTgPosts = [
  { id: "t1", title: "Почему я выбрал монтаж, а не дизайн", tagId: "insight", status: "Опубликовано", date: "2026-06-12" },
  { id: "t2", title: "Кейс: первый платный заказ", tagId: "case", status: "Готово", date: "2026-06-20" },
];

const seedProjects = [
  { id: "p1", client: "rus", videoTitle: "rus claude", contact: "", region: "CIS", service: "rus claude", status: "Оплачено", deadline: "", payment: 150, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p2", client: "rs storm", videoTitle: "сьемка 6 reels + 1 com", contact: "", region: "CIS", service: "сьемка 6 reels + 1 com", status: "Оплачено", deadline: "", payment: 220, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p3", client: "raster", videoTitle: "steam 3 video", contact: "", region: "CIS", service: "steam 3 video", status: "Оплачено", deadline: "", payment: 50, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p4", client: "pinchuk", videoTitle: "saas nationgraph part 2", contact: "", region: "CIS", service: "saas nationgraph part 2", status: "Оплачено", deadline: "", payment: 400, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p5", client: "pve.win", videoTitle: "animation + general show", contact: "", region: "CIS", service: "animation + general show", status: "Оплачено", deadline: "", payment: 300, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p6", client: "pinchuk", videoTitle: "saas nationgraph", contact: "", region: "CIS", service: "saas nationgraph", status: "Оплачено", deadline: "", payment: 300, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p7", client: "bone.aep", videoTitle: "raw footage pack", contact: "", region: "CIS", service: "raw footage pack", status: "Оплачено", deadline: "", payment: 10, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p8", client: "raster", videoTitle: "видео 2 стим", contact: "", region: "CIS", service: "видео 2 стим", status: "Оплачено", deadline: "", payment: 50, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p9", client: "rus", videoTitle: "rus delegation betting", contact: "", region: "CIS", service: "rus delegation betting", status: "Оплачено", deadline: "", payment: 40, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p10", client: "rus", videoTitle: "рус правки за мейн ро", contact: "", region: "CIS", service: "рус правки за мейн ро", status: "Оплачено", deadline: "", payment: 15, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p11", client: "rus", videoTitle: "рус делегация беттинг", contact: "", region: "CIS", service: "рус делегация беттинг", status: "Оплачено", deadline: "", payment: 70, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p12", client: "pve.win", videoTitle: "pve delegation locos", contact: "", region: "CIS", service: "pve delegation locos", status: "Оплачено", deadline: "", payment: 7, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p13", client: "rus", videoTitle: "rus", contact: "", region: "CIS", service: "rus", status: "Оплачено", deadline: "", payment: 385, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p14", client: "pve.win", videoTitle: "pve", contact: "", region: "CIS", service: "pve", status: "Оплачено", deadline: "", payment: 520, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p15", client: "raster", videoTitle: "стим видео", contact: "", region: "CIS", service: "стим видео", status: "Оплачено", deadline: "", payment: 70, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p16", client: "rus", videoTitle: "пак 8 руслан", contact: "", region: "CIS", service: "пак 8 руслан", status: "Оплачено", deadline: "", payment: 50, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p17", client: "pve.win", videoTitle: "делегация пве", contact: "", region: "CIS", service: "делегация пве", status: "Оплачено", deadline: "", payment: 20, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p18", client: "pve.win", videoTitle: "5 shorts 2 animation", contact: "", region: "CIS", service: "5 shorts 2 animation", status: "Оплачено", deadline: "", payment: 440, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p19", client: "rus", videoTitle: "Ruslan (#1) аванс", contact: "", region: "CIS", service: "Ruslan (#1) аванс", status: "Оплачено", deadline: "", payment: 200, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p20", client: "bone.aep", videoTitle: "2 packs sell", contact: "", region: "CIS", service: "2 packs sell", status: "Оплачено", deadline: "", payment: 25, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p21", client: "pve.win", videoTitle: "pve pitch deck", contact: "", region: "CIS", service: "pve pitch deck", status: "Оплачено", deadline: "", payment: 175, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p22", client: "rus", videoTitle: "pack 7", contact: "", region: "CIS", service: "pack 7", status: "Оплачено", deadline: "", payment: 240, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p23", client: "pve.win", videoTitle: "1 partial payment for work", contact: "", region: "CIS", service: "1 partial payment for work", status: "Оплачено", deadline: "", payment: 300, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p24", client: "cryptostonks", videoTitle: "without kyc videos 8 min", contact: "", region: "CIS", service: "without kyc videos 8 min", status: "Оплачено", deadline: "", payment: 260, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p25", client: "eugene", videoTitle: "UGC video 15 sec", contact: "", region: "CIS", service: "UGC video 15 sec", status: "Оплачено", deadline: "", payment: 60, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p26", client: "rs storm", videoTitle: "rs storm next part", contact: "", region: "CIS", service: "rs storm next part", status: "Сдано", deadline: "", payment: 267, currency: "USD", paid: false, footageLink: "", archived: false },
  { id: "p27", client: "kiril", videoTitle: "bingx promo", contact: "", region: "CIS", service: "bingx promo", status: "Оплачено", deadline: "", payment: 50, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p28", client: "cryptostonks", videoTitle: "cryptostonks weex", contact: "", region: "CIS", service: "cryptostonks weex", status: "Оплачено", deadline: "", payment: 110, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p29", client: "rus", videoTitle: "rus 5 pack", contact: "", region: "CIS", service: "rus 5 pack", status: "Оплачено", deadline: "", payment: 350, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p30", client: "rus", videoTitle: "naz delegation", contact: "", region: "CIS", service: "naz delegation", status: "Оплачено", deadline: "", payment: 15, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p31", client: "daniel", videoTitle: "danielka trade cafe", contact: "", region: "CIS", service: "danielka trade cafe", status: "Оплачено", deadline: "", payment: 110, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p32", client: "pve.win", videoTitle: "delegation pve nazar", contact: "", region: "CIS", service: "delegation pve nazar", status: "Оплачено", deadline: "", payment: 20, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p33", client: "eugene", videoTitle: "ui aixio", contact: "", region: "CIS", service: "ui aixio", status: "Оплачено", deadline: "", payment: 60, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p34", client: "delegation", videoTitle: "naz 3 pack", contact: "", region: "CIS", service: "naz 3 pack", status: "Оплачено", deadline: "", payment: 10, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p35", client: "delegation", videoTitle: "video yuz1k to nazar", contact: "", region: "CIS", service: "video yuz1k to nazar", status: "Оплачено", deadline: "", payment: 20, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p36", client: "pve.win", videoTitle: "pvp video", contact: "", region: "CIS", service: "pvp video", status: "Оплачено", deadline: "", payment: 620, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p37", client: "daniel", videoTitle: "danielka velvet", contact: "", region: "CIS", service: "danielka velvet", status: "Оплачено", deadline: "", payment: 70, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p38", client: "rus", videoTitle: "video pack 2", contact: "", region: "CIS", service: "video pack 2", status: "Оплачено", deadline: "", payment: 350, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p39", client: "rs storm", videoTitle: "сьемка май + видео + фотосессии", contact: "", region: "CIS", service: "сьемка май + видео + фотосессии", status: "Оплачено", deadline: "", payment: 290, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p40", client: "raster", videoTitle: "raster", contact: "", region: "CIS", service: "raster", status: "Оплачено", deadline: "", payment: 70, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p41", client: "raster", videoTitle: "raster video 4", contact: "", region: "CIS", service: "raster video 4", status: "Оплачено", deadline: "", payment: 55, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p42", client: "rus", videoTitle: "делегация 2 оплаты руслан", contact: "", region: "CIS", service: "делегация 2 оплаты руслан", status: "Оплачено", deadline: "", payment: 200, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p43", client: "strus 18", videoTitle: "strus 18 video 2", contact: "", region: "CIS", service: "strus 18 video 2", status: "Оплачено", deadline: "", payment: 70, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p44", client: "delegation", videoTitle: "VPN last week rus", contact: "", region: "CIS", service: "VPN last week rus", status: "Оплачено", deadline: "", payment: 60, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p45", client: "delegation", videoTitle: "Raster delegation", contact: "", region: "CIS", service: "Raster delegation", status: "Оплачено", deadline: "", payment: 100, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p46", client: "rs storm", videoTitle: "rs storm червень", contact: "", region: "CIS", service: "rs storm червень", status: "Оплачено", deadline: "", payment: 230, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p47", client: "rus", videoTitle: "rus delegation vpn 3week", contact: "", region: "CIS", service: "rus delegation vpn 3week", status: "Оплачено", deadline: "", payment: 190, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p48", client: "strus 18", videoTitle: "video 1 - марафон шорт", contact: "", region: "CIS", service: "video 1 - марафон шорт", status: "Оплачено", deadline: "", payment: 70, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p49", client: "rus", videoTitle: "rus оплата 2 delegation", contact: "", region: "CIS", service: "rus оплата 2 delegation", status: "Оплачено", deadline: "", payment: 100, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p50", client: "igor na kawę", videoTitle: "igor na kawę", contact: "", region: "CIS", service: "igor na kawę", status: "Оплачено", deadline: "", payment: 100, currency: "USD", paid: true, footageLink: "", archived: true },
  { id: "p51", client: "feraly", videoTitle: "sfx making", contact: "", region: "CIS", service: "sfx making", status: "Оплачено", deadline: "", payment: 150, currency: "USD", paid: true, footageLink: "", archived: true },
];

const seedInspiration = [
  { id: "insp1", title: "Premiere Pro gaussian blur layering", tags: ["vfx"], link: "https://x.com/vfx", note: "" },
  { id: "insp2", title: "IRL subtitles introducing character", tags: ["subs", "vfx"], link: "https://youtu.be/ueJ?t=463", note: "Субтитры как часть сцены, не оверлей" },
  { id: "insp3", title: "Grand reveal — angel sounds", tags: ["comp", "sound"], link: "https://youtu.be/V0?t=928", note: "" },
];

const seedPacks = [
  {
    id: "pk1",
    name: "Bone Sound 01",
    status: "dev",
    price: 15,
    goalSold: 100,
    sold: 0,
    revenue: 0,
    releaseDate: "",
    version: "1.0",
    note: "Первый звуковой пак",
    categories: ["Deep", "Hits", "Impacts", "Whooshes", "Risers", "Transitions", "Textures", "Cinematic"],
    checklist: [
      { text: "Собрать и почистить звуки", done: false },
      { text: "Разложить по категориям", done: false },
      { text: "Обложка и превью", done: false },
      { text: "Страница продукта", done: false },
      { text: "Тест покупки", done: false },
      { text: "Оффер для waitlist −30%", done: false },
    ],
  },
];

const seedRoadmap = [
  { id: "rm1", column: "now", text: "Bone Sound 01" },
  { id: "rm2", column: "now", text: "Сайт" },
  { id: "rm3", column: "now", text: "Первый запуск" },
  { id: "rm4", column: "next", text: "Bone Motion 01" },
  { id: "rm5", column: "next", text: "Sound + Motion Bundle" },
  { id: "rm6", column: "next", text: "Email-система" },
  { id: "rm7", column: "later", text: "Bone Sound 02" },
  { id: "rm8", column: "later", text: "LUTs" },
  { id: "rm9", column: "later", text: "Textures" },
  { id: "rm10", column: "later", text: "Presets" },
  { id: "rm11", column: "later", text: "Account" },
  { id: "rm12", column: "later", text: "Affiliate Program" },
];

const seedIncomeSources = [
  { id: "src1", name: "Bonepacks", type: "products", status: "active", monthly: 0, total: 0, orders: 0, note: "Цифровые продукты для видеомонтажёров", tab: "" },
  { id: "src2", name: "Editing / Client Work", type: "clients", status: "active", monthly: 0, total: 0, orders: 0, note: "Заказы на видеомонтаж", tab: "projects" },
  { id: "src3", name: "Ethena Visuals", type: "commercial", status: "active", monthly: 0, total: 0, orders: 0, note: "Коммерческие съёмки и проекты", tab: "" },
];

const seedGoals = [
  { id: "goal1", title: "1000 подписчиков в Telegram", metric: "tg", target: 1000, current: 0 },
  { id: "goal2", title: "30 видео за сезон", metric: "videos_published", target: 30, current: 0 },
  { id: "goal3", title: "100 000 просмотров", metric: "total_views", target: 100000, current: 0 },
  { id: "goal4", title: "$10 000 заработать", metric: "earned", target: 10000, current: 0 },
  { id: "goal5", title: "1 длинное видео в месяц", metric: "long_published", target: 1, period: "month", current: 0 },
];

const seedUpgrades = [
  { id: "u1", title: "Автоподтягивание просмотров из TikTok", note: "Чтобы не вбивать вручную", priority: "want", status: "Идея", date: "2026-07-18" },
];

const seedResources = [
  { id: "r1", name: "After Effects", type: "Софт", link: "", note: "" },
  { id: "r2", name: "Oversubscribed", type: "Книга", link: "", note: "Пусть креаторы сами пишут тебе первыми" },
];

const seedIdeas = [
  { id: "i1", title: "Reaction на свои старые работы — что бы исправил", pillarId: "edit", hook: "Я монтировал ЭТО год назад. Стыдно, но покажу" },
  { id: "i2", title: "Сколько реально зарабатывает монтажёр на старте", pillarId: "bip", hook: "Никто не говорит правду про деньги в монтаже" },
  { id: "i3", title: "Учу польский через монтаж видео на польском", pillarId: "self", hook: "2 в 1: язык + контент" },
];

const seedReflections = [
  { id: "r1", date: "2026-06-15", note: "Первая неделя по системе — главное не пропускать TG посты, тянет в последний день." },
];

const seedTrends = [
  { id: "tr1", title: "Видео-серии 'часть 1/5' вместо разовых роликов", platform: "TikTok/YouTube", status: "В работе", note: "Лучше держит зрителя, можно делать про монтаж-советы" },
  { id: "tr2", title: "Длиннее ролики 60-90 сек на Shorts/Reels", platform: "YouTube/Instagram", status: "Замечено", note: "TikTok всё ещё любит короче, 15-30 сек" },
];

const seedInsights = [
  { id: "in1", text: "Постоянно спрашивают, на чём монтирую — может, отдельное видео про сетап", tag: "Частый вопрос", source: "Telegram", date: "2026-06-18" },
];

const seedRetention = [
  { id: "ret1", contentTitle: "3 ошибки в цветокоре новичков", reason: "Слабый хук — начал с теории, а не с примера", date: "2026-06-21" },
];


const seedOutreach = [
  { id: "o1", name: "Sam Ovens", channel: "https://youtube.com/@samovens", niche: "Бизнес", email: "", status: "sent", note: "Похвалил последнее видео, предложил ремонтаж shorts", date: "2026-07-08" },
  { id: "o2", name: "Fitness Blender", channel: "https://youtube.com/@fitnessblender", niche: "Фитнес", email: "hello@fitnessblender.com", status: "new", note: "", date: "" },
];

const StoreContext = createContext(null);

function StoreProvider({ children }) {
  const [content, setContent] = useState([]);
  const [audience, setAudience] = useState([]);
  const [tgPosts, setTgPosts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [trends, setTrends] = useState([]);
  const [insights, setInsights] = useState([]);
  const [retention, setRetention] = useState([]);
  const [outreach, setOutreach] = useState([]);
  const [inspiration, setInspiration] = useState([]);
  const [resources, setResources] = useState([]);
  const [upgrades, setUpgrades] = useState([]);
  const [audienceGoals, setAudienceGoals] = useState({ tg: 1000, ig: 1000, tt: null, yt: null });
  const [contentGoals, setContentGoals] = useState({ videos: 30, views: 100000 });
  // Пользовательские цели — любые, которые заводит сам.
  // metric: откуда берётся факт (auto-источник или "manual")
  const [goals, setGoals] = useState([]);
  // Источники дохода: откуда приходят деньги и сколько каждый приносит
  const [incomeSources, setIncomeSources] = useState([]);
  // Bonepacks: продукты, метрики проекта и roadmap
  const [packs, setPacks] = useState([]);
  const [packsMeta, setPacksMeta] = useState({ waitlist: 0, waitlistGoal: 50, customers: 0, customersGoal: 25, revenueGoal: 300, stage: "Pre-launch", focus: "" });
  const [packsRoadmap, setPacksRoadmap] = useState([]);
  const [packsFeedback, setPacksFeedback] = useState([]);
  // Свои категории, которые пользователь добавляет к базовым.
  // Ключи: resourceTypes, niches, tgTags — по каждому свой список строк.
  const [customCategories, setCustomCategories] = useState({});
  // Переопределения категорий контента: { bip: { name, target, desc } }
  const [pillarOverrides, setPillarOverrides] = useState({});
  // Цели на неделю: { videos: 3, tg_posts: 3, ... } — редактируются
  const [weeklyTargets, setWeeklyTargets] = useState(
    Object.fromEntries(CONFIG.weeklyGoals.map((g) => [g.id, g.target]))
  );
  // Ручные значения по целям без автоподсчёта: { "2026-W30": { custom1: 2 } }
  const [weeklyManual, setWeeklyManual] = useState({});
  // Свои недельные цели: { id, label, target, source }
  const [customWeeklyGoals, setCustomWeeklyGoals] = useState([]);

  const [isLoaded, setIsLoaded] = useState(false);
  const [storageStatus, setStorageStatus] = useState('cloud');
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const saveTimer = useRef(null);
  const applyingRemote = useRef(false);
  const lastLocalEdit = useRef(0);

  // Единый список полей — чтобы не перечислять 18 имён в трёх местах
  const fields = {
    content: [content, setContent],
    audience: [audience, setAudience],
    tgPosts: [tgPosts, setTgPosts],
    projects: [projects, setProjects],
    ideas: [ideas, setIdeas],
    reflections: [reflections, setReflections],
    trends: [trends, setTrends],
    insights: [insights, setInsights],
    retention: [retention, setRetention],
    outreach: [outreach, setOutreach],
    inspiration: [inspiration, setInspiration],
    resources: [resources, setResources],
    upgrades: [upgrades, setUpgrades],
    audienceGoals: [audienceGoals, setAudienceGoals],
    contentGoals: [contentGoals, setContentGoals],
    goals: [goals, setGoals],
    incomeSources: [incomeSources, setIncomeSources],
    packs: [packs, setPacks],
    packsMeta: [packsMeta, setPacksMeta],
    packsRoadmap: [packsRoadmap, setPacksRoadmap],
    packsFeedback: [packsFeedback, setPacksFeedback],
    customCategories: [customCategories, setCustomCategories],
    pillarOverrides: [pillarOverrides, setPillarOverrides],
    weeklyTargets: [weeklyTargets, setWeeklyTargets],
    weeklyManual: [weeklyManual, setWeeklyManual],
    customWeeklyGoals: [customWeeklyGoals, setCustomWeeklyGoals],
  };

  const applySnapshot = (snapshot) => {
    applyingRemote.current = true;
    Object.entries(fields).forEach(([key, [, setter]]) => {
      if (snapshot[key] !== undefined) setter(snapshot[key]);
    });
    // Окно должно перекрывать дебаунс сохранения (700мс) + запас на сеть,
    // иначе применённый снапшот успеет уйти обратно как «наше» изменение.
    setTimeout(() => { applyingRemote.current = false; }, 900);
  };

  // Realtime-снапшот НЕ применяем, если пользователь только что что-то менял:
  // иначе входящее эхо/чужой снапшот затирает свежий ввод (буквы «исчезают»).
  const applyRemoteSafe = (snapshot) => {
    const sinceLocalEdit = Date.now() - lastLocalEdit.current;
    if (sinceLocalEdit < 2000) return; // идёт активный ввод — не трогаем состояние
    applySnapshot(snapshot);
  };

  // Стартовое наполнение — применяется ТОЛЬКО при первом запуске,
  // когда в хранилище ещё ничего нет. Иначе удалённые записи возвращались бы.
  const FIRST_RUN_SEED = {
    content: seedContent,
    audience: seedAudience,
    tgPosts: seedTgPosts,
    projects: seedProjects,
    ideas: seedIdeas,
    reflections: seedReflections,
    trends: seedTrends,
    insights: seedInsights,
    retention: seedRetention,
    outreach: seedOutreach,
    inspiration: seedInspiration,
    resources: seedResources,
    upgrades: seedUpgrades,
    goals: seedGoals,
    incomeSources: seedIncomeSources,
    packs: seedPacks,
    packsRoadmap: seedRoadmap,
    packsFeedback: [],
    packsMeta: { waitlist: 12, waitlistGoal: 50, customers: 0, customersGoal: 25, revenueGoal: 300, stage: "Pre-launch", focus: "Bone Sound 01" },
    customCategories: {},
    pillarOverrides: {},
  };

  // Загрузка при старте
  useEffect(() => {
    let cancelled = false;
    loadState().then((saved) => {
      if (cancelled) return;
      if (saved) {
        // Есть сохранённые данные — применяем ровно их, включая пустые списки
        applySnapshot(saved);
      } else {
        // Хранилище пустое — самый первый запуск, показываем примеры
        applySnapshot(FIRST_RUN_SEED);
      }
      setStorageStatus(getStorageStatus());
      setIsLoaded(true);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Realtime: изменения с другого устройства прилетают сами
  useEffect(() => {
    const unsub = subscribeToState((remote) => applyRemoteSafe(remote));
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Автосохранение с дебаунсом.
  // Флаг applyingRemote проверяем ВНУТРИ таймера, а не на входе:
  // иначе изменение, совпавшее по времени с realtime-снапшотом, терялось бы.
  useEffect(() => {
    if (!isLoaded) return;

    // Это изменение вызвано либо вводом пользователя, либо применением
    // удалённого снапшота. Если НЕ применяем удалённое — значит правил
    // пользователь, запоминаем время (защищает ввод от отката realtime).
    if (!applyingRemote.current) lastLocalEdit.current = Date.now();

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (applyingRemote.current) return; // это эхо чужого изменения — не пишем обратно
      const snapshot = Object.fromEntries(
        Object.entries(fields).map(([k, [v]]) => [k, v])
      );
      saveState(snapshot).then(() => {
        setStorageStatus(getStorageStatus());
        setLastSavedAt(Date.now());
      });
    }, 700);

    return () => clearTimeout(saveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, audience, tgPosts, projects, ideas, reflections, trends,
      insights, retention, outreach, inspiration, resources, upgrades, audienceGoals, contentGoals, goals, incomeSources, packs, packsMeta, packsRoadmap, packsFeedback, customCategories, pillarOverrides, weeklyTargets, weeklyManual, customWeeklyGoals, isLoaded]);

  const reconnectStorage = async () => {
    const ok = await retryCloud();
    setStorageStatus(getStorageStatus());
    return ok;
  };

  // Принудительное сохранение, если пользователь закрывает вкладку или
  // сворачивает приложение (на телефоне) в пределах окна дебаунса —
  // иначе последнее изменение осталось бы только в памяти.
  useEffect(() => {
    const flush = () => {
      if (!isLoaded || applyingRemote.current) return;
      const snapshot = Object.fromEntries(
        Object.entries(fields).map(([k, [v]]) => [k, v])
      );
      saveState(snapshot);
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("beforeunload", flush);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("beforeunload", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  // Экспорт всех данных в файл — ручной бэкап
  const exportData = () => {
    const snapshot = Object.fromEntries(
      Object.entries(fields).map(([k, [v]]) => [k, v])
    );
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bone-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Импорт данных из файла — восстановление из бэкапа
  const importData = (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      applySnapshot(parsed);
      return true;
    } catch (e) {
      console.error("Импорт не удался:", e);
      return false;
    }
  };

  const addContent = (item) =>
    setContent((prev) => [{
      id: `c${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10), // когда записал — для недельных целей
      ...item,
    }, ...prev]);

  const updateContent = (id, patch) =>
    setContent((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  // Мультивыбор площадок: одно видео — одна карточка, галочки где выложено.
  // Старые записи хранили одну площадку в c.platform — учитываем это.
  const toggleContentPlatform = (id, platform) =>
    setContent((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const current = Array.isArray(c.platforms)
          ? c.platforms
          : c.platform ? [c.platform] : [];
        const next = current.includes(platform)
          ? current.filter((p) => p !== platform)
          : [...current, platform];
        return { ...c, platforms: next, platform: next[0] || "" };
      })
    );

  const removeContent = (id) =>
    setContent((prev) => prev.filter((c) => c.id !== id));

  const addAudienceEntry = (entry) =>
    setAudience((prev) => [...prev, { id: `a${Date.now()}`, ...entry }].sort((a, b) => new Date(a.date) - new Date(b.date)));

  const updateAudienceEntry = (id, patch) =>
    setAudience((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));

  const removeAudienceEntry = (id) =>
    setAudience((prev) => prev.filter((a) => a.id !== id));

  const addTgPost = (post) =>
    setTgPosts((prev) => [{ id: `t${Date.now()}`, ...post }, ...prev]);

  const updateTgPost = (id, patch) =>
    setTgPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const removeTgPost = (id) =>
    setTgPosts((prev) => prev.filter((p) => p.id !== id));

  const addProject = (proj) =>
    setProjects((prev) => [{ id: `p${Date.now()}`, ...proj }, ...prev]);

  const updateProject = (id, patch) =>
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const removeProject = (id) =>
    setProjects((prev) => prev.filter((p) => p.id !== id));

  const addIdea = (idea) =>
    setIdeas((prev) => [{ id: `i${Date.now()}`, ...idea }, ...prev]);

  const updateIdea = (id, patch) =>
    setIdeas((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const removeIdea = (id) =>
    setIdeas((prev) => prev.filter((i) => i.id !== id));

  const promoteIdea = (idea) => {
    addContent({
      title: idea.title,
      platform: CONFIG.platforms[0],
      pillarId: idea.pillarId,
      status: CONFIG.statuses[0],
      date: new Date().toISOString().slice(0, 10),
      sourceHook: idea.hook || "",
    });
    removeIdea(idea.id);
  };


  const addReflection = (note) =>
    setReflections((prev) => [{ id: `r${Date.now()}`, date: new Date().toISOString().slice(0, 10), note }, ...prev]);

  const removeReflection = (id) =>
    setReflections((prev) => prev.filter((r) => r.id !== id));

  const addTrend = (trend) =>
    setTrends((prev) => [{ id: `tr${Date.now()}`, status: CONFIG.trendStatuses[0], ...trend }, ...prev]);

  const updateTrend = (id, patch) =>
    setTrends((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const removeTrend = (id) =>
    setTrends((prev) => prev.filter((t) => t.id !== id));

  const addInsight = (item) =>
    setInsights((prev) => [{ id: `in${Date.now()}`, date: new Date().toISOString().slice(0, 10), ...item }, ...prev]);

  const updateInsight = (id, patch) =>
    setInsights((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const removeInsight = (id) =>
    setInsights((prev) => prev.filter((i) => i.id !== id));

  const promoteInsight = (insight) => {
    addIdea({ title: insight.text, hook: "", pillarId: CONFIG.pillars[0].id });
    removeInsight(insight.id);
  };

  const addRetention = (item) =>
    setRetention((prev) => [{ id: `ret${Date.now()}`, date: new Date().toISOString().slice(0, 10), ...item }, ...prev]);

  const removeRetention = (id) =>
    setRetention((prev) => prev.filter((r) => r.id !== id));

  const addOutreach = (item) =>
    setOutreach((prev) => [{ id: `o${Date.now()}`, status: "new", date: "", ...item }, ...prev]);

  const updateOutreach = (id, patch) =>
    setOutreach((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  const removeOutreach = (id) =>
    setOutreach((prev) => prev.filter((o) => o.id !== id));

  // Существующий клиент: одной операцией создаём аутрич-запись (статус
  // «клиент»), проект и связываем их. Для тех, с кем уже работал.
  const addExistingClient = (leadData) => {
    const leadId = `o${Date.now()}`;
    const projectId = `p${Date.now() + 1}`;
    setOutreach((prev) => [{
      id: leadId,
      status: "client",
      date: new Date().toISOString().slice(0, 10),
      projectIds: [projectId],
      ...leadData,
    }, ...prev]);
    addProject({
      id: projectId,
      client: leadData.name,
      videoTitle: "",
      contact: leadData.email || leadData.channel || "",
      region: CONFIG.clientRegions[0],
      status: CONFIG.clientStatuses[0],
      deadline: "",
      payment: "",
      currency: CONFIG.clientCurrencies[0],
      footageLink: "",
    });
  };

  // Лид → создаём проект. Аутрич ОСТАЁТСЯ в списке и помечается «стал
  // клиентом». По одному лиду можно создать несколько проектов —
  // копим их id в массиве projectIds.
  const convertToProject = (lead) => {
    const projectId = `p${Date.now()}`;
    addProject({
      id: projectId,
      client: lead.name,
      videoTitle: "",
      contact: lead.email || lead.channel || "",
      region: CONFIG.clientRegions[0],
      status: CONFIG.clientStatuses[0],
      deadline: "",
      payment: "",
      currency: CONFIG.clientCurrencies[0],
      footageLink: "",
    });
    const prevIds = Array.isArray(lead.projectIds) ? lead.projectIds : (lead.projectId ? [lead.projectId] : []);
    updateOutreach(lead.id, { status: "client", projectIds: [...prevIds, projectId] });
  };


  const addInspiration = (item) =>
    setInspiration((prev) => [{ id: `insp${Date.now()}`, tags: [], ...item }, ...prev]);
  const updateInspiration = (id, patch) =>
    setInspiration((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const removeInspiration = (id) =>
    setInspiration((prev) => prev.filter((i) => i.id !== id));

  const addResource = (item) =>
    setResources((prev) => [{ id: `res${Date.now()}`, ...item }, ...prev]);
  const updateResource = (id, patch) =>
    setResources((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const removeResource = (id) =>
    setResources((prev) => prev.filter((r) => r.id !== id));

  const addWeeklyGoal = (goal) =>
    setCustomWeeklyGoals((prev) => [...prev, { id: `wg${Date.now()}`, source: "manual", ...goal }]);
  const removeWeeklyGoal = (id) =>
    setCustomWeeklyGoals((prev) => prev.filter((g) => g.id !== id));
  const updateWeeklyGoal = (id, patch) =>
    setCustomWeeklyGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));

  const setWeeklyTarget = (goalId, value) =>
    setWeeklyTargets((prev) => ({ ...prev, [goalId]: value === "" ? 0 : Number(value) }));

  const setWeeklyManualValue = (weekKey, goalId, value) =>
    setWeeklyManual((prev) => ({
      ...prev,
      [weekKey]: { ...(prev[weekKey] || {}), [goalId]: value === "" ? 0 : Number(value) },
    }));

  // Добавить свою категорию в список kind (resourceTypes/niches/...)
  const setPillarOverride = (id, patch) =>
    setPillarOverrides((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), ...patch } }));

  const addCategory = (kind, name) => {
    const trimmed = (name || "").trim();
    if (!trimmed) return;
    setCustomCategories((prev) => {
      const list = prev[kind] || [];
      if (list.includes(trimmed)) return prev;
      return { ...prev, [kind]: [...list, trimmed] };
    });
  };
  const removeCategory = (kind, name) =>
    setCustomCategories((prev) => ({ ...prev, [kind]: (prev[kind] || []).filter((c) => c !== name) }));

  /* ---- Bonepacks ---- */
  const addPack = (pack) =>
    setPacks((prev) => [...prev, {
      id: `pk${Date.now()}`,
      status: "In Development",
      price: 0,
      goalSold: 100,
      sold: 0,
      revenue: 0,
      releaseDate: "",
      version: "1.0",
      categories: [],
      checklist: [],
      note: "",
      ...pack,
    }]);
  const updatePack = (id, patch) =>
    setPacks((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const removePack = (id) =>
    setPacks((prev) => prev.filter((p) => p.id !== id));
  const setPacksMetaField = (key, value) =>
    setPacksMeta((prev) => ({ ...prev, [key]: value }));

  const addRoadmapItem = (item) =>
    setPacksRoadmap((prev) => [...prev, { id: `rm${Date.now()}`, column: "now", ...item }]);
  const updateRoadmapItem = (id, patch) =>
    setPacksRoadmap((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const removeRoadmapItem = (id) =>
    setPacksRoadmap((prev) => prev.filter((r) => r.id !== id));

  const addFeedback = (item) =>
    setPacksFeedback((prev) => [{ id: `fb${Date.now()}`, date: new Date().toISOString().slice(0, 10), type: "request", ...item }, ...prev]);
  const updateFeedback = (id, patch) =>
    setPacksFeedback((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const removeFeedback = (id) =>
    setPacksFeedback((prev) => prev.filter((f) => f.id !== id));

  const addIncomeSource = (src) =>
    setIncomeSources((prev) => [...prev, {
      id: `src${Date.now()}`,
      status: "active",
      monthly: 0,
      total: 0,
      orders: 0,
      ...src,
    }]);
  const updateIncomeSource = (id, patch) =>
    setIncomeSources((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const removeIncomeSource = (id) =>
    setIncomeSources((prev) => prev.filter((s) => s.id !== id));

  const addGoal = (goal) =>
    setGoals((prev) => [...prev, { id: `goal${Date.now()}`, current: 0, ...goal }]);
  const updateGoal = (id, patch) =>
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  const removeGoal = (id) =>
    setGoals((prev) => prev.filter((g) => g.id !== id));

  const setContentGoal = (key, value) =>
    setContentGoals((prev) => ({ ...prev, [key]: value === "" || value === null ? null : Number(value) }));

  const setAudienceGoal = (key, value) =>
    setAudienceGoals((prev) => ({ ...prev, [key]: value === "" || value === null ? null : Number(value) }));

  const addUpgrade = (item) =>
    setUpgrades((prev) => [{ id: `u${Date.now()}`, status: "Идея", date: new Date().toISOString().slice(0, 10), ...item }, ...prev]);
  const updateUpgrade = (id, patch) =>
    setUpgrades((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  const removeUpgrade = (id) =>
    setUpgrades((prev) => prev.filter((u) => u.id !== id));

  /* ---- Связи между модулями ---- */

  // Вдохновение → Идея (увидел приём, хочу применить)
  const inspirationToIdea = (insp) => {
    addIdea({
      title: insp.title,
      hook: insp.note || "",
      pillarId: CONFIG.pillars.find((p) => p.id === "editing")?.id || CONFIG.pillars[0].id,
      sourceLink: insp.link || "",
    });
  };

  // Тренд → Идея
  const trendToIdea = (trend) => {
    addIdea({
      title: trend.title,
      hook: trend.note || "",
      pillarId: CONFIG.pillars[0].id,
    });
    updateTrend(trend.id, { status: "В работе" });
  };

  // Контент → Retention-заметка (видео не зашло, разбираем)
  const contentToRetention = (c, reason) => {
    addRetention({ contentTitle: c.title, reason: reason || "" });
  };

  const value = {
    content, addContent, updateContent, removeContent, toggleContentPlatform,
    audience, addAudienceEntry,
    tgPosts, addTgPost, updateTgPost, removeTgPost,
    projects, addProject, updateProject, removeProject,
    ideas, addIdea, updateIdea, removeIdea, promoteIdea,
    reflections, addReflection, removeReflection,
    trends, addTrend, updateTrend, removeTrend,
    insights, addInsight, updateInsight, removeInsight, promoteInsight,
    retention, addRetention, removeRetention,
    outreach, addOutreach, updateOutreach, removeOutreach, convertToProject, addExistingClient,
    inspiration, addInspiration, updateInspiration, removeInspiration,
    resources, addResource, updateResource, removeResource,
    upgrades, addUpgrade, updateUpgrade, removeUpgrade,
    audienceGoals, setAudienceGoal,
    contentGoals, setContentGoal,
    goals, addGoal, updateGoal, removeGoal,
    incomeSources, addIncomeSource, updateIncomeSource, removeIncomeSource,
    packs, addPack, updatePack, removePack,
    packsMeta, setPacksMetaField,
    packsRoadmap, addRoadmapItem, updateRoadmapItem, removeRoadmapItem,
    packsFeedback, addFeedback, updateFeedback, removeFeedback,
    customCategories, addCategory, removeCategory,
    pillarOverrides, setPillarOverride,
    weeklyTargets, setWeeklyTarget,
    weeklyManual, setWeeklyManualValue,
    customWeeklyGoals, addWeeklyGoal, removeWeeklyGoal, updateWeeklyGoal,
    updateAudienceEntry, removeAudienceEntry,
    isLoaded,
    storageStatus, reconnectStorage, lastSavedAt,
    exportData, importData,
    inspirationToIdea, trendToIdea, contentToRetention,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

/* ===== ИНТЕРФЕЙС ===== */
/* ============================================================
   BRAND ASSETS — лого-кость как inline SVG
   ============================================================ */
/* Фирменная кость bone.aep — наклонённая, как в брендбуке */
function BoneIcon({ size = 24, color = "#9146FF" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-18 32 32)">
        <rect x="26" y="14" width="12" height="36" rx="6" fill={color} />
        <circle cx="25" cy="16" r="8.5" fill={color} />
        <circle cx="39" cy="16" r="8.5" fill={color} />
        <circle cx="25" cy="48" r="8.5" fill={color} />
        <circle cx="39" cy="48" r="8.5" fill={color} />
      </g>
    </svg>
  );
}

/* Полный логотип-лого: кость + "bone.aep" + фиолетовая точка */
function BoneLogo({ height = 26, showTagline = false }) {
  return (
    <div className="flex items-center gap-2" style={{ lineHeight: 1 }}>
      <BoneIcon size={height} color="#9146FF" />
      <div className="flex flex-col" style={{ gap: "1px" }}>
        <span style={{ fontSize: height * 0.82, fontWeight: 700, color: "#EDEDEF", letterSpacing: "-0.03em", lineHeight: 1 }}>
          bone<span style={{ color: "#9146FF" }}>.</span>aep
        </span>
        {showTagline && (
          <span style={{ fontSize: height * 0.32, fontWeight: 300, color: "#8A8A8F", letterSpacing: "0.02em", lineHeight: 1 }}>
            makes video better
          </span>
        )}
      </div>
    </div>
  );
}


function daysUntil(dateStr) {
  const diff = new Date(dateStr) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

/* Подсказывает категорию по тексту конспекта.
   Возвращает название категории или null, если ничего не подошло. */
function guessCategory(text) {
  if (!text || text.trim().length < 10) return null;
  const lower = text.toLowerCase();
  for (const hint of CONFIG.categoryHints) {
    if (hint.words.some((w) => lower.includes(w))) return hint.category;
  }
  return null;
}

/* Сколько дней до дедлайна: отрицательное = просрочен */
function dueIn(deadline) {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline) - new Date()) / 86400000);
}

function pillarById(id) {
  return CONFIG.pillars.find((p) => p.id === id);
}

/* ============================================================
   SHARED UI PRIMITIVES
   ============================================================ */
/* ============================================================
   CONFIRM DIALOG — подтверждение удаления
   ============================================================ */
const ConfirmContext = createContext(null);

function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const confirm = (opts) =>
    new Promise((resolve) => {
      setDialog({
        title: opts.title || "Удалить?",
        message: opts.message || "Это действие нельзя отменить.",
        confirmLabel: opts.confirmLabel || "Удалить",
        onResolve: resolve,
      });
    });

  const close = (result) => {
    setDialog((cur) => {
      if (cur && cur.onResolve) cur.onResolve(result);
      return null;
    });
  };

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === "Escape") close(false);
      if (e.key === "Enter") close(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <div
          onClick={() => close(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 3, 20, 0.7)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: "20px",
            animation: "fadeIn 0.15s ease",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl w-full"
            style={{
              maxWidth: "340px",
              background: "#1B0E2E",
              border: "1px solid #3A2459",
              padding: "24px",
              boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
              animation: "scaleIn 0.15s ease",
            }}
          >
            <div className="text-base mb-2" style={{ color: "#EDEDEF", fontWeight: 600 }}>
              {dialog.title}
            </div>
            <p className="text-sm mb-6" style={{ color: "#8A8A8F", lineHeight: 1.5 }}>
              {dialog.message}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); close(false); }}
                className="flex-1 text-sm rounded-xl"
                style={{ background: "#0F0518", color: "#9B93AB", border: "1px solid #2E1B47", fontWeight: 500, minHeight: "46px" }}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); close(true); }}
                className="flex-1 text-sm rounded-xl"
                style={{ background: "#D96E6E", color: "#0F0518", fontWeight: 600, minHeight: "46px" }}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider");
  return ctx;
}

/* Кнопка удаления с подтверждением — единая для всего приложения */
function DeleteButton({ onDelete, itemName = "запись", className = "" }) {
  const confirm = useConfirm();
  // busy держим в ref, а не в state: setState вызывал перерисовку,
  // из-за неё кнопка пересоздавалась и промис подтверждения терялся —
  // отсюда «удаляется не с первого раза».
  const busy = useRef(false);

  const handle = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    try {
      const ok = await confirm({
        title: `Удалить ${itemName}?`,
        message: "Это действие нельзя отменить.",
      });
      if (ok) onDelete();
    } finally {
      busy.current = false;
    }
  };

  return (
    <button
      type="button"
      onClick={handle}
      className={`flex-shrink-0 rounded-lg flex items-center justify-center ${className}`}
      style={{ color: "#8A7BA0", width: "34px", height: "34px", fontSize: "16px", background: "transparent" }}
      title="Удалить"
      aria-label="Удалить"
    >
      ✕
    </button>
  );
}

function EditableTitle({ value, onSave, className = "", style = {}, placeholder = "" }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);

  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      ref.current.select();
    }
  }, [editing]);

  useEffect(() => setDraft(value), [value]);

  const save = () => {
    const trimmed = (draft || "").trim();
    // Разрешаем и очистку (пустую строку), если поле необязательное
    if (trimmed !== value) onSave(trimmed);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={ref}
        value={draft || ""}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
        className={`px-1.5 py-1 rounded-lg w-full ${className}`}
        style={{ background: "#0F0518", border: "1px solid #9146FF", color: "#F5F3F7", ...style }}
      />
    );
  }

  return (
    <span
      onClick={() => setEditing(true)}
      className={`cursor-text rounded-lg px-1.5 py-0.5 -mx-1.5 ${className}`}
      style={{ ...style, color: value ? style.color : "#4A4358" }}
      title="Нажми, чтобы изменить"
    >
      {value || placeholder || "—"}
    </span>
  );
}

function EmptyState({ icon = "◦", title, hint }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="text-3xl mb-3" style={{ opacity: 0.35 }}>{icon}</div>
      <div className="text-sm mb-1" style={{ color: "#8A8A8F", fontWeight: 500 }}>{title}</div>
      {hint && <div className="text-xs" style={{ color: "#5A5A5F", maxWidth: "260px", lineHeight: 1.5 }}>{hint}</div>}
    </div>
  );
}

/* Индикатор синхронизации — видно, пишутся ли данные в облако */
function SyncIndicator() {
  const { storageStatus, reconnectStorage, lastSavedAt } = useStore();
  const [retrying, setRetrying] = useState(false);
  const [, forceTick] = useState(0);

  // Обновляем «сохранено N сек назад» раз в 5 секунд
  useEffect(() => {
    const t = setInterval(() => forceTick((x) => x + 1), 5000);
    return () => clearInterval(t);
  }, []);

  const cfg = {
    cloud: { color: "#5FA86E", label: "Синхронизировано", dot: true },
    offline: { color: "#E06B6B", label: "Нет связи с базой", dot: true },
    local: { color: "#D9A03B", label: "Только этот браузер", dot: true },
  }[storageStatus] || { color: "#635a75", label: "…", dot: false };

  const handleRetry = async () => {
    if (storageStatus === "cloud") return;
    setRetrying(true);
    await reconnectStorage();
    setRetrying(false);
  };

  // Текст: если недавно сохранили и связь есть — показываем «сохранено»
  let text = cfg.label;
  if (retrying) {
    text = "Подключаюсь…";
  } else if (storageStatus === "cloud" && lastSavedAt) {
    const sec = Math.round((Date.now() - lastSavedAt) / 1000);
    text = sec < 3 ? "Сохранено ✓" : sec < 60 ? `Сохранено ${sec} с назад` : "Синхронизировано";
  }

  return (
    <button
      onClick={handleRetry}
      className="flex items-center gap-2 px-3 py-2 rounded-lg w-full"
      style={{ background: "transparent" }}
      title={storageStatus !== "cloud" ? "Нажми, чтобы переподключиться" : "Данные сохраняются в облако"}
    >
      <span
        className="rounded-full flex-shrink-0"
        style={{
          width: "7px", height: "7px", background: cfg.color,
          boxShadow: `0 0 8px ${cfg.color}`,
          animation: retrying ? "pulse 0.8s ease-in-out infinite" : "none",
        }}
      />
      <span className="text-xs" style={{ color: "#635a75" }}>
        {text}
      </span>
    </button>
  );
}

/* Кнопка связи между модулями — единый стиль для всех переходов */
function LinkAction({ onClick, children, color = "#9146FF" }) {
  const [done, setDone] = useState(false);
  const handle = (e) => {
    e.stopPropagation();
    onClick();
    setDone(true);
    setTimeout(() => setDone(false), 1600);
  };
  return (
    <button
      onClick={handle}
      className="text-xs px-2.5 py-1.5 rounded-lg font-medium w-full"
      style={{
        background: done ? "#5FA86E20" : `${color}18`,
        color: done ? "#5FA86E" : color,
        border: `1px solid ${done ? "#5FA86E" : color}55`,
      }}
    >
      {done ? "✓ Готово" : children}
    </button>
  );
}

function Card({ children, className = "", style = {} }) {
  return (
    <div
      className={`border card-hover ${className}`}
      style={{
        background: "#17102A",
        borderColor: "rgba(255,255,255,0.06)",
        borderRadius: "20px",
        boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function ProgressBar({ value, max, color = "#9146FF" }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 100;
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2E1B47" }}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}CC)` }}
      />
    </div>
  );
}

function Badge({ children, color = "#9B93AB", bg = "#2E1B47" }) {
  return (
    <span
      className="text-xs px-2 py-0.5 rounded-md"
      style={{ color, background: bg, fontWeight: 500, letterSpacing: "-0.01em" }}
    >
      {children}
    </span>
  );
}

/* ============================================================
   DASHBOARD
   ============================================================ */
/* Аналитика контента: баланс категорий + что заходит.
   Свёрнута по умолчанию — на главной не должно быть простыни. */
function ContentAnalytics({ pillarCounts, content }) {
  const [open, setOpen] = useState(false);

  const withViews = content.filter((c) => c.views > 0);
  const perfByPillar = pillarCounts
    .map((p) => {
      const items = withViews.filter((c) => c.pillarId === p.id);
      if (items.length === 0) return null;
      return { ...p, avgViews: Math.round(items.reduce((s, c) => s + c.views, 0) / items.length), count: items.length };
    })
    .filter(Boolean)
    .sort((a, b) => b.avgViews - a.avgViews);
  const maxAvg = Math.max(...perfByPillar.map((p) => p.avgViews), 1);
  const best = perfByPillar[0];

  return (
    <Card className="p-4 mx-1">
      <button onClick={() => setOpen((s) => !s)} className="flex items-center justify-between w-full">
        <span className="text-[15px] font-semibold" style={{ color: "#F5F3F7" }}>Аналитика контента</span>
        <span className="text-[11px]" style={{ color: "#635a75", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
      </button>

      {/* Свёрнуто — только полоса баланса и главный вывод */}
      {!open && (
        <>
          <div className="flex w-full rounded-full overflow-hidden mt-3" style={{ height: "8px", background: "rgba(255,255,255,0.06)" }}>
            {pillarCounts.map((p) => (
              <div key={p.id} style={{ width: `${p.actual}%`, background: p.color }} />
            ))}
          </div>
          {best && (
            <p className="text-[12px] mt-2.5" style={{ color: "#8A8296" }}>
              Лучше заходит: <span style={{ color: best.color }}>{best.name}</span> · <span className="num">{best.avgViews.toLocaleString()}</span> в среднем
            </p>
          )}
        </>
      )}

      {open && (
        <div className="flex flex-col gap-5 mt-4" style={{ animation: "slideUp 0.2s ease" }}>
          {/* Баланс */}
          <div>
            <div className="text-[12px] mb-2" style={{ color: "#8A8296" }}>Баланс категорий</div>
            <div className="flex w-full rounded-full overflow-hidden mb-3" style={{ height: "8px", background: "rgba(255,255,255,0.06)" }}>
              {pillarCounts.map((p) => (
                <div key={p.id} style={{ width: `${p.actual}%`, background: p.color }} />
              ))}
            </div>
            <div className="flex flex-col gap-2">
              {pillarCounts.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full" style={{ width: "7px", height: "7px", background: p.color }} />
                    <span style={{ color: "#C9C2D6" }}>{p.name}</span>
                  </div>
                  <span className="num" style={{ color: "#8A8296" }}>
                    {p.actual}% <span style={{ color: "#4A4358" }}>из {p.target}%</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Что заходит */}
          {perfByPillar.length > 0 && (
            <div>
              <div className="text-[12px] mb-2" style={{ color: "#8A8296" }}>Средние просмотры</div>
              <div className="flex flex-col gap-2.5">
                {perfByPillar.map((p) => (
                  <div key={p.id} className="flex flex-col gap-1">
                    <div className="flex justify-between text-[13px]">
                      <span style={{ color: "#C9C2D6" }}>{p.name} <span style={{ color: "#4A4358" }}>({p.count})</span></span>
                      <span className="num" style={{ color: p.color }}>{p.avgViews.toLocaleString()}</span>
                    </div>
                    <div className="w-full rounded-full overflow-hidden" style={{ height: "5px", background: "rgba(255,255,255,0.06)" }}>
                      <div className="h-full rounded-full" style={{ width: `${(p.avgViews / maxAvg) * 100}%`, background: p.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function Dashboard({ onGoTab }) {
  const { content, projects, audience, audienceGoals, goals, outreach, pillarOverrides } = useStore();
  const latestAudience = [...audience].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(-1)[0] || { tt: 0, tg: 0, yt: 0, ig: 0 };
  const published = content.filter((c) => c.status === "Опубликовано").length;
  const daysLeft = daysUntil(CONFIG.brand.deadline);

  const pillarCounts = useMemo(() => {
    const total = content.length || 1;
    return CONFIG.pillars.map((p) => {
      const ov = pillarOverrides[p.id] || {};
      const count = content.filter((c) => c.pillarId === p.id).length;
      return { ...p, ...ov, actual: Math.round((count / total) * 100), count };
    });
  }, [content, pillarOverrides]);

  const todayFocus = content
    .filter((c) => c.status !== "Опубликовано")
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-5 pb-24">
      <div className="px-1 flex items-center gap-3">
        <BoneIcon size={34} color="#9146FF" />
        <div>
          <h1 style={{ color: "#F0EEF5" }}>{CONFIG.brand.name}</h1>
          <p className="text-sm mt-0.5" style={{ color: "#9B93AB" }}>
            {CONFIG.brand.seasonGoal} · <span className="num" style={{ color: "#9146FF" }}>{daysLeft} дней</span> до 31 авг
          </p>
        </div>
      </div>

      {/* Метрики роста — живые данные */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-1">
        {[
          { key: "tg", label: "Telegram", color: "#9146FF" },
          { key: "ig", label: "Instagram", color: "#5FA86E" },
          { key: "tt", label: "TikTok", color: "#6E9CD9" },
          { key: "yt", label: "YouTube", color: "#B07FD9" },
        ].map((p) => {
          const val = Number(latestAudience[p.key]) || 0;
          const goal = audienceGoals[p.key];
          return (
            <Card key={p.key} className="p-3">
              <div className="text-sm mb-2" style={{ color: "#9B93AB" }}>{p.label}</div>
              <div className="num text-base mb-2" style={{ color: "#F0EEF5" }}>
                {val.toLocaleString()}{goal ? <span style={{ color: "#635a75" }}> / {goal.toLocaleString()}</span> : ""}
              </div>
              {goal ? (
                <ProgressBar value={val} max={goal} color={p.color} />
              ) : (
                <div className="text-xs" style={{ color: "#635a75" }}>без цели</div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Доход — краткая сводка */}
      {(() => {
        const earned = projects.filter((p) => p.paid).reduce((s, p) => s + (Number(p.payment) || 0), 0);
        const pending = projects.filter((p) => !p.paid && !p.archived).reduce((s, p) => s + (Number(p.payment) || 0), 0);
        if (earned === 0 && pending === 0) return null;
        return (
          <Card className="p-4 mx-1">
            <div className="flex justify-between items-center">
              <div className="flex flex-col">
                <span className="text-[10px] mb-0.5" style={{ color: "#635a75" }}>ЗАРАБОТАНО</span>
                <span className="num text-xl" style={{ color: "#5FA86E" }}>
                  ${earned.toLocaleString()}
                </span>
              </div>
              {pending > 0 && (
                <div className="flex flex-col items-end gap-0.5">
                  <span className="text-[10px]" style={{ color: "#635a75" }}>ЖДЁТ ОПЛАТЫ</span>
                  <span className="num text-sm" style={{ color: "#D9A03B" }}>${pending.toLocaleString()}</span>
                </div>
              )}
            </div>
          </Card>
        );
      })()}

      {/* Активные цели — из вкладки Цели */}
      {goals.length > 0 && (() => {
        const ctx = { content, audience, projects, outreach };
        const active = goals
          .map((g) => {
            const meta = CONFIG.goalMetrics.find((m) => m.id === g.metric) || {};
            const actual = computeGoalActual(g, ctx);
            const target = Number(g.target) || 0;
            const pct = target ? Math.min(100, Math.round((actual / target) * 100)) : 0;
            return { ...g, meta, actual, target, pct };
          })
          .sort((a, b) => a.pct - b.pct)
          .slice(0, 3);
        return (
          <Card className="p-5 mx-1">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[17px] font-semibold" style={{ color: "#F5F3F7" }}>Цели</span>
              <button onClick={() => onGoTab && onGoTab("goals")} className="text-[13px]" style={{ color: "#9146FF" }}>Все →</button>
            </div>
            <div className="flex flex-col gap-4">
              {active.map((g) => (
                <div key={g.id}>
                  <div className="flex justify-between items-baseline mb-1.5">
                    <span className="text-[14px]" style={{ color: "#C9C2D6" }}>{g.title}</span>
                    <span className="num text-[14px]" style={{ color: "#F5F3F7" }}>
                      {g.meta.unit === "$" ? "$" : ""}{g.actual.toLocaleString()}<span style={{ color: "#6B6478" }}> / {g.target.toLocaleString()}</span>
                    </span>
                  </div>
                  <div className="w-full rounded-full overflow-hidden" style={{ height: "7px", background: "rgba(255,255,255,0.06)" }}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${g.pct}%`, background: g.pct >= 100 ? "#3D9A5C" : "#9146FF" }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );
      })()}

      {/* Воронка аутрича */}
      {outreach.length > 0 && (() => {
        const sent = outreach.filter((o) => o.status !== "new").length;
        const replied = outreach.filter((o) => ["replied", "client"].includes(o.status)).length;
        const clients = outreach.filter((o) => o.status === "client").length;
        const conv = sent ? Math.round((clients / sent) * 100) : 0;
        return (
          <Card className="p-5 mx-1">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[17px] font-semibold" style={{ color: "#F5F3F7" }}>Аутрич</span>
              <button onClick={() => onGoTab && onGoTab("projects")} className="text-[13px]" style={{ color: "#9146FF" }}>Все →</button>
            </div>
            <div className="flex items-end justify-between gap-2">
              {[
                { label: "Написал", value: sent, color: "#6E9CD9" },
                { label: "Ответили", value: replied, color: "#D9A03B" },
                { label: "Клиенты", value: clients, color: "#3D9A5C" },
              ].map((step) => (
                <div key={step.label} className="flex flex-col items-center flex-1">
                  <span className="num text-[28px]" style={{ color: step.color, lineHeight: 1 }}>{step.value}</span>
                  <span className="text-[12px] mt-1" style={{ color: "#8A8296" }}>{step.label}</span>
                </div>
              ))}
              <div className="flex flex-col items-center flex-1">
                <span className="num text-[28px]" style={{ color: "#F5F3F7", lineHeight: 1 }}>{conv}%</span>
                <span className="text-[12px] mt-1" style={{ color: "#8A8296" }}>конверсия</span>
              </div>
            </div>
          </Card>
        );
      })()}

      {/* Аналитика контента — свёрнута, чтобы не шуметь на главной */}
      <ContentAnalytics pillarCounts={pillarCounts} content={content} />


      {/* Что нужно сделать — собирается автоматически по всем модулям */}
      {(() => {
        const tasks = [];
        const todayStr = new Date().toISOString().slice(0, 10);

        // Просроченные и горящие проекты
        projects.filter((p) => !p.paid && !p.archived && p.deadline).forEach((p) => {
          const d = dueIn(p.deadline);
          if (d < 0) tasks.push({ id: `pr${p.id}`, urgency: 0, icon: "🔥", text: `«${p.videoTitle || p.client}» просрочен на ${Math.abs(d)} д`, hint: p.client, tab: "projects" });
          else if (d <= 2) tasks.push({ id: `pr${p.id}`, urgency: 1, icon: "⏰", text: `«${p.videoTitle || p.client}» сдать ${d === 0 ? "сегодня" : `через ${d} д`}`, hint: p.client, tab: "projects" });
        });

        // Сданные, но неоплаченные
        const unpaidDone = projects.filter((p) => !p.paid && !p.archived && p.status === "Сдано");
        if (unpaidDone.length) {
          const sum = unpaidDone.reduce((s, p) => s + (Number(p.payment) || 0), 0);
          tasks.push({ id: "unpaid", urgency: 1, icon: "💰", text: `Забрать оплату: ${unpaidDone.length} проект(а) на $${sum.toLocaleString()}`, hint: "сдано, но не оплачено", tab: "projects" });
        }

        // Контент на сегодня
        content.filter((c) => c.date === todayStr && c.status !== "Опубликовано").forEach((c) => {
          tasks.push({ id: `c${c.id}`, urgency: 1, icon: "▦", text: `Сегодня по плану: ${c.title}`, hint: c.status, tab: "planner" });
        });

        // Лиды, которым не написал
        const notSent = outreach.filter((o) => o.status === "new").length;
        if (notSent) tasks.push({ id: "leads", urgency: 2, icon: "📮", text: `Написать ${notSent} лид(ам)`, hint: "в аутриче ждут", tab: "projects" });

        // Ответили — но не превратил в проект
        const replied = outreach.filter((o) => o.status === "replied").length;
        if (replied) tasks.push({ id: "replied", urgency: 0, icon: "✉️", text: `${replied} лид(ов) ответили — не упусти`, hint: "создай проект", tab: "projects" });

        // Идеи без даты
        const looseIdeas = content.filter((c) => c.status === "Идея" && !c.date).length;
        if (looseIdeas >= 3) tasks.push({ id: "ideas", urgency: 3, icon: "💡", text: `${looseIdeas} идей без даты — поставь в план`, hint: "воронка стоит", tab: "planner" });

        const sortedTasks = tasks.sort((a, b) => a.urgency - b.urgency).slice(0, 6);
        const hot = sortedTasks.filter((t) => t.urgency === 0).length;

        return (
          <Card className="p-5 mx-1" style={hot ? { borderColor: "rgba(217,110,110,0.3)" } : {}}>
            <div className="flex items-center justify-between mb-3.5">
              <span className="text-[17px] font-semibold" style={{ color: "#F5F3F7" }}>Что сделать сейчас</span>
              {hot > 0 && (
                <span className="text-[11px] px-2.5 py-1 rounded-full" style={{ background: "#D96E6E20", color: "#D96E6E", fontWeight: 600 }}>
                  {hot} горит
                </span>
              )}
            </div>
            {sortedTasks.length === 0 ? (
              <div className="text-[14px]" style={{ color: "#8A8296" }}>
                Всё под контролем. Хочешь двигаться — запиши новую идею или напиши лиду.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {sortedTasks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onGoTab && onGoTab(t.tab)}
                    className="flex items-start gap-3 text-left w-full"
                  >
                    <span style={{ fontSize: "15px", lineHeight: 1.3 }}>{t.icon}</span>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-[14px]" style={{ color: t.urgency === 0 ? "#E88B8B" : "#F5F3F7", lineHeight: 1.4 }}>
                        {t.text}
                      </span>
                      {t.hint && <span className="text-[11px] mt-0.5" style={{ color: "#635a75" }}>{t.hint}</span>}
                    </div>
                    <span className="text-[12px] flex-shrink-0 mt-0.5" style={{ color: "#4A4358" }}>›</span>
                  </button>
                ))}
              </div>
            )}
          </Card>
        );
      })()}

      {/* Today / next up */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#EDEDEF" }}>В работе</div>
        <div className="flex flex-col gap-2">
          {todayFocus.length === 0 && (
            <div className="text-xs" style={{ color: "#8A8A8F" }}>Всё опубликовано — добавь новую идею.</div>
          )}
          {todayFocus.map((c) => {
            const p = pillarById(c.pillarId);
            return (
              <div key={c.id} className="flex items-center justify-between py-1.5 border-b last:border-0" style={{ borderColor: "#3A2459" }}>
                <div className="flex flex-col">
                  <span className="text-sm" style={{ color: "#EDEDEF" }}>{c.title}</span>
                  <span className="text-xs" style={{ color: "#9B93AB" }}>{(Array.isArray(c.platforms) ? c.platforms : c.platform ? [c.platform] : []).join(" · ") || "—"} · {p?.name}</span>
                </div>
                <Badge color={p?.color} bg="#3A2459">{c.status}</Badge>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ============================================================
   CONTENT PLANNER
   ============================================================ */
function startOfWeekDate(d = new Date()) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function fmtDate(d) {
  return d.toISOString().slice(0, 10);
}

function PerformanceInput({ item, updateContent }) {
  const [open, setOpen] = useState(false);
  const [views, setViews] = useState(item.views || "");
  const [likes, setLikes] = useState(item.likes || "");

  const save = () => {
    updateContent(item.id, { views: Number(views) || 0, likes: Number(likes) || 0 });
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs px-2 py-1 rounded-md mt-2 num"
        style={{ color: item.views ? "#5FA86E" : "#5A5A5F", border: "1px dashed #3A2459" }}
      >
        {item.views ? `👁 ${item.views} · ❤ ${item.likes || 0}` : "+ добавить просмотры/лайки"}
      </button>
    );
  }

  return (
    <div className="flex gap-2 mt-2 items-center">
      <input
        type="number"
        placeholder="Просмотры"
        value={views}
        onChange={(e) => setViews(e.target.value)}
        className="px-2 py-1 rounded-md text-xs outline-none flex-1"
        style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
      />
      <input
        type="number"
        placeholder="Лайки"
        value={likes}
        onChange={(e) => setLikes(e.target.value)}
        className="px-2 py-1 rounded-md text-xs outline-none flex-1"
        style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
      />
      <button onClick={save} className="text-xs px-2 py-1 rounded-md" style={{ background: "#5FA86E", color: "#0F0518" }}>✓</button>
    </div>
  );
}

/* Числовое поле с локальным состоянием.
   Пишем в хранилище с задержкой, иначе перерисовка съедает нажатия
   и цифры «удаляются с пятого раза». */
function NumInput({ value, onCommit, placeholder = "", style = {}, className = "" }) {
  const [local, setLocal] = useState(value ?? "");
  const timer = useRef(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (!dirty.current) setLocal(value ?? "");
  }, [value]);

  const handle = (raw) => {
    setLocal(raw);
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      onCommit(raw);
      dirty.current = false;
    }, 400);
  };

  const commitNow = () => {
    if (timer.current) clearTimeout(timer.current);
    if (dirty.current) {
      onCommit(local);
      dirty.current = false;
    }
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <input
      type="number"
      inputMode="numeric"
      value={local}
      placeholder={placeholder}
      onChange={(e) => handle(e.target.value)}
      onBlur={commitNow}
      className={className}
      style={style}
    />
  );
}

/* Сценарий ролика.
   Текст живёт в локальном состоянии, в общее хранилище пишется
   с задержкой — иначе перерисовка карточки на каждой букве
   съедала бы нажатия и сбивала курсор. */
/* Сценарий: настраиваемые блоки + раскадровка.
   Всё живёт в item.script = { blocks: [{id,label,text}], shots: [...] } */
function ScriptEditor({ item, updateContent }) {
  const [open, setOpen] = useState(false);
  const script = normalizeScript(item.script);

  const words = script.blocks.reduce((sum, b) => {
    const t = (b.text || "").trim();
    return sum + (t ? t.split(/\s+/).length : 0);
  }, 0);
  const seconds = Math.round((words / 150) * 60);
  const timeLabel = seconds >= 60
    ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
    : `${seconds}с`;
  const shotsCount = script.shots.length;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-xs px-2.5 py-1.5 rounded-lg self-start"
        style={{
          color: words || shotsCount ? "#9146FF" : "#635a75",
          border: `1px dashed ${words || shotsCount ? "#9146FF55" : "#2E1B47"}`,
          background: words || shotsCount ? "#9146FF10" : "transparent",
        }}
      >
        {words || shotsCount
          ? <>✍ <span className="num">{words}</span> слов · <span className="num">{timeLabel}</span>{shotsCount ? <> · <span className="num">{shotsCount}</span> кадр.</> : null}</>
          : "✍ сценарий и раскадровка"}
      </button>

      {open && (
        <ScriptModal
          title={item.title}
          initial={script}
          onClose={(finalScript) => {
            updateContent(item.id, { script: finalScript });
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

/* Приводим сценарий к единому виду. Поддерживаем старый формат
   { hook, body, cta }, чтобы уже написанное не потерялось. */
function normalizeScript(raw) {
  if (!raw) {
    return {
      blocks: CONFIG.defaultScriptBlocks.map((b) => ({ id: b.id, label: b.label, hint: b.hint, text: "" })),
      shots: [],
    };
  }
  if (Array.isArray(raw.blocks)) {
    return { blocks: raw.blocks, shots: Array.isArray(raw.shots) ? raw.shots : [] };
  }
  // Старый формат — переносим в блоки
  return {
    blocks: [
      { id: "hook", label: "Хук", hint: "Первые 3 секунды", text: raw.hook || "" },
      { id: "body", label: "Основное", hint: "Суть, по шагам", text: raw.body || "" },
      { id: "cta", label: "Финал / CTA", hint: "Вывод или призыв", text: raw.cta || "" },
    ],
    shots: Array.isArray(raw.shots) ? raw.shots : [],
  };
}

/* Картинка кадра или целой раскадровки.
   Сжимаем аккуратно: длинная сторона до 1600px, качество 0.85 —
   сетка кадров с подписями остаётся читаемой, но JSON в базе не раздувается. */
function ShotImage({ image, onChange }) {
  const [busy, setBusy] = useState(false);
  const [full, setFull] = useState(false);
  const inputRef = useRef(null);

  const compress = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 1600;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          // Плавное масштабирование — иначе мелкий текст на раскадровке рассыпается
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setBusy(true);
    try {
      onChange(await compress(file));
    } catch {
      // битый файл — просто ничего не делаем
    }
    setBusy(false);
  };

  const handlePaste = (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
    if (item) {
      e.preventDefault();
      handleFile(item.getAsFile());
    }
  };

  // Примерный вес — чтобы видеть, когда картинок становится многовато
  const sizeKb = image ? Math.round((image.length * 0.75) / 1024) : 0;

  if (image) {
    return (
      <>
        <div className="relative rounded-xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)", background: "#0B0413" }}>
          <img
            src={image}
            alt=""
            onClick={() => setFull(true)}
            style={{ width: "100%", display: "block", objectFit: "contain", cursor: "zoom-in" }}
          />
          <button
            onClick={(e) => { e.stopPropagation(); onChange(null); }}
            className="absolute text-[13px] rounded-full flex items-center justify-center"
            style={{ top: "8px", right: "8px", width: "28px", height: "28px", background: "rgba(15,5,24,0.75)", color: "#fff", backdropFilter: "blur(6px)" }}
          >✕</button>
          <span
            className="absolute num text-[10px] px-2 py-0.5 rounded-full"
            style={{ bottom: "8px", left: "8px", background: "rgba(15,5,24,0.7)", color: "#8A8296", backdropFilter: "blur(6px)" }}
          >
            {sizeKb} КБ · нажми, чтобы увеличить
          </span>
        </div>

        {/* Просмотр на весь экран */}
        {full && createPortal(
          <div
            onClick={() => setFull(false)}
            className="fixed inset-0 flex items-center justify-center"
            style={{ background: "rgba(8,3,14,0.96)", zIndex: 90, animation: "fadeIn 0.15s ease" }}
          >
            <img
              src={image}
              alt=""
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
            />
            <button
              onClick={() => setFull(false)}
              className="absolute text-[15px] rounded-full flex items-center justify-center"
              style={{
                top: "max(16px, env(safe-area-inset-top))", right: "16px",
                width: "36px", height: "36px", background: "rgba(255,255,255,0.1)", color: "#fff",
              }}
            >✕</button>
          </div>,
          document.body
        )}
      </>
    );
  }

  return (
    <div onPaste={handlePaste}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        className="w-full rounded-xl flex flex-col items-center justify-center gap-1"
        style={{
          height: "84px",
          border: "1px dashed rgba(145,70,255,0.35)",
          background: "rgba(145,70,255,0.05)",
          color: "#9146FF",
        }}
      >
        <span style={{ fontSize: "18px" }}>{busy ? "…" : "＋"}</span>
        <span className="text-[12px]">{busy ? "обрабатываю" : "кадр или раскадровка"}</span>
      </button>
    </div>
  );
}

function ScriptModal({ title, initial, onClose }) {
  const [blocks, setBlocks] = useState(initial.blocks);
  const [shots, setShots] = useState(initial.shots);
  const [tab, setTab] = useState("script");
  const [showPresets, setShowPresets] = useState(false);

  const words = blocks.reduce((sum, b) => {
    const t = (b.text || "").trim();
    return sum + (t ? t.split(/\s+/).length : 0);
  }, 0);
  const seconds = Math.round((words / 150) * 60);
  const timeLabel = seconds >= 60
    ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
    : `${seconds}с`;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const finish = () => onClose({ blocks, shots });

  /* --- Блоки сценария --- */
  const setBlockText = (id, text) =>
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, text } : b)));
  const setBlockLabel = (id, label) =>
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, label } : b)));
  const addBlock = () =>
    setBlocks((prev) => [...prev, { id: `b${Date.now()}`, label: "Новый блок", hint: "", text: "" }]);
  const removeBlock = (id) =>
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  const moveBlock = (id, dir) =>
    setBlocks((prev) => {
      const i = prev.findIndex((b) => b.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const applyPreset = (preset) => {
    setBlocks(preset.blocks.map((label, i) => {
      const existing = blocks[i];
      return { id: `b${Date.now()}_${i}`, label, hint: "", text: existing ? existing.text : "" };
    }));
    setShowPresets(false);
  };

  /* --- Раскадровка --- */
  const addShot = () =>
    setShots((prev) => [...prev, { id: `s${Date.now()}`, type: CONFIG.shotTypes[0], visual: "", line: "" }]);
  const updateShot = (id, patch) =>
    setShots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const removeShot = (id) =>
    setShots((prev) => prev.filter((s) => s.id !== id));
  const moveShot = (id, dir) =>
    setShots((prev) => {
      const i = prev.findIndex((s) => s.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const copyAll = () => {
    const scriptText = blocks
      .filter((b) => (b.text || "").trim())
      .map((b) => `${b.label.toUpperCase()}\n${b.text}`)
      .join("\n\n");
    const shotsText = shots.length
      ? "\n\n— РАСКАДРОВКА —\n" + shots.map((s, i) => {
          const parts = [`${i + 1}. [${s.type}]`];
          if (s.image) parts.push("🖼");
          if (s.visual) parts.push(s.visual);
          return parts.join(" ") + (s.line ? `\n   «${s.line}»` : "");
        }).join("\n")
      : "";
    navigator.clipboard?.writeText(scriptText + shotsText);
  };

  return createPortal(
    <div className="fixed inset-0 flex flex-col" style={{ background: "#0F0518", zIndex: 60, animation: "fadeIn 0.15s ease" }}>
      {/* Шапка */}
      <div
        className="flex items-center justify-between px-4 flex-shrink-0"
        style={{
          borderBottom: "1px solid #2E1B47",
          paddingTop: "max(14px, env(safe-area-inset-top))",
          paddingBottom: "12px",
          background: "#150A24",
        }}
      >
        <button onClick={finish} className="text-[15px] px-2 py-1 -ml-2" style={{ color: "#9146FF" }}>‹ Готово</button>
        <span className="text-[15px] font-medium truncate px-3" style={{ color: "#F5F3F7", maxWidth: "50%" }}>{title}</span>
        <span className="num text-[11px] flex-shrink-0" style={{ color: "#635a75" }}>{words} · {timeLabel}</span>
      </div>

      {/* Переключатель Сценарий / Раскадровка */}
      <div className="flex gap-1 p-1 mx-4 mt-3 rounded-2xl flex-shrink-0" style={{ background: "#17102A", border: "1px solid rgba(255,255,255,0.06)" }}>
        {[
          { id: "script", label: "Сценарий" },
          { id: "shots", label: `Раскадровка${shots.length ? ` (${shots.length})` : ""}` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="flex-1 text-[14px] py-2 rounded-xl"
            style={{
              background: tab === t.id ? "#9146FF" : "transparent",
              color: tab === t.id ? "#fff" : "#8A8296",
              fontWeight: tab === t.id ? 600 : 500,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4" style={{ WebkitOverflowScrolling: "touch" }}>
        {tab === "script" && (
          <>
            {/* Пресеты структуры */}
            <div>
              <button
                onClick={() => setShowPresets((s) => !s)}
                className="text-[12px] px-3 py-1.5 rounded-full"
                style={{ background: "rgba(255,255,255,0.06)", color: "#9146FF" }}
              >
                {showPresets ? "Скрыть шаблоны" : "⚡ Шаблон структуры"}
              </button>
              {showPresets && (
                <div className="flex gap-1.5 flex-wrap mt-2">
                  {CONFIG.scriptPresets.map((p) => (
                    <button
                      key={p.name}
                      onClick={() => applyPreset(p)}
                      className="text-[12px] px-3 py-2 rounded-xl text-left"
                      style={{ background: "#17102A", border: "1px solid rgba(255,255,255,0.08)", color: "#C9C2D6" }}
                    >
                      <span style={{ fontWeight: 600 }}>{p.name}</span>
                      <span className="block text-[10px] mt-0.5" style={{ color: "#635a75" }}>{p.blocks.join(" → ")}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {blocks.map((b, i) => (
              <div key={b.id} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <EditableTitle
                    value={b.label}
                    onSave={(v) => setBlockLabel(b.id, v)}
                    className="text-[11px] uppercase flex-1"
                    style={{ color: "#8A7BA0", letterSpacing: "0.1em", fontWeight: 600 }}
                  />
                  <button onClick={() => moveBlock(b.id, -1)} disabled={i === 0}
                    className="text-[12px] px-1.5" style={{ color: i === 0 ? "#3A3145" : "#635a75" }}>↑</button>
                  <button onClick={() => moveBlock(b.id, 1)} disabled={i === blocks.length - 1}
                    className="text-[12px] px-1.5" style={{ color: i === blocks.length - 1 ? "#3A3145" : "#635a75" }}>↓</button>
                  <button onClick={() => removeBlock(b.id)} className="text-[12px] px-1.5" style={{ color: "#8A7BA0" }}>✕</button>
                </div>
                <textarea
                  value={b.text || ""}
                  onChange={(e) => setBlockText(b.id, e.target.value)}
                  placeholder={b.hint || "Текст блока"}
                  rows={b.label.toLowerCase().includes("хук") || b.label.toLowerCase().includes("cta") || b.label.toLowerCase().includes("финал") ? 3 : 6}
                  className="px-3.5 py-3 rounded-xl text-[15px] outline-none w-full"
                  style={{ background: "#17102A", border: "1px solid #2E1B47", color: "#F5F3F7", lineHeight: 1.65, resize: "vertical" }}
                />
              </div>
            ))}

            <button
              onClick={addBlock}
              className="text-[13px] px-3 py-2.5 rounded-xl self-start"
              style={{ background: "transparent", color: "#9146FF", border: "1px dashed #9146FF55" }}
            >
              + Блок
            </button>
          </>
        )}

        {tab === "shots" && (
          <>
            <p className="text-[12px]" style={{ color: "#635a75", lineHeight: 1.5 }}>
              Что в кадре: картинка-референс, описание и реплика. Порядок = порядок монтажа.
            </p>

            {shots.map((s, i) => (
              <Card key={s.id} className="p-3.5">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="num text-[13px] rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ width: "24px", height: "24px", background: "#9146FF20", color: "#B07FE8" }}>
                    {i + 1}
                  </span>
                  <select
                    value={s.type}
                    onChange={(e) => updateShot(s.id, { type: e.target.value })}
                    className="text-[12px] rounded-lg px-2 py-1.5 outline-none"
                    style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#8A8296" }}
                  >
                    {CONFIG.shotTypes.map((t) => <option key={t}>{t}</option>)}
                  </select>
                  <div className="flex-1" />
                  <button onClick={() => moveShot(s.id, -1)} disabled={i === 0}
                    className="text-[12px] px-1" style={{ color: i === 0 ? "#3A3145" : "#635a75" }}>↑</button>
                  <button onClick={() => moveShot(s.id, 1)} disabled={i === shots.length - 1}
                    className="text-[12px] px-1" style={{ color: i === shots.length - 1 ? "#3A3145" : "#635a75" }}>↓</button>
                  <button onClick={() => removeShot(s.id)} className="text-[12px] px-1" style={{ color: "#8A7BA0" }}>✕</button>
                </div>

                {/* Картинка кадра */}
                <ShotImage
                  image={s.image}
                  onChange={(img) => updateShot(s.id, { image: img })}
                />

                <input
                  value={s.visual}
                  onChange={(e) => updateShot(s.id, { visual: e.target.value })}
                  placeholder="Что в кадре (необязательно)"
                  className="w-full px-3 py-2.5 rounded-xl text-[14px] outline-none mb-2 mt-2"
                  style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
                />
                <input
                  value={s.line}
                  onChange={(e) => updateShot(s.id, { line: e.target.value })}
                  placeholder="Реплика в этот момент (необязательно)"
                  className="w-full px-3 py-2.5 rounded-xl text-[13px] outline-none"
                  style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#C9C2D6", fontStyle: "italic" }}
                />
              </Card>
            ))}

            <button
              onClick={addShot}
              className="text-[13px] px-3 py-2.5 rounded-xl self-start"
              style={{ background: "transparent", color: "#9146FF", border: "1px dashed #9146FF55" }}
            >
              + Кадр
            </button>

            {shots.length === 0 && (
              <p className="text-[13px] text-center py-4" style={{ color: "#4A4358" }}>
                Кадров пока нет. Добавь первый — распишешь ролик по картинке.
              </p>
            )}
          </>
        )}

        {(words > 0 || shots.length > 0) && (
          <button
            onClick={copyAll}
            className="text-[13px] px-3 py-2.5 rounded-xl self-start"
            style={{ background: "#17102A", color: "#9146FF", border: "1px solid #2E1B47" }}
          >
            Скопировать всё
          </button>
        )}
        <div style={{ height: "60px" }} />
      </div>
    </div>,
    document.body
  );
}

function ContentCard({ c, updateContent, removeContent, toggleContentPlatform }) {
  const { pillarOverrides } = useStore();
  const base = pillarById(c.pillarId);
  const p = base ? { ...base, ...(pillarOverrides[base.id] || {}) } : null;
  const isIdea = c.status === "Идея";
  // Совместимость: старые записи хранили одну площадку в c.platform
  const platforms = Array.isArray(c.platforms) ? c.platforms : c.platform ? [c.platform] : [];

  return (
    <Card className="p-3">
      <div className="flex justify-between items-start gap-2">
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            {isIdea && <span className="text-xs">💡</span>}
            <EditableTitle
              value={c.title}
              onSave={(v) => updateContent(c.id, { title: v })}
              className="text-sm font-medium flex-1"
              style={{ color: "#F0EEF5" }}
            />
          </div>
          {c.hook && (
            <EditableTitle
              value={c.hook}
              onSave={(v) => updateContent(c.id, { hook: v })}
              className="text-xs italic"
              style={{ color: "#9B93AB" }}
            />
          )}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge color={p?.color}>{p?.name}</Badge>
            {(() => {
              const fmt = CONFIG.contentFormats.find((f) => f.id === (c.format || "short"));
              return (
                <button
                  onClick={() => updateContent(c.id, { format: c.format === "long" ? "short" : "long" })}
                  className="text-[11px] px-2 py-0.5 rounded-full"
                  style={{ background: `${fmt.color}22`, color: fmt.color, fontWeight: 600 }}
                  title="Переключить формат"
                >
                  {fmt.label}
                </button>
              );
            })()}
            {c.date && <span className="text-xs num" style={{ color: "#635a75" }}>{c.date}</span>}
          </div>
        </div>
        <DeleteButton onDelete={() => removeContent(c.id)} itemName="этот контент" />
      </div>

      {/* Площадки — тапаешь, отмечаешь где выложено */}
      <div className="flex gap-1.5 flex-wrap mt-2">
        {CONFIG.platforms.map((pl) => {
          const on = platforms.includes(pl);
          return (
            <button
              key={pl}
              onClick={() => toggleContentPlatform(c.id, pl)}
              className="text-[11px] px-2.5 py-1 rounded-lg"
              style={{
                background: on ? "#9146FF25" : "transparent",
                color: on ? "#B07FE8" : "#4A4358",
                border: `1px solid ${on ? "#9146FF55" : "#2E1B47"}`,
                fontWeight: on ? 600 : 500,
              }}
            >
              {pl}
            </button>
          );
        })}
      </div>

      {/* Идея без даты — быстро запланировать */}
      {isIdea && !c.date && (
        <div className="flex items-center gap-2 mt-2">
          <input
            type="date"
            onChange={(e) => e.target.value && updateContent(c.id, { date: e.target.value, status: "Сценарий" })}
            className="text-xs px-2 py-2 rounded-lg outline-none flex-1 num"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#9B93AB" }}
          />
          <span className="text-[10px] flex-shrink-0" style={{ color: "#635a75" }}>→ в план</span>
        </div>
      )}

      <div className="flex gap-1.5 mt-2 overflow-x-auto">
        {CONFIG.statuses.map((s) => (
          <button
            key={s}
            onClick={() => {
              const patch = { status: s };
              // Публикуем — фиксируем дату, по ней считаются недельные цели.
              // Если даты плана не было, ставим её тоже, чтобы видео не «висело» без даты.
              if (s === "Опубликовано") {
                const today = new Date().toISOString().slice(0, 10);
                if (!c.publishedDate) patch.publishedDate = today;
                if (!c.date) patch.date = today;
              }
              updateContent(c.id, patch);
            }}
            className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
            style={{
              background: c.status === s ? "#9146FF" : "#0F0518",
              color: c.status === s ? "#0F0518" : "#9B93AB",
              border: "1px solid #2E1B47",
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <ScriptEditor item={c} updateContent={updateContent} />
        {c.status === "Опубликовано" && (
          <>
            <div className="flex items-center gap-2">
              <span className="text-[11px] flex-shrink-0" style={{ color: "#635a75" }}>вышло</span>
              <input
                type="date"
                value={c.publishedDate || c.date || ""}
                onChange={(e) => updateContent(c.id, { publishedDate: e.target.value })}
                className="text-[12px] rounded-lg px-2 py-1.5 outline-none num"
                style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#9B93AB" }}
              />
              {!c.publishedDate && !c.date && (
                <span className="text-[10px]" style={{ color: "#D9A03B" }}>укажи дату — иначе не засчитается</span>
              )}
            </div>
            <div className="flex gap-1.5 flex-wrap">
              <PerformanceInput item={c} updateContent={updateContent} />
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

function MonthCalendarView({ content, updateContent, removeContent, addContent }) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(null);
  const base = new Date();
  const viewDate = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  const dayLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const byDay = (date) => content.filter((c) => c.date === fmtDate(date));
  const todayStr = fmtDate(new Date());

  const selectedItems = selectedDay ? byDay(new Date(selectedDay)) : [];

  const monthTotal = content.filter((c) => {
    const d = new Date(c.date);
    return d.getFullYear() === year && d.getMonth() === month;
  }).length;

  const addToDay = () => {
    if (!selectedDay) return;
    addContent({
      title: "Новое видео",
      platform: CONFIG.platforms[0],
      pillarId: CONFIG.pillars[0].id,
      status: CONFIG.statuses[0],
      date: selectedDay,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <button onClick={() => setMonthOffset((m) => m - 1)} className="text-base px-3 py-1.5 rounded-lg" style={{ color: "#9B93AB", background: "#17092A", border: "1px solid #2E1B47" }}>‹</button>
        <div className="flex flex-col items-center">
          <span className="text-sm" style={{ color: "#F0EEF5", fontWeight: 600 }}>{monthNames[month]} {year}</span>
          <span className="num text-[10px]" style={{ color: "#635a75" }}>{monthTotal} видео</span>
        </div>
        <button onClick={() => setMonthOffset((m) => m + 1)} className="text-base px-3 py-1.5 rounded-lg" style={{ color: "#9B93AB", background: "#17092A", border: "1px solid #2E1B47" }}>›</button>
      </div>

      <div className="grid grid-cols-7 gap-1 px-1">
        {dayLabels.map((l) => (
          <div key={l} className="text-center text-[10px] py-1" style={{ color: "#635a75" }}>{l}</div>
        ))}
        {cells.map((d, idx) => {
          if (!d) return <div key={`e${idx}`} />;
          const items = byDay(d);
          const dstr = fmtDate(d);
          const isToday = dstr === todayStr;
          const isSelected = dstr === selectedDay;
          return (
            <button
              key={idx}
              onClick={() => setSelectedDay(isSelected ? null : dstr)}
              className="rounded-lg p-1 flex flex-col gap-0.5 items-stretch"
              style={{
                minHeight: "52px",
                background: isSelected ? "#9146FF" : isToday ? "#9146FF20" : "#17092A",
                border: `1px solid ${isSelected ? "#9146FF" : isToday ? "#9146FF" : "#2E1B47"}`,
              }}
            >
              <span className="num text-[11px] text-left" style={{ color: isSelected ? "#0F0518" : isToday ? "#9146FF" : "#9B93AB", fontWeight: isToday || isSelected ? 600 : 400 }}>
                {d.getDate()}
              </span>
              <div className="flex flex-col gap-0.5">
                {items.slice(0, 2).map((c) => {
                  const p = pillarById(c.pillarId);
                  return (
                    <div key={c.id} className="rounded-sm px-1 truncate" style={{ background: isSelected ? "#0F051840" : `${p?.color || "#635a75"}30`, fontSize: "7px", color: isSelected ? "#0F0518" : "#C9C2D6", lineHeight: 1.4 }}>
                      {c.title}
                    </div>
                  );
                })}
                {items.length > 2 && (
                  <span className="text-[7px] px-1" style={{ color: isSelected ? "#0F0518" : "#635a75" }}>+{items.length - 2}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Легенда категорий */}
      <div className="flex gap-3 flex-wrap px-1 pt-1">
        {CONFIG.pillars.map((p) => (
          <div key={p.id} className="flex items-center gap-1.5">
            <span className="rounded-full" style={{ width: "6px", height: "6px", background: p.color }} />
            <span className="text-[10px]" style={{ color: "#635a75" }}>{p.name}</span>
          </div>
        ))}
      </div>

      {/* Детали выбранного дня */}
      {selectedDay && (
        <Card className="p-4 mx-1 mt-1" style={{ animation: "slideUp 0.2s ease" }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium" style={{ color: "#F0EEF5" }}>
              {new Date(selectedDay).getDate()} {monthNames[new Date(selectedDay).getMonth()].toLowerCase()}
            </span>
            <button onClick={addToDay} className="text-xs px-2.5 py-1.5 rounded-lg font-medium" style={{ background: "#9146FF", color: "#0F0518" }}>
              + Видео
            </button>
          </div>
          {selectedItems.length === 0 ? (
            <p className="text-xs" style={{ color: "#635a75" }}>Ничего не запланировано. Нажми «+ Видео».</p>
          ) : (
            <div className="flex flex-col gap-2">
              {selectedItems.map((c) => {
                const p = pillarById(c.pillarId);
                return (
                  <div key={c.id} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: "#0F0518" }}>
                    <span className="rounded-full flex-shrink-0" style={{ width: "8px", height: "8px", background: p?.color || "#635a75" }} />
                    <EditableTitle value={c.title} onSave={(v) => updateContent(c.id, { title: v })} className="text-xs flex-1" style={{ color: "#F0EEF5" }} />
                    <Badge>{(Array.isArray(c.platforms) ? c.platforms : c.platform ? [c.platform] : []).join(", ") || "—"}</Badge>
                    <DeleteButton onDelete={() => removeContent(c.id)} itemName="это видео" />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function CalendarView({ content, updateContent, removeContent }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const weekStart = addDays(startOfWeekDate(), weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

  const byDay = (date) => content.filter((c) => c.date === fmtDate(date));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <button onClick={() => setWeekOffset((w) => w - 1)} className="text-sm px-2" style={{ color: "#8A8A8F" }}>‹</button>
        <span className="text-xs num" style={{ color: "#8A8A8F" }}>
          {fmtDate(weekStart).slice(5)} – {fmtDate(addDays(weekStart, 6)).slice(5)}
        </span>
        <button onClick={() => setWeekOffset((w) => w + 1)} className="text-sm px-2" style={{ color: "#8A8A8F" }}>›</button>
      </div>
      <div className="flex flex-col md:grid md:grid-cols-7 gap-2 px-1 items-start">
        {days.map((d, idx) => {
          const items = byDay(d);
          const isToday = fmtDate(d) === fmtDate(new Date());
          return (
            <Card key={idx} className="p-3 w-full" style={isToday ? { borderColor: "#9146FF" } : {}}>
              <div className="flex items-center justify-between mb-2 md:flex-col md:items-start md:gap-0.5">
                <span className="text-xs font-medium" style={{ color: isToday ? "#9146FF" : "#8A8A8F" }}>
                  {dayLabels[idx]} · {d.getDate()}.{d.getMonth() + 1}
                </span>
                <span className="text-xs num" style={{ color: "#5A5A5F" }}>{items.length} шт</span>
              </div>
              {items.length === 0 ? (
                <div className="text-xs" style={{ color: "#3A2459" }}>—</div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {items.map((c) => {
                    const p = pillarById(c.pillarId);
                    return (
                      <div key={c.id} className="flex items-center gap-2 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: p?.color }} />
                        <span style={{ color: "#EDEDEF" }} className="flex-1 truncate">{c.title}</span>
                        <span style={{ color: "#635a75" }}>{(Array.isArray(c.platforms) ? c.platforms : c.platform ? [c.platform] : []).join(", ")}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function ContentPlanner() {
  const { content, addContent, updateContent, removeContent, toggleContentPlatform, pillarOverrides } = useStore();
  const pillars = CONFIG.pillars.map((p) => ({ ...p, ...(pillarOverrides[p.id] || {}) }));
  const [showForm, setShowForm] = useState(false);
  const [showIdea, setShowIdea] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterFormat, setFilterFormat] = useState("all");
  const [view, setView] = useState("list");
  const [form, setForm] = useState({
    title: "", format: "short", platforms: [...CONFIG.shortPlatforms], pillarId: CONFIG.pillars[0].id, status: CONFIG.statuses[0], date: "", hook: "",
  });
  const [ideaForm, setIdeaForm] = useState({ title: "", hook: "", pillarId: CONFIG.pillars[0].id });

  const filtered = content.filter((c) => {
    const okStatus = filterStatus === "all" || c.status === filterStatus;
    const okFormat = filterFormat === "all" || (c.format || "short") === filterFormat;
    return okStatus && okFormat;
  });
  const sorted = [...filtered].sort((a, b) => {
    // Идеи (без даты) — вниз, остальное по дате
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return new Date(a.date) - new Date(b.date);
  });

  const ideaCount = content.filter((c) => c.status === "Идея").length;

  const submit = () => {
    if (!form.title.trim() || !form.date) return;
    addContent({ ...form, platform: form.platforms[0] || "" });
    setForm({ title: "", format: "short", platforms: [...CONFIG.shortPlatforms], pillarId: CONFIG.pillars[0].id, status: CONFIG.statuses[0], date: "", hook: "" });
    setShowForm(false);
  };

  const submitIdea = () => {
    if (!ideaForm.title.trim()) return;
    addContent({
      title: ideaForm.title,
      hook: ideaForm.hook,
      platforms: [...CONFIG.shortPlatforms],
      platform: CONFIG.shortPlatforms[0],
      pillarId: ideaForm.pillarId,
      status: "Идея",
      date: "",
    });
    setIdeaForm({ title: "", hook: "", pillarId: CONFIG.pillars[0].id });
    setShowIdea(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 style={{ color: "#F0EEF5" }}>Контент</h1>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowIdea((s) => !s); setShowForm(false); }}
            className="text-sm px-3 py-1.5 rounded-lg font-medium"
            style={{ background: "#17092A", color: "#9146FF", border: "1px solid #9146FF" }}
          >
            💡 Идея
          </button>
          <button
            onClick={() => { setShowForm((s) => !s); setShowIdea(false); }}
            className="text-sm px-3 py-1.5 rounded-lg font-medium"
            style={{ background: "#9146FF", color: "#0F0518" }}
          >
            {showForm ? "Закрыть" : "+ Видео"}
          </button>
        </div>
      </div>
      <p className="text-xs px-1" style={{ color: "#635a75" }}>
        Всё в одном месте: от идеи до публикации. «Идея» — быстро записать мысль, «Видео» — с датой в план.
      </p>

      {showIdea && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            autoFocus
            placeholder="Идея видео"
            value={ideaForm.title}
            onChange={(e) => setIdeaForm({ ...ideaForm, title: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />
          <input
            placeholder="Хук / зацепка (необязательно)"
            value={ideaForm.hook}
            onChange={(e) => setIdeaForm({ ...ideaForm, hook: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />
          <select
            value={ideaForm.pillarId}
            onChange={(e) => setIdeaForm({ ...ideaForm, pillarId: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          >
            {pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button onClick={submitIdea} className="text-sm px-3 py-2.5 rounded-xl font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Записать идею
          </button>
        </Card>
      )}


      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            autoFocus
            placeholder="Название видео"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />

          {/* Формат — шортс или длинное видео */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px]" style={{ color: "#635a75", letterSpacing: "0.08em" }}>ФОРМАТ</span>
            <div className="flex gap-1.5">
              {CONFIG.contentFormats.map((f) => {
                const on = (form.format || "short") === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setForm({
                      ...form,
                      format: f.id,
                      // Длинное видео идёт только на YouTube
                      platforms: f.id === "long" ? ["YouTube"] : [...CONFIG.shortPlatforms],
                    })}
                    className="flex-1 text-[13px] py-2.5 rounded-xl"
                    style={{
                      background: on ? f.color : "#0F0518",
                      color: on ? "#fff" : "#8A8296",
                      border: `1px solid ${on ? f.color : "rgba(255,255,255,0.08)"}`,
                      fontWeight: on ? 600 : 500,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Площадки — мультивыбор */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px]" style={{ color: "#635a75", letterSpacing: "0.08em" }}>ГДЕ ПОСТИТСЯ</span>
              <button
                onClick={() => setForm({ ...form, platforms: [...CONFIG.shortPlatforms] })}
                className="text-[11px] px-2.5 py-1 rounded-lg"
                style={{ background: "#9146FF20", color: "#9146FF", border: "1px solid #9146FF55" }}
              >
                ⚡ Шорт везде
              </button>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {CONFIG.platforms.map((pl) => {
                const on = form.platforms.includes(pl);
                return (
                  <button
                    key={pl}
                    onClick={() =>
                      setForm({
                        ...form,
                        platforms: on ? form.platforms.filter((x) => x !== pl) : [...form.platforms, pl],
                      })
                    }
                    className="text-xs px-3 py-2 rounded-xl flex-1"
                    style={{
                      background: on ? "#9146FF" : "#0F0518",
                      color: on ? "#0F0518" : "#9B93AB",
                      border: `1px solid ${on ? "#9146FF" : "#2E1B47"}`,
                      fontWeight: on ? 600 : 500,
                      minWidth: "72px",
                    }}
                  >
                    {on ? "✓ " : ""}{pl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.pillarId}
              onChange={(e) => setForm({ ...form, pillarId: e.target.value })}
              className="px-3 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
            >
              {pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="px-3 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
            >
              {CONFIG.statuses.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] px-1" style={{ color: "#635a75", letterSpacing: "0.08em" }}>ДАТА ПУБЛИКАЦИИ</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2.5 rounded-xl text-sm outline-none num"
              style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
            />
          </div>

          <button
            onClick={submit}
            className="text-sm px-3 py-2.5 rounded-xl font-medium mt-1"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      {/* View toggle */}
      <div className="flex gap-1 px-1 p-1 rounded-xl" style={{ background: "#1B0E2E", border: "1px solid #3A2459" }}>
        {[
          { id: "list", label: "Список" },
          { id: "calendar", label: "Неделя" },
          { id: "month", label: "Месяц" },
        ].map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className="flex-1 text-sm py-2 rounded-lg"
            style={{
              background: view === v.id ? "#9146FF" : "transparent",
              color: view === v.id ? "#0F0518" : "#8A8A8F",
              fontWeight: view === v.id ? 600 : 500,
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      {view === "month" ? (
        <MonthCalendarView content={content} updateContent={updateContent} removeContent={removeContent} addContent={addContent} />
      ) : view === "calendar" ? (
        <CalendarView content={content} updateContent={updateContent} removeContent={removeContent} />
      ) : (
        <>
          {/* Фильтр по формату */}
          <div className="flex gap-1.5 px-1">
            {[
              { id: "all", label: "Всё", color: "#9146FF" },
              ...CONFIG.contentFormats,
            ].map((f) => {
              const cnt = f.id === "all"
                ? content.length
                : content.filter((c) => (c.format || "short") === f.id).length;
              const on = filterFormat === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFilterFormat(f.id)}
                  className="flex-1 text-[13px] py-2 rounded-xl"
                  style={{
                    background: on ? f.color : "rgba(255,255,255,0.05)",
                    color: on ? "#fff" : "#8A8296",
                    fontWeight: on ? 600 : 500,
                  }}
                >
                  {f.label} <span className="num">{cnt}</span>
                </button>
              );
            })}
          </div>

          {/* Фильтр по статусу */}
          <div className="flex gap-2 px-1 overflow-x-auto pb-1">
            <button
              onClick={() => setFilterStatus("all")}
              className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
              style={{
                background: filterStatus === "all" ? "#9146FF" : "#2E1B47",
                color: filterStatus === "all" ? "#0F0518" : "#9B93AB",
              }}
            >
              Все ({content.length})
            </button>
            {CONFIG.statuses.map((st) => {
              const cnt = content.filter((c) => c.status === st).length;
              return (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
                  style={{
                    background: filterStatus === st ? "#9146FF" : "#2E1B47",
                    color: filterStatus === st ? "#0F0518" : "#9B93AB",
                  }}
                >
                  {st === "Идея" ? "💡 " : ""}{st} ({cnt})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 px-1">
            {sorted.map((c) => (
              <ContentCard key={c.id} c={c} updateContent={updateContent} removeContent={removeContent} toggleContentPlatform={toggleContentPlatform} />
            ))}
            {sorted.length === 0 && (
              <EmptyState icon="🎬" title="Пока пусто" hint="Нажми «💡 Идея», чтобы записать мысль, или «+ Видео» — сразу с датой." />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================================
   WEEKLY SYSTEM
   ============================================================ */
function startOfWeek(d = new Date()) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

/* Ключ недели вида "2026-W29" — по нему хранятся ручные значения целей */
function getWeekKey(date = new Date()) {
  const d = new Date(date);
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

/* Цели по периодам: день, неделя, месяц, год.
   Базовые цели из конфига считаются недельными. */
const GOAL_PERIODS = [
  { id: "day", label: "День", title: "Сегодня" },
  { id: "week", label: "Неделя", title: "Эта неделя" },
  { id: "month", label: "Месяц", title: "Этот месяц" },
  { id: "year", label: "Год", title: "Этот год" },
];

/* Границы периода со сдвигом (offset: 0 — текущий, −1 — прошлый) */
function periodRange(period, offset) {
  const now = new Date();
  if (period === "day") {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    d.setHours(0, 0, 0, 0);
    const end = new Date(d);
    end.setHours(23, 59, 59, 999);
    return { start: d, end };
  }
  if (period === "week") {
    const start = startOfWeek();
    start.setDate(start.getDate() + offset * 7);
    start.setHours(0, 0, 0, 0);
    const end = addDays(start, 6);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }
  if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }
  const start = new Date(now.getFullYear() + offset, 0, 1);
  const end = new Date(now.getFullYear() + offset, 11, 31, 23, 59, 59, 999);
  return { start, end };
}

function periodLabel(period, offset, start, end) {
  if (offset === 0) return GOAL_PERIODS.find((p) => p.id === period).title;
  if (period === "day") return `${start.getDate()}.${start.getMonth() + 1}`;
  if (period === "week") return `${start.getDate()}.${start.getMonth() + 1} – ${end.getDate()}.${end.getMonth() + 1}`;
  if (period === "month") {
    const names = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
    return `${names[start.getMonth()]} ${start.getFullYear()}`;
  }
  return String(start.getFullYear());
}

function WeeklySystem() {
  const {
    weeklyTargets, setWeeklyTarget, weeklyManual, setWeeklyManualValue,
    customWeeklyGoals, addWeeklyGoal, removeWeeklyGoal, updateWeeklyGoal,
    content, tgPosts, outreach,
  } = useStore();
  const [period, setPeriod] = useState("week");
  const [offset, setOffset] = useState(0);
  const [editTargets, setEditTargets] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newGoal, setNewGoal] = useState({ label: "", target: "", source: "manual" });

  // Смена периода сбрасывает сдвиг — иначе легко потеряться
  const switchPeriod = (p) => { setPeriod(p); setOffset(0); };

  const { start, end } = useMemo(() => periodRange(period, offset), [period, offset]);
  const rangeKey = `${period}-${start.toISOString().slice(0, 10)}`;
  const manual = weeklyManual[rangeKey] || {};

  const inRange = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    d.setHours(12, 0, 0, 0);
    return d >= start && d <= end;
  };

  const getActual = (goal) => {
    switch (goal.source) {
      case "content_published":
        return content.filter((c) => c.status === "Опубликовано" && inRange(c.publishedDate || c.date)).length;
      case "shorts_published":
        return content.filter((c) => c.status === "Опубликовано" && (c.format || "short") !== "long" && inRange(c.publishedDate || c.date)).length;
      case "long_published":
        return content.filter((c) => c.status === "Опубликовано" && c.format === "long" && inRange(c.publishedDate || c.date)).length;
      case "tg_posts":
        return tgPosts.filter((p) => inRange(p.date)).length;
      case "outreach_sent":
        return outreach.filter((o) => inRange(o.date)).length;
      case "ideas_added":
        return content.filter((c) => c.status === "Идея" && inRange(c.createdAt || c.date)).length;
      default:
        return Number(manual[goal.id]) || 0;
    }
  };

  // Базовые цели показываем только на неделе — они заданы как недельные
  const baseGoals = period === "week"
    ? CONFIG.weeklyGoals.map((g) => {
        const target = Number(weeklyTargets[g.id]) || 0;
        const actual = getActual(g);
        return { ...g, target, actual, left: Math.max(0, target - actual), done: target > 0 && actual >= target, custom: false };
      })
    : [];

  const ownGoals = customWeeklyGoals
    .filter((g) => (g.period || "week") === period)
    .map((g) => {
      const target = Number(g.target) || 0;
      const actual = getActual(g);
      return { ...g, target, actual, left: Math.max(0, target - actual), done: target > 0 && actual >= target, custom: true };
    });

  const goals = [...baseGoals, ...ownGoals];
  const doneCount = goals.filter((g) => g.done).length;
  const totalProgress = goals.reduce((s, g) => s + Math.min(1, g.target ? g.actual / g.target : 0), 0);
  const pct = goals.length ? Math.round((totalProgress / goals.length) * 100) : 0;

  const submitGoal = () => {
    if (!newGoal.label.trim() || !newGoal.target) return;
    addWeeklyGoal({ label: newGoal.label.trim(), target: Number(newGoal.target), source: newGoal.source, period });
    setNewGoal({ label: "", target: "", source: "manual" });
    setShowAdd(false);
  };

  const sourceLabel = {
    content_published: "из Контента",
    shorts_published: "шортсы",
    long_published: "длинные видео",
    tg_posts: "из Telegram",
    outreach_sent: "из Клиентов",
    ideas_added: "идеи",
    manual: "вручную",
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      {/* Период */}
      <div className="flex gap-1 p-1 rounded-2xl mx-1" style={{ background: "#17102A", border: "1px solid rgba(255,255,255,0.06)" }}>
        {GOAL_PERIODS.map((p) => (
          <button
            key={p.id}
            onClick={() => switchPeriod(p.id)}
            className="flex-1 text-[13px] py-2 rounded-xl"
            style={{
              background: period === p.id ? "#9146FF" : "transparent",
              color: period === p.id ? "#fff" : "#8A8296",
              fontWeight: period === p.id ? 600 : 500,
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Навигация */}
      <div className="flex items-center justify-between px-1">
        <button
          onClick={() => setOffset((o) => o - 1)}
          className="px-3 py-2 rounded-lg text-base"
          style={{ background: "#17092A", color: "#9B93AB", border: "1px solid #2E1B47" }}
        >‹</button>
        <div className="flex flex-col items-center">
          <h1 style={{ color: "#F5F3F7" }}>{periodLabel(period, offset, start, end)}</h1>
          {offset !== 0 && (
            <button onClick={() => setOffset(0)} className="text-[12px]" style={{ color: "#9146FF" }}>вернуться</button>
          )}
        </div>
        <button
          onClick={() => setOffset((o) => o + 1)}
          className="px-3 py-2 rounded-lg text-base"
          style={{ background: "#17092A", color: "#9B93AB", border: "1px solid #2E1B47" }}
        >›</button>
      </div>

      {/* Прогресс */}
      {goals.length > 0 && (
        <Card className="p-5 mx-1">
          <div className="flex items-end justify-between mb-3">
            <div className="flex flex-col">
              <span className="text-[10px] mb-1" style={{ color: "#635a75", letterSpacing: "0.1em" }}>ПРОГРЕСС</span>
              <span className="num" style={{ fontSize: "34px", color: pct >= 100 ? "#3D9A5C" : "#F5F3F7", lineHeight: 1 }}>{pct}%</span>
            </div>
            <span className="num text-sm" style={{ color: "#9B93AB" }}>{doneCount} из {goals.length}</span>
          </div>
          <ProgressBar value={pct} max={100} color={pct >= 100 ? "#3D9A5C" : "#9146FF"} />
        </Card>
      )}

      {/* Заголовок и кнопки */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[15px] font-semibold" style={{ color: "#F5F3F7" }}>
          Цели {period === "day" ? "на день" : period === "week" ? "на неделю" : period === "month" ? "на месяц" : "на год"}
        </span>
        <div className="flex gap-2">
          {period === "week" && (
            <button
              onClick={() => setEditTargets((s) => !s)}
              className="text-[13px] px-3 py-1.5 rounded-full"
              style={{ background: "rgba(255,255,255,0.06)", color: "#9146FF" }}
            >
              {editTargets ? "Готово" : "⚙ Цифры"}
            </button>
          )}
          <button
            onClick={() => setShowAdd((s) => !s)}
            className="text-[13px] px-3.5 py-1.5 rounded-full font-semibold"
            style={{ background: "#9146FF", color: "#fff" }}
          >
            {showAdd ? "Закрыть" : "+ Цель"}
          </button>
        </div>
      </div>

      {showAdd && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            autoFocus
            placeholder={period === "day" ? "Например: 1 сценарий" : period === "year" ? "Например: 100 видео" : "Например: 2 съёмочных дня"}
            value={newGoal.label}
            onChange={(e) => setNewGoal({ ...newGoal, label: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478" }}>ЧТО СЧИТАЕМ</span>
            <select
              value={newGoal.source}
              onChange={(e) => setNewGoal({ ...newGoal, source: e.target.value })}
              className="px-4 py-3 rounded-2xl text-[15px] outline-none"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            >
              <option value="manual">Отмечаю сам</option>
              <option value="content_published">Опубликованные видео</option>
              <option value="shorts_published">Только шортсы</option>
              <option value="long_published">Только длинные видео</option>
              <option value="tg_posts">Посты в Telegram</option>
              <option value="outreach_sent">Написал лидам</option>
              <option value="ideas_added">Записал идей</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478" }}>
              СКОЛЬКО {period === "day" ? "ЗА ДЕНЬ" : period === "week" ? "ЗА НЕДЕЛЮ" : period === "month" ? "ЗА МЕСЯЦ" : "ЗА ГОД"}
            </span>
            <NumInput
              placeholder="3"
              value={newGoal.target}
              onCommit={(v) => setNewGoal((g) => ({ ...g, target: v }))}
              className="px-4 py-3 rounded-2xl text-[15px] outline-none num w-full"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            />
          </div>
          <button onClick={submitGoal} className="text-[15px] px-4 py-3 rounded-2xl font-semibold" style={{ background: "#3D9A5C", color: "#fff" }}>
            Добавить цель
          </button>
        </Card>
      )}

      <div className="flex flex-col gap-2 px-1">
        {goals.map((g) => {
          const isAuto = g.source !== "manual";
          return (
            <Card key={g.id} className="p-4" style={g.done ? { borderColor: "rgba(61,154,92,0.35)" } : {}}>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {g.done && <span style={{ color: "#3D9A5C", fontSize: "13px" }}>✓</span>}
                    <span className="text-[15px] font-medium" style={{ color: g.done ? "#3D9A5C" : "#F5F3F7" }}>{g.label}</span>
                  </div>
                  <span className="text-[11px] mt-0.5" style={{ color: "#635a75" }}>
                    {isAuto ? `авто · ${sourceLabel[g.source] || ""}` : "отмечаю сам"}
                  </span>
                </div>

                <div className="flex items-baseline gap-1 flex-shrink-0">
                  {isAuto ? (
                    <span className="num text-lg" style={{ color: g.done ? "#3D9A5C" : "#F5F3F7" }}>{g.actual}</span>
                  ) : (
                    <NumInput
                      value={manual[g.id] ?? ""}
                      placeholder="0"
                      onCommit={(v) => setWeeklyManualValue(rangeKey, g.id, v)}
                      className="num text-lg text-right rounded-lg outline-none"
                      style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F5F3F7", width: "56px", padding: "2px 6px" }}
                    />
                  )}
                  <span className="num text-sm" style={{ color: "#635a75" }}>/</span>
                  {(editTargets && !g.custom) || g.custom ? (
                    <NumInput
                      value={g.target || ""}
                      onCommit={(v) => g.custom ? updateWeeklyGoal(g.id, { target: Number(v) || 0 }) : setWeeklyTarget(g.id, v)}
                      className="num text-lg text-right rounded-lg outline-none"
                      style={{ background: "#0F0518", border: "1px solid #9146FF", color: "#9146FF", width: "52px", padding: "2px 6px" }}
                    />
                  ) : (
                    <span className="num text-lg" style={{ color: "#635a75" }}>{g.target}</span>
                  )}
                  {g.custom && <DeleteButton onDelete={() => removeWeeklyGoal(g.id)} itemName="эту цель" />}
                </div>
              </div>

              <ProgressBar value={g.actual} max={g.target || 1} color={g.done ? "#3D9A5C" : "#9146FF"} />

              {!g.done && g.target > 0 && (
                <div className="text-[11px] mt-2" style={{ color: "#9B93AB" }}>
                  осталось <span className="num" style={{ color: "#D9A03B" }}>{g.left}</span>
                </div>
              )}
            </Card>
          );
        })}

        {goals.length === 0 && (
          <EmptyState
            icon="◎"
            title={`Нет целей на ${period === "day" ? "день" : period === "week" ? "неделю" : period === "month" ? "месяц" : "год"}`}
            hint="Нажми «+ Цель» — она будет считаться за этот период."
          />
        )}
      </div>

      {period === "week" && <WeeklyStats content={content} tgPosts={tgPosts} outreach={outreach} />}
    </div>
  );
}

/* Статистика: успешность недель, итоги месяца и года */
function WeeklyStats({ content, tgPosts, outreach }) {
  const [period, setPeriod] = useState("month");
  const now = new Date();

  const inRange = (dateStr, from) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d >= from && d <= now;
  };

  const ranges = {
    month: new Date(now.getFullYear(), now.getMonth(), 1),
    year: new Date(now.getFullYear(), 0, 1),
    all: new Date(2000, 0, 1),
  };
  const from = ranges[period];

  const published = content.filter((c) => c.status === "Опубликовано" && inRange(c.publishedDate || c.date, from)).length;
  const posts = tgPosts.filter((p) => inRange(p.date, from)).length;
  const leads = outreach.filter((o) => inRange(o.date, from)).length;
  // Идеи: считаем по дате записи, для старых — по дате плана.
  // Записи вообще без дат попадают только в период «Всё».
  const ideas = content.filter((c) => {
    const d = c.createdAt || c.date;
    if (!d) return period === "all";
    return inRange(d, from);
  }).length;
  const views = content
    .filter((c) => c.status === "Опубликовано" && inRange(c.publishedDate || c.date, from))
    .reduce((s, c) => s + (Number(c.views) || 0), 0);

  // Сколько осталось до конца года
  const endOfYear = new Date(now.getFullYear(), 11, 31);
  const daysLeft = Math.max(0, Math.ceil((endOfYear - now) / 86400000));
  const weeksLeft = Math.floor(daysLeft / 7);
  const yearProgress = Math.round(((365 - daysLeft) / 365) * 100);

  // Активные недели: в которых был хоть какой-то результат
  const activeWeeks = useMemo(() => {
    const keys = new Set();
    content.forEach((c) => {
      const d = c.publishedDate || c.date;
      if (c.status === "Опубликовано" && d && new Date(d) >= from) keys.add(getWeekKey(new Date(d)));
    });
    tgPosts.forEach((p) => { if (p.date && new Date(p.date) >= from) keys.add(getWeekKey(new Date(p.date))); });
    return keys.size;
  }, [content, tgPosts, period]);

  // Сколько всего недель прошло в периоде
  const weeksPassed = Math.max(1, Math.ceil((now - from) / (7 * 86400000)));
  const successRate = Math.round((activeWeeks / weeksPassed) * 100);

  const periods = [
    { id: "month", label: "Месяц" },
    { id: "year", label: "Год" },
    { id: "all", label: "Всё" },
  ];

  return (
    <div className="flex flex-col gap-3 mt-4">
      <div className="flex items-center justify-between px-1">
        <span className="text-[15px] font-semibold" style={{ color: "#F5F3F7" }}>Итоги</span>
        <div className="flex gap-1 p-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
          {periods.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className="text-[12px] px-3 py-1 rounded-full"
              style={{
                background: period === p.id ? "#9146FF" : "transparent",
                color: period === p.id ? "#fff" : "#8A8296",
                fontWeight: period === p.id ? 600 : 500,
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Успешность недель */}
      <Card className="p-5 mx-1">
        <div className="flex items-end justify-between mb-3">
          <div className="flex flex-col">
            <span className="text-[10px] mb-1" style={{ color: "#635a75", letterSpacing: "0.1em" }}>АКТИВНЫХ НЕДЕЛЬ</span>
            <div className="flex items-baseline gap-1.5">
              <span className="num" style={{ fontSize: "32px", color: successRate >= 70 ? "#3D9A5C" : "#F5F3F7", lineHeight: 1 }}>
                {activeWeeks}
              </span>
              <span className="num text-[15px]" style={{ color: "#6B6478" }}>/ {weeksPassed}</span>
            </div>
          </div>
          <span className="num text-[15px]" style={{ color: successRate >= 70 ? "#3D9A5C" : "#D9A03B" }}>{successRate}%</span>
        </div>
        <div className="w-full rounded-full overflow-hidden" style={{ height: "8px", background: "rgba(255,255,255,0.06)" }}>
          <div className="h-full rounded-full" style={{ width: `${successRate}%`, background: successRate >= 70 ? "#3D9A5C" : "#9146FF" }} />
        </div>
        <p className="text-[11px] mt-2.5" style={{ color: "#635a75" }}>
          Неделя считается активной, если вышло хотя бы одно видео или пост.
        </p>
      </Card>

      {/* Что сделано за период */}
      <div className="grid grid-cols-2 gap-2 px-1">
        {[
          { label: "Видео вышло", value: published, color: "#9146FF" },
          { label: "Постов в TG", value: posts, color: "#6E9CD9" },
          { label: "Идей записано", value: ideas, color: "#D9A03B" },
          { label: "Написал лидам", value: leads, color: "#3D9A5C" },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <div className="num" style={{ fontSize: "24px", color: s.color, lineHeight: 1 }}>{s.value}</div>
            <div className="text-[12px] mt-1.5" style={{ color: "#8A8296" }}>{s.label}</div>
          </Card>
        ))}
      </div>

      {views > 0 && (
        <Card className="p-4 mx-1 flex items-center justify-between">
          <span className="text-[13px]" style={{ color: "#8A8296" }}>Просмотров за период</span>
          <span className="num text-[18px]" style={{ color: "#F5F3F7" }}>{views.toLocaleString()}</span>
        </Card>
      )}

      {/* Сколько осталось до конца года */}
      <Card className="p-5 mx-1">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[13px]" style={{ color: "#8A8296" }}>До конца {now.getFullYear()} года</span>
          <span className="num text-[13px]" style={{ color: "#9146FF" }}>{yearProgress}% позади</span>
        </div>
        <div className="flex items-end gap-5">
          <div className="flex flex-col">
            <span className="num" style={{ fontSize: "28px", color: "#F5F3F7", lineHeight: 1 }}>{weeksLeft}</span>
            <span className="text-[11px] mt-1" style={{ color: "#635a75" }}>недель</span>
          </div>
          <div className="flex flex-col">
            <span className="num" style={{ fontSize: "28px", color: "#F5F3F7", lineHeight: 1 }}>{daysLeft}</span>
            <span className="text-[11px] mt-1" style={{ color: "#635a75" }}>дней</span>
          </div>
        </div>
        <div className="w-full rounded-full overflow-hidden mt-3" style={{ height: "6px", background: "rgba(255,255,255,0.06)" }}>
          <div className="h-full rounded-full" style={{ width: `${yearProgress}%`, background: "#9146FF" }} />
        </div>
      </Card>
    </div>
  );
}

/* ============================================================
   AUDIENCE TRACKER
   ============================================================ */
function AudienceTracker() {
  const { audience, addAudienceEntry, updateAudienceEntry, removeAudienceEntry, audienceGoals, setAudienceGoal,
          insights, addInsight, updateInsight, removeInsight, promoteInsight } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editGoals, setEditGoals] = useState(false);
  const [showInsight, setShowInsight] = useState(false);
  const [insightForm, setInsightForm] = useState({ text: "", tag: CONFIG.insightTags[0], source: "" });
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ date: today, tt: "", tg: "", yt: "", ig: "" });

  const sorted = [...audience].sort((a, b) => new Date(a.date) - new Date(b.date));
  const latest = sorted[sorted.length - 1] || { tt: 0, tg: 0, yt: 0, ig: 0 };
  const prev = sorted[sorted.length - 2] || latest;

  const platformKeys = [
    { key: "tg", label: "Telegram", color: "#9146FF" },
    { key: "ig", label: "Instagram", color: "#5FA86E" },
    { key: "tt", label: "TikTok", color: "#6E9CD9" },
    { key: "yt", label: "YouTube", color: "#B07FD9" },
  ];

  const submit = () => {
    // Если запись с этой датой уже есть — обновляем её, иначе добавляем
    const existing = audience.find((a) => a.date === form.date);
    const payload = {
      tt: form.tt === "" ? latest.tt : Number(form.tt),
      tg: form.tg === "" ? latest.tg : Number(form.tg),
      yt: form.yt === "" ? latest.yt : Number(form.yt),
      ig: form.ig === "" ? latest.ig : Number(form.ig),
    };
    if (existing) {
      updateAudienceEntry(existing.id, payload);
    } else {
      addAudienceEntry({ date: form.date, ...payload });
    }
    setForm({ date: today, tt: "", tg: "", yt: "", ig: "" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 style={{ color: "#F0EEF5" }}>Рост</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Обновить цифры"}
        </button>
      </div>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <p className="text-xs" style={{ color: "#635a75" }}>
            Впиши текущее число подписчиков. Пустые поля останутся как были.
          </p>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />
          <div className="grid grid-cols-2 gap-2">
            {platformKeys.map((p) => (
              <div key={p.key} className="flex flex-col gap-1">
                <label className="text-[10px] px-1" style={{ color: p.color }}>{p.label}</label>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder={`${latest[p.key] || 0}`}
                  value={form[p.key]}
                  onChange={(e) => setForm({ ...form, [p.key]: e.target.value })}
                  className="px-3 py-2.5 rounded-xl text-sm outline-none num"
                  style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
                />
              </div>
            ))}
          </div>
          <button onClick={submit} className="text-sm px-3 py-2.5 rounded-xl font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Карточки платформ с приростом */}
      <div className="grid grid-cols-2 gap-2 px-1">
        {platformKeys.map((p) => {
          const val = Number(latest[p.key]) || 0;
          const delta = val - (Number(prev[p.key]) || 0);
          const goal = audienceGoals[p.key];
          const pct = goal ? Math.min(100, Math.round((val / goal) * 100)) : null;
          return (
            <Card key={p.key} className="p-4">
              <div className="text-sm mb-1" style={{ color: "#9B93AB" }}>{p.label}</div>
              <div className="flex items-baseline gap-2">
                <span className="num text-2xl" style={{ color: "#F0EEF5" }}>{val.toLocaleString()}</span>
                {delta !== 0 && (
                  <span className="num text-xs" style={{ color: delta > 0 ? "#5FA86E" : "#E06B6B" }}>
                    {delta > 0 ? "+" : ""}{delta}
                  </span>
                )}
              </div>
              {goal ? (
                <>
                  <div className="num text-[11px] mt-1" style={{ color: "#635a75" }}>цель {goal.toLocaleString()} · {pct}%</div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden mt-1.5" style={{ background: "#2E1B47" }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: p.color }} />
                  </div>
                </>
              ) : (
                <div className="text-[11px] mt-1" style={{ color: "#635a75" }}>без цели</div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Настройка целей */}
      <div className="px-1">
        <button
          onClick={() => setEditGoals((s) => !s)}
          className="text-xs px-3 py-2 rounded-lg w-full"
          style={{ background: "#17092A", color: "#9146FF", border: "1px solid #2E1B47" }}
        >
          {editGoals ? "Скрыть цели" : "⚙ Настроить цели подписчиков"}
        </button>
      </div>
      {editGoals && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          {platformKeys.map((p) => (
            <div key={p.key} className="flex items-center justify-between gap-3">
              <span className="text-sm" style={{ color: p.color }}>{p.label}</span>
              <NumInput
                placeholder="без цели"
                value={audienceGoals[p.key] ?? ""}
                onCommit={(v) => setAudienceGoal(p.key, v)}
                className="px-3 py-2 rounded-lg text-sm outline-none num w-32 text-right"
                style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
              />
            </div>
          ))}
          <p className="text-[10px]" style={{ color: "#635a75" }}>Оставь пустым, чтобы убрать цель для платформы.</p>
        </Card>
      )}

      {/* История записей — редактируемая */}
      {sorted.length > 0 && (
        <div className="px-1">
          <div className="text-sm font-medium mb-2 mt-1" style={{ color: "#F0EEF5" }}>История</div>
          <div className="flex flex-col gap-2">
            {[...sorted].reverse().map((a) => (
              <Card key={a.id} className="p-3">
                <div className="flex justify-between items-center gap-2">
                  <span className="num text-xs" style={{ color: "#9B93AB" }}>{a.date}</span>
                  <DeleteButton onDelete={() => removeAudienceEntry(a.id)} itemName="эту запись" />
                </div>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {platformKeys.map((p) => (
                    <div key={p.key} className="flex flex-col">
                      <span className="text-[9px]" style={{ color: p.color }}>{p.label.slice(0, 2).toUpperCase()}</span>
                      <NumInput
                        value={a[p.key] ?? 0}
                        onCommit={(v) => updateAudienceEntry(a.id, { [p.key]: Number(v) || 0 })}
                        className="num text-sm bg-transparent outline-none w-full"
                        style={{ color: "#F0EEF5", border: "none", padding: 0 }}
                      />
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {sorted.length === 0 && (
        <EmptyState icon="↗" title="Нет данных" hint="Нажми «Обновить цифры» и впиши текущее число подписчиков." />
      )}

      {/* Инсайты аудитории — вопросы и реакции из комментов/DM */}
      <div className="flex items-center justify-between px-1 mt-3">
        <h2 className="text-lg font-semibold" style={{ color: "#F0EEF5" }}>Инсайты аудитории</h2>
        <button
          onClick={() => setShowInsight((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showInsight ? "Закрыть" : "+ Инсайт"}
        </button>
      </div>
      <p className="text-xs px-1 -mt-2" style={{ color: "#635a75" }}>
        Вопросы и реакции из комментов и DM — источник тем для контента.
      </p>

      {showInsight && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <textarea
            placeholder="Что написали / спросили"
            value={insightForm.text}
            onChange={(e) => setInsightForm({ ...insightForm, text: e.target.value })}
            rows={2}
            className="px-3 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={insightForm.tag}
              onChange={(e) => setInsightForm({ ...insightForm, tag: e.target.value })}
              className="px-3 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
            >
              {CONFIG.insightTags.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input
              placeholder="Платформа"
              value={insightForm.source}
              onChange={(e) => setInsightForm({ ...insightForm, source: e.target.value })}
              className="px-3 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
            />
          </div>
          <button
            onClick={() => {
              if (!insightForm.text.trim()) return;
              addInsight(insightForm);
              setInsightForm({ text: "", tag: CONFIG.insightTags[0], source: "" });
              setShowInsight(false);
            }}
            className="text-sm px-3 py-2.5 rounded-xl font-medium"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex flex-col gap-2 px-1">
        {insights.map((i) => (
          <Card key={i.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1 flex-1 min-w-0">
                <EditableTitle
                  value={i.text}
                  onSave={(v) => updateInsight(i.id, { text: v })}
                  className="text-sm"
                  style={{ color: "#F0EEF5" }}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge>{i.tag}</Badge>
                  {i.source && <Badge>{i.source}</Badge>}
                  <span className="text-xs num" style={{ color: "#635a75" }}>{i.date}</span>
                </div>
              </div>
              <DeleteButton onDelete={() => removeInsight(i.id)} itemName="этот инсайт" />
            </div>
            {i.tag === "Идея для видео" && (
              <div className="mt-2">
                <LinkAction onClick={() => promoteInsight(i)}>✦ Сделать видео → в Контент</LinkAction>
              </div>
            )}
          </Card>
        ))}
        {insights.length === 0 && (
          <EmptyState icon="💬" title="Нет инсайтов" hint="Записывай, что спрашивает аудитория — это готовые темы." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   TELEGRAM HUB
   ============================================================ */
function TelegramHub() {
  const { tgPosts, addTgPost, updateTgPost, removeTgPost, customCategories, addCategory, removeCategory } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterTag, setFilterTag] = useState("all");
  const [expandedPost, setExpandedPost] = useState(null);
  const [showTagManager, setShowTagManager] = useState(false);
  const [newTag, setNewTag] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ title: "", body: "", tagId: CONFIG.tgTags[0].id, status: "Опубликовано", date: today });

  // Свои рубрики хранятся строками; id совпадает с названием
  const customTags = (customCategories.tgTags || []).map((label, i) => ({
    id: label,
    label,
    color: CONFIG.tagColors[i % CONFIG.tagColors.length],
    custom: true,
  }));
  const allTags = [...CONFIG.tgTags, ...customTags];

  const tagById = (id) => allTags.find((t) => t.id === id);
  const filtered = filterTag === "all" ? tgPosts : tgPosts.filter((p) => p.tagId === filterTag);
  const sorted = [...filtered].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

  const publishedCount = tgPosts.filter((p) => p.status === "Опубликовано").length;

  const submit = () => {
    if (!form.title.trim()) return;
    addTgPost({ ...form, reach: 0 });
    setForm({ title: "", body: "", tagId: CONFIG.tgTags[0].id, status: "Опубликовано", date: today });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-5 pb-24">
      <div className="flex items-center justify-between px-1">
        <div>
          <h1 style={{ color: "#F5F3F7" }}>Telegram</h1>
          <p className="text-[14px] mt-0.5" style={{ color: "#8A8296" }}>
            <span className="num">{publishedCount}</span> постов опубликовано
          </p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-[15px] px-4 py-2 rounded-full font-semibold"
          style={{ background: "#9146FF", color: "#fff" }}
        >
          {showForm ? "Закрыть" : "+ Пост"}
        </button>
      </div>

      {showForm && (
        <Card className="p-5 mx-0.5 flex flex-col gap-3.5">
          <input
            autoFocus
            placeholder="О чём пост (заголовок)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />

          {/* Текст самого поста */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478", letterSpacing: "0.04em" }}>ТЕКСТ ПОСТА</span>
            <textarea
              placeholder="Пиши пост прямо здесь — потом скопируешь в Telegram"
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              rows={8}
              className="px-4 py-3 rounded-2xl text-[15px] outline-none"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7", lineHeight: 1.65, resize: "vertical" }}
            />
          </div>

          {/* Рубрика */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478", letterSpacing: "0.04em" }}>РУБРИКА</span>
            <div className="flex gap-1.5 flex-wrap">
              {allTags.map((t) => {
                const on = form.tagId === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setForm({ ...form, tagId: t.id })}
                    className="text-[13px] px-3.5 py-2 rounded-full"
                    style={{
                      background: on ? t.color : "#0F0518",
                      color: on ? "#fff" : "#8A8296",
                      border: `1px solid ${on ? t.color : "rgba(255,255,255,0.08)"}`,
                      fontWeight: on ? 600 : 500,
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478", letterSpacing: "0.04em" }}>ДАТА</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-4 py-3 rounded-2xl text-[15px] outline-none num"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            />
          </div>

          <div className="flex gap-1.5">
            {CONFIG.tgStatuses.map((st) => {
              const on = form.status === st;
              return (
                <button
                  key={st}
                  onClick={() => setForm({ ...form, status: st })}
                  className="flex-1 text-[13px] py-2.5 rounded-xl"
                  style={{
                    background: on ? "#9146FF" : "#0F0518",
                    color: on ? "#fff" : "#8A8296",
                    border: `1px solid ${on ? "#9146FF" : "rgba(255,255,255,0.08)"}`,
                    fontWeight: on ? 600 : 500,
                  }}
                >
                  {st}
                </button>
              );
            })}
          </div>

          <button onClick={submit} className="text-[15px] px-4 py-3 rounded-2xl font-semibold" style={{ background: "#3D9A5C", color: "#fff" }}>
            Сохранить пост
          </button>
        </Card>
      )}

      {/* Фильтр по рубрикам */}
      <div className="flex gap-2 px-1 overflow-x-auto tabs-scroll">
        <button
          onClick={() => setFilterTag("all")}
          className="text-[13px] px-3.5 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterTag === "all" ? "#9146FF" : "rgba(255,255,255,0.06)", color: filterTag === "all" ? "#fff" : "#8A8296" }}
        >
          Все ({tgPosts.length})
        </button>
        {allTags.map((t) => {
          const cnt = tgPosts.filter((p) => p.tagId === t.id).length;
          // Прячем пустые базовые рубрики, чтобы фильтр не разрастался
          if (cnt === 0 && !t.custom && filterTag !== t.id) return null;
          return (
            <button
              key={t.id}
              onClick={() => setFilterTag(t.id)}
              className="text-[13px] px-3.5 py-1.5 rounded-full whitespace-nowrap"
              style={{ background: filterTag === t.id ? t.color : "rgba(255,255,255,0.06)", color: filterTag === t.id ? "#fff" : "#8A8296" }}
            >
              {t.label} ({cnt})
            </button>
          );
        })}
        <button
          onClick={() => setShowTagManager((s) => !s)}
          className="text-[13px] px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: "transparent", color: "#9146FF", border: "1px dashed #9146FF55" }}
        >
          ⚙
        </button>
      </div>

      {/* Менеджер своих рубрик */}
      {showTagManager && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <span className="text-[13px] font-medium" style={{ color: "#F5F3F7" }}>Свои рубрики</span>
          <div className="flex gap-2">
            <input
              placeholder="Например: Апдейт, Опрос, Анонс"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { addCategory("tgTags", newTag); setNewTag(""); } }}
              className="flex-1 px-3 py-2.5 rounded-xl text-[14px] outline-none"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            />
            <button
              onClick={() => { addCategory("tgTags", newTag); setNewTag(""); }}
              className="px-4 rounded-xl text-[14px] font-semibold"
              style={{ background: "#9146FF", color: "#fff" }}
            >+</button>
          </div>
          {customTags.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              {customTags.map((t) => (
                <span key={t.id} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full" style={{ background: `${t.color}22`, color: t.color }}>
                  {t.label}
                  <button onClick={() => removeCategory("tgTags", t.label)} style={{ color: "#8A7BA0" }}>✕</button>
                </span>
              ))}
            </div>
          )}
          <p className="text-[11px]" style={{ color: "#635a75" }}>
            Базовые рубрики удалить нельзя. Пустые базовые скрыты в фильтре — появятся, когда будут посты.
          </p>
        </Card>
      )}

      {/* Лента постов */}
      <div className="flex flex-col gap-3">
        {sorted.map((post) => {
          const tag = tagById(post.tagId);
          const isOpen = expandedPost === post.id;
          return (
            <Card key={post.id} className="p-4 mx-0.5">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                  <EditableTitle
                    value={post.title}
                    onSave={(v) => updateTgPost(post.id, { title: v })}
                    className="text-[16px] font-semibold"
                    style={{ color: "#F5F3F7" }}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={post.tagId || ""}
                      onChange={(e) => updateTgPost(post.id, { tagId: e.target.value })}
                      className="text-[12px] rounded-full px-2.5 py-1 outline-none"
                      style={{
                        background: tag ? `${tag.color}22` : "rgba(255,255,255,0.06)",
                        color: tag ? tag.color : "#8A8296",
                        border: "none",
                        fontWeight: 600,
                      }}
                    >
                      {allTags.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                    </select>
                    <input
                      type="date"
                      value={post.date || ""}
                      onChange={(e) => updateTgPost(post.id, { date: e.target.value })}
                      className="num text-[12px] rounded-lg px-2 py-1 outline-none"
                      style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.06)", color: "#6B6478" }}
                    />
                    <select
                      value={post.status}
                      onChange={(e) => updateTgPost(post.id, { status: e.target.value })}
                      className="text-[11px] rounded-full px-2 py-1 outline-none"
                      style={{
                        background: post.status === "Опубликовано" ? "rgba(61,154,92,0.15)" : "rgba(217,160,59,0.15)",
                        color: post.status === "Опубликовано" ? "#3D9A5C" : "#D9A03B",
                        border: "none",
                      }}
                    >
                      {CONFIG.tgStatuses.map((st) => <option key={st}>{st}</option>)}
                    </select>
                  </div>
                </div>
                <DeleteButton onDelete={() => removeTgPost(post.id)} itemName="этот пост" />
              </div>

              {/* Текст поста — сворачивается */}
              {!isOpen && post.body && (
                <p className="text-[13px] mt-2.5" style={{ color: "#8A8296", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {post.body}
                </p>
              )}

              <button
                onClick={() => setExpandedPost(isOpen ? null : post.id)}
                className="text-[12px] mt-2"
                style={{ color: "#9146FF" }}
              >
                {isOpen ? "Свернуть" : post.body ? "Открыть текст" : "+ Добавить текст"}
              </button>

              {isOpen && (
                <div className="flex flex-col gap-2 mt-2" style={{ animation: "slideUp 0.2s ease" }}>
                  <ResourceNote value={post.body || ""} onSave={(v) => updateTgPost(post.id, { body: v })} />
                  {post.body && (
                    <button
                      onClick={() => navigator.clipboard?.writeText(post.body)}
                      className="text-[12px] px-3 py-2 rounded-xl self-start"
                      style={{ background: "rgba(255,255,255,0.06)", color: "#9146FF" }}
                    >
                      Скопировать текст
                    </button>
                  )}
                </div>
              )}

              {/* Охват — вписываешь потом, когда появится */}
              <div className="flex items-center gap-2 mt-3">
                <span className="text-[12px]" style={{ color: "#6B6478" }}>Охват</span>
                <NumInput
                  value={post.reach ?? 0}
                  placeholder="появится позже"
                  onCommit={(v) => updateTgPost(post.id, { reach: Number(v) || 0 })}
                  className="num text-[15px] rounded-xl outline-none px-3 py-1.5 flex-1"
                  style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
                />
              </div>
            </Card>
          );
        })}
        {sorted.length === 0 && (
          <EmptyState icon="✈" title="Пока нет постов" hint="Вышел пост — жми «+ Пост». Охват впишешь позже, когда наберётся." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   PROJECTS / CLIENTS
   ============================================================ */
function ProjectsTab() {
  const { projects, addProject, updateProject, removeProject } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [showRateCard, setShowRateCard] = useState(false);
  const [view, setView] = useState("current");
  const [form, setForm] = useState({
    client: "", videoTitle: "", contact: "", region: CONFIG.clientRegions[0],
    status: CONFIG.clientStatuses[0], deadline: "", payment: "",
    currency: CONFIG.clientCurrencies[0], footageLink: "",
  });

  const VIEWS = [
    { id: "current", label: "Активные" },
    { id: "unpaid", label: "К оплате" },
    { id: "archive", label: "Архив" },
    { id: "all", label: "Все" },
  ];

  const filtered = projects.filter((p) => {
    if (view === "current") return !p.archived;
    if (view === "unpaid") return !p.paid && !p.archived;
    if (view === "archive") return p.archived;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  // Суммы (как SUM в Notion)
  const totalEarned = projects.filter((p) => p.paid).reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const totalPending = projects.filter((p) => !p.paid && !p.archived).reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const viewSum = sorted.reduce((s, p) => s + (Number(p.payment) || 0), 0);

  const submit = () => {
    if (!form.client.trim()) return;
    addProject({ ...form, payment: Number(form.payment) || 0, paid: false, archived: false, service: form.videoTitle });
    setForm({ client: "", videoTitle: "", contact: "", region: CONFIG.clientRegions[0], status: CONFIG.clientStatuses[0], deadline: "", payment: "", currency: CONFIG.clientCurrencies[0], footageLink: "" });
    setShowForm(false);
  };

  // Сколько дней до дедлайна (Due In в Notion)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end gap-2 px-1">
        <button
          onClick={() => setShowRateCard((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#1B0E2E", color: "#9146FF", border: "1px solid #9146FF" }}
        >
          💰 Rate Card
        </button>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Проект"}
        </button>
      </div>

      {/* Итоги */}
      <div className="grid grid-cols-2 gap-2 px-1">
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#5A5A5F" }}>ЗАРАБОТАНО</div>
          <div className="num text-lg" style={{ color: "#5FA86E" }}>${totalEarned.toLocaleString()}</div>
        </Card>
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#5A5A5F" }}>ЖДЁТ ОПЛАТЫ</div>
          <div className="num text-lg" style={{ color: totalPending > 0 ? "#D9843B" : "#5A5A5F" }}>${totalPending.toLocaleString()}</div>
        </Card>
      </div>

      {showRateCard && (
        <Card className="p-4 mx-1 flex flex-col gap-2">
          <div className="text-sm font-medium mb-1" style={{ color: "#EDEDEF" }}>Твои расценки</div>
          {CONFIG.rateCard.map((r) => (
            <div key={r.id} className="flex justify-between items-center py-1.5 border-b last:border-0" style={{ borderColor: "#3A2459" }}>
              <span className="text-sm" style={{ color: "#EDEDEF" }}>{r.service}</span>
              <span className="text-sm num" style={{ color: "#9146FF" }}>{r.price} {r.currency}</span>
            </div>
          ))}
        </Card>
      )}

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Клиент"
            value={form.client}
            onChange={(e) => setForm({ ...form, client: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Название видео"
            value={form.videoTitle}
            onChange={(e) => setForm({ ...form, videoTitle: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Ссылка на футаж"
            value={form.footageLink}
            onChange={(e) => setForm({ ...form, footageLink: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Контакт"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
            <select
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.clientRegions.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
            <input
              type="number"
              placeholder="Оплата"
              value={form.payment}
              onChange={(e) => setForm({ ...form, payment: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.clientCurrencies.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Views */}
      <div className="flex gap-1 p-1 rounded-xl mx-1" style={{ background: "#1B0E2E", border: "1px solid #3A2459" }}>
        {VIEWS.map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className="flex-1 text-xs py-1.5 rounded-lg"
            style={{
              background: view === v.id ? "#9146FF" : "transparent",
              color: view === v.id ? "#0F0518" : "#8A8A8F",
              fontWeight: view === v.id ? 600 : 500,
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {sorted.map((p) => {
          const days = dueIn(p.deadline);
          const overdue = days !== null && days < 0 && !p.paid;
          return (
            <Card key={p.id} className="p-3" style={p.paid ? { opacity: 0.65 } : {}}>
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <EditableTitle
                    value={p.client}
                    onSave={(v) => updateProject(p.id, { client: v })}
                    className="text-[15px] font-semibold"
                    style={{ color: "#F5F3F7" }}
                    placeholder="Имя клиента"
                  />
                  <EditableTitle
                    value={p.videoTitle || p.service || ""}
                    onSave={(v) => updateProject(p.id, { videoTitle: v })}
                    className="text-[13px]"
                    style={{ color: "#8A8296" }}
                    placeholder="+ название видео"
                  />
                </div>
                <DeleteButton onDelete={() => removeProject(p.id)} itemName="этот проект" />
              </div>

              {/* Цена + валюта + регион — редактируемые */}
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <div className="flex items-center rounded-xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)", background: "#0F0518" }}>
                  <span className="num text-[15px] pl-3" style={{ color: p.paid ? "#3D9A5C" : "#F5F3F7" }}>$</span>
                  <NumInput
                    value={p.payment ?? ""}
                    onCommit={(v) => updateProject(p.id, { payment: v === "" ? 0 : Number(v) })}
                    placeholder="0"
                    className="num text-[15px] outline-none py-1.5 pr-2 pl-0.5"
                    style={{ background: "transparent", border: "none", color: p.paid ? "#3D9A5C" : "#F5F3F7", width: "80px" }}
                  />
                </div>
                <select
                  value={p.currency || CONFIG.clientCurrencies[0]}
                  onChange={(e) => updateProject(p.id, { currency: e.target.value })}
                  className="text-[12px] rounded-xl px-2 py-1.5 outline-none"
                  style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#8A8296" }}
                >
                  {CONFIG.clientCurrencies.map((c) => <option key={c}>{c}</option>)}
                </select>
                <select
                  value={p.region || CONFIG.clientRegions[0]}
                  onChange={(e) => updateProject(p.id, { region: e.target.value })}
                  className="text-[12px] rounded-xl px-2 py-1.5 outline-none"
                  style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#8A8296" }}
                >
                  {CONFIG.clientRegions.map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>

              {/* Дедлайн + футаж — редактируемые */}
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px]" style={{ color: "#635a75" }}>дедлайн</span>
                  <input
                    type="date"
                    value={p.deadline || ""}
                    onChange={(e) => updateProject(p.id, { deadline: e.target.value })}
                    className="text-[12px] rounded-xl px-2 py-1.5 outline-none num"
                    style={{ background: "#0F0518", border: `1px solid ${overdue ? "#D96E6E" : "rgba(255,255,255,0.08)"}`, color: overdue ? "#D96E6E" : "#8A8296" }}
                  />
                </div>
                {p.deadline && !p.paid && (
                  <span className="num text-[11px]" style={{ color: overdue ? "#D96E6E" : "#635a75" }}>
                    {overdue ? `просрочен ${Math.abs(days)}д` : days === 0 ? "сегодня" : `через ${days}д`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="text-[11px] flex-shrink-0" style={{ color: "#635a75" }}>🔗</span>
                <EditableTitle
                  value={p.footageLink || ""}
                  onSave={(v) => updateProject(p.id, { footageLink: v })}
                  className="text-[12px] flex-1 min-w-0"
                  style={{ color: "#9146FF" }}
                  placeholder="+ ссылка на футаж"
                />
                {p.footageLink && (
                  <a href={p.footageLink} target="_blank" rel="noreferrer" className="text-[11px] flex-shrink-0" style={{ color: "#635a75" }}>↗</a>
                )}
              </div>

              <div className="flex gap-1.5 mt-2 overflow-x-auto">
                {CONFIG.clientStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateProject(p.id, { status: s })}
                    className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                    style={{
                      background: p.status === s ? "#9146FF" : "#0F0518",
                      color: p.status === s ? "#fff" : "#8A8296",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => updateProject(p.id, {
                    paid: !p.paid,
                    paidDate: !p.paid ? (p.paidDate || new Date().toISOString().slice(0, 10)) : p.paidDate,
                  })}
                  className="flex-1 text-xs py-1.5 rounded-md font-medium flex items-center justify-center gap-1.5"
                  style={{
                    background: p.paid ? "#5FA86E" : "#0F0518",
                    color: p.paid ? "#0F0518" : "#8A8A8F",
                    border: `1px solid ${p.paid ? "#5FA86E" : "#3A2459"}`,
                  }}
                >
                  {p.paid ? "✓ Оплачено" : "Отметить оплату"}
                </button>
                <button
                  onClick={() => updateProject(p.id, { archived: !p.archived })}
                  className="text-xs px-3 py-1.5 rounded-md"
                  style={{ background: "#0F0518", color: "#5A5A5F", border: "1px solid #3A2459" }}
                >
                  {p.archived ? "↩" : "📦"}
                </button>
              </div>
            </Card>
          );
        })}

        {sorted.length > 0 && (
          <div className="flex justify-between items-center px-2 py-3 mt-1">
            <span className="text-xs" style={{ color: "#5A5A5F" }}>SUM ({sorted.length})</span>
            <span className="num text-sm" style={{ color: "#EDEDEF" }}>${viewSum.toLocaleString()}</span>
          </div>
        )}

        {sorted.length === 0 && (
          <EmptyState icon="💼" title="Пусто" hint="Добавь проект — сумма и дедлайн посчитаются сами." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   OUTREACH — холодные лиды (имя / канал / ниша / email / статус)
   ============================================================ */
function OutreachTab() {
  const { outreach, addOutreach, updateOutreach, removeOutreach, convertToProject, addExistingClient,
          customCategories, addCategory, removeCategory } = useStore();
  const [showNicheManager, setShowNicheManager] = useState(false);
  const [newNiche, setNewNiche] = useState("");
  const customNiches = customCategories.niches || [];
  const allNiches = [...CONFIG.niches, ...customNiches];
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [form, setForm] = useState({ name: "", channel: "", niche: CONFIG.niches[0], email: "", note: "", existingClient: false });

  const filtered = filterStatus === "all" ? outreach : outreach.filter((o) => o.status === filterStatus);

  const stats = CONFIG.outreachStatuses.map((s) => ({
    ...s,
    count: outreach.filter((o) => o.status === s.id).length,
  }));
  const sentCount = outreach.filter((o) => o.status !== "new").length;
  const repliedCount = outreach.filter((o) => o.status === "replied").length;
  const replyRate = sentCount > 0 ? Math.round((repliedCount / sentCount) * 100) : 0;

  const submit = () => {
    if (!form.name.trim()) return;
    const { existingClient, ...leadData } = form;
    if (existingClient) {
      addExistingClient(leadData); // создаёт лид-клиента + проект, связывает их
    } else {
      addOutreach(leadData);
    }
    setForm({ name: "", channel: "", niche: CONFIG.niches[0], email: "", note: "", existingClient: false });
    setShowForm(false);
  };

  const setStatus = (id, statusId) => {
    const patch = { status: statusId };
    // Дата проставляется при первой отправке
    if (statusId === "sent") patch.date = new Date().toISOString().slice(0, 10);
    updateOutreach(id, patch);
  };

  const statusById = (id) => CONFIG.outreachStatuses.find((s) => s.id === id);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end px-1">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Лид"}
        </button>
      </div>

      {/* Воронка */}
      <div className="grid grid-cols-4 gap-2 px-1">
        {stats.map((s) => (
          <Card key={s.id} className="p-3 text-center">
            <div className="num text-lg" style={{ color: s.color }}>{s.count}</div>
            <div className="text-[10px] mt-0.5" style={{ color: "#5A5A5F" }}>{s.label}</div>
          </Card>
        ))}
      </div>

      {sentCount > 0 && (
        <Card className="p-3 mx-1 flex items-center justify-between">
          <span className="text-xs" style={{ color: "#8A8A8F" }}>Конверсия в ответ</span>
          <span className="num text-sm" style={{ color: replyRate >= 10 ? "#5FA86E" : "#8A8A8F" }}>
            {replyRate}% <span style={{ color: "#5A5A5F" }}>({repliedCount}/{sentCount})</span>
          </span>
        </Card>
      )}

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Имя / название канала"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Ссылка на канал"
            value={form.channel}
            onChange={(e) => setForm({ ...form, channel: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.niche}
              onChange={(e) => setForm({ ...form, niche: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {allNiches.map((n) => <option key={n}>{n}</option>)}
            </select>
            <input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>

          {/* Своя ниша */}
          <button
            onClick={() => setShowNicheManager((s) => !s)}
            className="text-[12px] px-3 py-1.5 rounded-full self-start"
            style={{ background: "rgba(255,255,255,0.06)", color: "#9146FF" }}
          >
            {showNicheManager ? "Скрыть ниши" : "+ Своя ниша"}
          </button>
          {showNicheManager && (
            <div className="flex flex-col gap-2 p-3 rounded-xl" style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex gap-2">
                <input
                  placeholder="Например: Медицина, Недвижимость"
                  value={newNiche}
                  onChange={(e) => setNewNiche(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newNiche.trim()) {
                      addCategory("niches", newNiche);
                      setForm((f) => ({ ...f, niche: newNiche.trim() }));
                      setNewNiche("");
                    }
                  }}
                  className="flex-1 px-3 py-2 rounded-lg text-[14px] outline-none"
                  style={{ background: "#17102A", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
                />
                <button
                  onClick={() => {
                    if (!newNiche.trim()) return;
                    addCategory("niches", newNiche);
                    setForm((f) => ({ ...f, niche: newNiche.trim() }));
                    setNewNiche("");
                  }}
                  className="px-4 rounded-lg text-[14px] font-semibold"
                  style={{ background: "#9146FF", color: "#fff" }}
                >+</button>
              </div>
              {customNiches.length > 0 && (
                <div className="flex gap-1.5 flex-wrap">
                  {customNiches.map((n) => (
                    <span key={n} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full" style={{ background: "#9146FF20", color: "#B07FE8" }}>
                      {n}
                      <button onClick={() => removeCategory("niches", n)} style={{ color: "#8A7BA0" }}>✕</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          <input
            placeholder="Заметка (что писал / зацепка)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />

          {/* Существующий клиент — сразу заводит проект */}
          <button
            onClick={() => setForm({ ...form, existingClient: !form.existingClient })}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left"
            style={{
              background: form.existingClient ? "#3D9A5C20" : "#0F0518",
              border: `1px solid ${form.existingClient ? "#3D9A5C" : "rgba(255,255,255,0.08)"}`,
            }}
          >
            <span
              className="rounded-md flex items-center justify-center flex-shrink-0"
              style={{
                width: "20px", height: "20px",
                background: form.existingClient ? "#3D9A5C" : "transparent",
                border: `1.5px solid ${form.existingClient ? "#3D9A5C" : "#6B6478"}`,
                color: "#fff", fontSize: "12px",
              }}
            >
              {form.existingClient ? "✓" : ""}
            </span>
            <div className="flex flex-col">
              <span className="text-[14px]" style={{ color: "#F5F3F7" }}>Это существующий клиент</span>
              <span className="text-[11px]" style={{ color: "#8A8296" }}>сразу создам проект и помечу «клиент»</span>
            </div>
          </button>

          <button
            onClick={submit}
            className="text-[15px] px-4 py-3 rounded-2xl font-semibold"
            style={{ background: form.existingClient ? "#3D9A5C" : "#5FA86E", color: "#fff" }}
          >
            {form.existingClient ? "Добавить клиента + проект" : "Сохранить лид"}
          </button>
        </Card>
      )}

      {/* Фильтр по статусу */}
      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterStatus("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterStatus === "all" ? "#9146FF" : "#3A2459", color: filterStatus === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все ({outreach.length})
        </button>
        {CONFIG.outreachStatuses.map((s) => (
          <button
            key={s.id}
            onClick={() => setFilterStatus(s.id)}
            className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: filterStatus === s.id ? s.color : "#3A2459", color: filterStatus === s.id ? "#0F0518" : "#8A8A8F" }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {filtered.map((o) => {
          const st = statusById(o.status);
          return (
            <Card key={o.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <EditableTitle
                    value={o.name}
                    onSave={(v) => updateOutreach(o.id, { name: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge color={st?.color}>{st?.label}</Badge>
                    <select
                      value={o.niche || CONFIG.niches[0]}
                      onChange={(e) => updateOutreach(o.id, { niche: e.target.value })}
                      className="text-[11px] rounded-full px-2 py-0.5 outline-none"
                      style={{ background: "rgba(255,255,255,0.06)", color: "#8A8296", border: "none" }}
                    >
                      {allNiches.map((n) => <option key={n}>{n}</option>)}
                    </select>
                    <input
                      type="date"
                      value={o.date || ""}
                      onChange={(e) => updateOutreach(o.id, { date: e.target.value })}
                      className="num text-[11px] rounded-lg px-1.5 py-0.5 outline-none"
                      style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.06)", color: "#6B6478" }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <EditableTitle
                      value={o.channel || ""}
                      onSave={(v) => updateOutreach(o.id, { channel: v })}
                      placeholder="+ ссылка на канал"
                      className="text-xs flex-1 min-w-0"
                      style={{ color: "#9146FF" }}
                    />
                    {o.channel && (
                      <a href={o.channel} target="_blank" rel="noreferrer" className="text-[11px] flex-shrink-0" style={{ color: "#635a75" }}>↗</a>
                    )}
                  </div>
                  <EditableTitle
                    value={o.email || ""}
                    onSave={(v) => updateOutreach(o.id, { email: v })}
                    placeholder="+ почта"
                    className="text-xs num"
                    style={{ color: "#8A8296" }}
                  />
                  <EditableTitle
                    value={o.note || ""}
                    onSave={(v) => updateOutreach(o.id, { note: v })}
                    placeholder="+ заметка"
                    className="text-xs"
                    style={{ color: "#8A8296" }}
                  />
                </div>
                <DeleteButton onDelete={() => removeOutreach(o.id)} itemName="этот лид" />
              </div>

              <div className="flex gap-1.5 mt-2 overflow-x-auto">
                {CONFIG.outreachStatuses.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setStatus(o.id, s.id)}
                    className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                    style={{
                      background: o.status === s.id ? s.color : "#0F0518",
                      color: o.status === s.id ? "#0F0518" : "#8A8A8F",
                      border: "1px solid #3A2459",
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {(() => {
                const ids = Array.isArray(o.projectIds) ? o.projectIds : (o.projectId ? [o.projectId] : []);
                const count = ids.length;
                return (
                  <div className="flex flex-col gap-1.5 mt-2">
                    <button
                      onClick={() => convertToProject(o)}
                      className="text-[13px] px-3 py-2 rounded-lg font-medium w-full"
                      style={{ background: "#3D9A5C20", color: "#3D9A5C", border: "1px solid #3D9A5C" }}
                    >
                      {count > 0 ? "+ Ещё проект для клиента" : "→ Создать проект"}
                    </button>
                    {count > 0 && (
                      <div
                        className="text-[12px] px-2 py-1.5 rounded-lg text-center"
                        style={{ background: "#3D9A5C12", color: "#3D9A5C" }}
                      >
                        ✓ Клиент · {count} {count === 1 ? "проект" : "проекта"} создано
                      </div>
                    )}
                  </div>
                );
              })()}
            </Card>
          );
        })}
        {filtered.length === 0 && (
          <EmptyState icon="📮" title="Нет лидов" hint="Заноси каналы, которым пишешь. Статус, ниша, конверсия — всё тут." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   CLIENTS — обёртка: Аутрич + Проекты
   ============================================================ */
function ProjectsClients() {
  const [subTab, setSubTab] = useState("outreach");

  return (
    <div className="flex flex-col gap-4 pb-24">
      <h1 className="text-xl font-semibold px-1" style={{ color: "#EDEDEF" }}>Клиенты</h1>

      <div className="flex gap-1 p-1 rounded-xl mx-1" style={{ background: "#1B0E2E", border: "1px solid #3A2459" }}>
        {[
          { id: "outreach", label: "Аутрич" },
          { id: "projects", label: "Проекты" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className="flex-1 text-sm py-2 rounded-lg"
            style={{
              background: subTab === t.id ? "#9146FF" : "transparent",
              color: subTab === t.id ? "#0F0518" : "#8A8A8F",
              fontWeight: subTab === t.id ? 600 : 500,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "outreach" ? <OutreachTab /> : <ProjectsTab />}
    </div>
  );
}

/* ============================================================
   IDEAS VAULT
   ============================================================ */

/* ============================================================
   TREND RADAR
   ============================================================ */
function TrendRadar() {
  const { trends, addTrend, updateTrend, removeTrend, trendToIdea } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", platform: "", note: "" });

  const submit = () => {
    if (!form.title.trim()) return;
    addTrend(form);
    setForm({ title: "", platform: "", note: "" });
    setShowForm(false);
  };

  const grouped = CONFIG.trendStatuses.map((s) => ({
    status: s,
    items: trends.filter((t) => t.status === s),
  }));

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>
          Trend Radar
        </h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Тренд"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#5A5A5F" }}>
        Замеченные форматы/звуки/тренды — заноси сюда, потом адаптируй под свою категорию.
      </p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Что заметил"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Платформа (TikTok / YouTube / ...)"
            value={form.platform}
            onChange={(e) => setForm({ ...form, platform: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <textarea
            placeholder="Как адаптировать под себя"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            rows={2}
            className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button
            onClick={submit}
            className="text-sm px-3 py-2 rounded-lg font-medium mt-1"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      {grouped.map((g) => (
        <div key={g.status} className="flex flex-col gap-2 px-1">
          <div className="text-xs font-medium" style={{ color: "#8A8A8F" }}>{g.status} ({g.items.length})</div>
          {g.items.map((t) => (
            <Card key={t.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1">
                  <EditableTitle
                    value={t.title}
                    onSave={(v) => updateTrend(t.id, { title: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  {t.platform && <Badge>{t.platform}</Badge>}
                  {t.note && <span className="text-xs mt-1" style={{ color: "#8A8A8F" }}>{t.note}</span>}
                </div>
                <DeleteButton onDelete={() => removeTrend(t.id)} itemName="этот тренд" />
              </div>
              <div className="flex gap-1.5 mt-2">
                {CONFIG.trendStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateTrend(t.id, { status: s })}
                    className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                    style={{
                      background: t.status === s ? "#9146FF" : "#0F0518",
                      color: t.status === s ? "#0F0518" : "#8A8A8F",
                      border: "1px solid #3A2459",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {t.status !== "Использовано" && (
                <div className="mt-2">
                  <LinkAction onClick={() => trendToIdea(t)}>✦ Снять на эту тему → в Идеи</LinkAction>
                </div>
              )}
            </Card>
          ))}
          {g.items.length === 0 && <div className="text-xs px-1" style={{ color: "#3A2459" }}>—</div>}
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   FOOTAGE LIBRARY
   ============================================================ */

/* ============================================================
   COMMENT / DM INSIGHTS
   ============================================================ */

/* ============================================================
   GOALS & REFLECTION
   ============================================================ */
/* ============================================================
   ЦЕЛИ — гибкие, любые. Факт считается из данных или вручную.
   ============================================================ */
/* Начало периода цели: месяц, неделя или всё время */
function goalPeriodStart(period) {
  const now = new Date();
  if (period === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "week") {
    const d = startOfWeek();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  return new Date(2000, 0, 1);
}

function computeGoalActual(goal, ctx) {
  const { content, audience, projects, outreach = [] } = ctx;
  const latest = [...audience].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(-1)[0] || {};

  // Цель может считаться за месяц/неделю, а не за всё время
  const from = goalPeriodStart(goal.period);
  const inPeriod = (dateStr) => {
    if (!goal.period || goal.period === "all") return true;
    if (!dateStr) return false;
    return new Date(dateStr) >= from;
  };
  const pubDate = (c) => c.publishedDate || c.date;
  const publishedIn = (extra = () => true) =>
    content.filter((c) => c.status === "Опубликовано" && extra(c) && inPeriod(pubDate(c)));
  const isLong = (c) => c.format === "long";
  const isShort = (c) => c.format !== "long"; // всё, что не длинное — шортс

  switch (goal.metric) {
    // Подписчики — это всегда текущее значение, период не применяем
    case "tg": return Number(latest.tg) || 0;
    case "ig": return Number(latest.ig) || 0;
    case "tt": return Number(latest.tt) || 0;
    case "yt": return Number(latest.yt) || 0;

    case "videos_published": return publishedIn().length;
    case "shorts_published": return publishedIn(isShort).length;
    case "long_published": return publishedIn(isLong).length;
    case "total_views": return publishedIn().reduce((s, c) => s + (Number(c.views) || 0), 0);

    case "earned":
      return projects
        .filter((p) => p.paid && inPeriod(p.paidDate))
        .reduce((s, p) => s + (Number(p.payment) || 0), 0);
    case "clients":
      return new Set(projects.filter((p) => p.paid && inPeriod(p.paidDate)).map((p) => p.client)).size;

    case "outreach_total": return outreach.filter((o) => o.status !== "new" && inPeriod(o.date)).length;
    case "outreach_clients": return outreach.filter((o) => o.status === "client" && inPeriod(o.date)).length;

    default: return Number(goal.current) || 0; // manual
  }
}

function Goals() {
  const { goals, addGoal, updateGoal, removeGoal, content, audience, projects, outreach } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", metric: "manual", target: "", period: "all" });

  const ctx = { content, audience, projects, outreach };

  const metricMeta = (id) => CONFIG.goalMetrics.find((m) => m.id === id) || CONFIG.goalMetrics[CONFIG.goalMetrics.length - 1];

  const enriched = goals.map((g) => {
    const meta = metricMeta(g.metric);
    const actual = computeGoalActual(g, ctx);
    const target = Number(g.target) || 0;
    const pct = target ? Math.min(100, Math.round((actual / target) * 100)) : 0;
    return { ...g, meta, actual, target, pct, done: target > 0 && actual >= target };
  });

  const submit = () => {
    if (!form.title.trim() || !form.target) return;
    addGoal({ title: form.title, metric: form.metric, target: Number(form.target), period: form.period || "all", current: 0 });
    setForm({ title: "", metric: "manual", target: "", period: "all" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-5 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 style={{ color: "#F5F3F7" }}>Цели</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-[15px] px-4 py-2 rounded-full font-semibold"
          style={{ background: "#9146FF", color: "#fff" }}
        >
          {showForm ? "Закрыть" : "+ Цель"}
        </button>
      </div>

      {showForm && (
        <Card className="p-5 mx-0.5 flex flex-col gap-3.5">
          <input
            autoFocus
            placeholder="Название цели — например, 50 видео на YouTube"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478", letterSpacing: "0.04em" }}>ЧТО СЧИТАЕМ</span>
            <select
              value={form.metric}
              onChange={(e) => setForm({ ...form, metric: e.target.value })}
              className="px-4 py-3 rounded-2xl text-[15px] outline-none"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            >
              {CONFIG.goalMetrics.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478", letterSpacing: "0.04em" }}>ЗА КАКОЙ СРОК</span>
            <div className="flex gap-1.5">
              {[
                { id: "all", label: "Всего" },
                { id: "month", label: "В месяц" },
                { id: "week", label: "В неделю" },
              ].map((p) => {
                const on = (form.period || "all") === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setForm({ ...form, period: p.id })}
                    className="flex-1 text-[13px] py-2.5 rounded-xl"
                    style={{
                      background: on ? "#9146FF" : "#0F0518",
                      color: on ? "#fff" : "#8A8296",
                      border: `1px solid ${on ? "#9146FF" : "rgba(255,255,255,0.08)"}`,
                      fontWeight: on ? 600 : 500,
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] px-1" style={{ color: "#4A4358" }}>
              «В месяц» — счётчик сбрасывается каждый месяц. Для подписчиков срок не важен.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478", letterSpacing: "0.04em" }}>ЦЕЛЬ (ЧИСЛО)</span>
            <NumInput
              placeholder="50"
              value={form.target}
              onCommit={(v) => setForm((f) => ({ ...f, target: v }))}
              className="px-4 py-3 rounded-2xl text-[15px] outline-none num w-full"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            />
          </div>
          <button onClick={submit} className="text-[15px] px-4 py-3 rounded-2xl font-semibold" style={{ background: "#3D9A5C", color: "#fff" }}>
            Создать цель
          </button>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {enriched.map((g) => (
          <Card key={g.id} className="p-5 mx-0.5" style={g.done ? { borderColor: "rgba(61,154,92,0.35)" } : {}}>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {g.done && <span style={{ color: "#3D9A5C", fontSize: "15px" }}>✓</span>}
                  <EditableTitle
                    value={g.title}
                    onSave={(v) => updateGoal(g.id, { title: v })}
                    className="text-[17px] font-semibold"
                    style={{ color: g.done ? "#3D9A5C" : "#F5F3F7" }}
                  />
                </div>
                <span className="text-[12px]" style={{ color: "#6B6478" }}>
                  {g.meta.auto ? `авто · ${g.meta.label}` : "ручной счётчик"}
                  {g.period === "month" ? " · за этот месяц" : g.period === "week" ? " · за эту неделю" : ""}
                </span>
              </div>
              <DeleteButton onDelete={() => removeGoal(g.id)} itemName="эту цель" />
            </div>

            <div className="flex items-baseline gap-2 mb-2.5">
              <span className="num text-[26px]" style={{ color: g.done ? "#3D9A5C" : "#F5F3F7", lineHeight: 1 }}>
                {g.meta.unit === "$" ? "$" : ""}{g.actual.toLocaleString()}
              </span>
              <span className="num text-[15px]" style={{ color: "#6B6478" }}>
                / {g.meta.unit === "$" ? "$" : ""}{g.target.toLocaleString()}
              </span>
              <span className="num text-[13px] ml-auto" style={{ color: g.done ? "#3D9A5C" : "#9146FF" }}>{g.pct}%</span>
            </div>

            <div className="w-full rounded-full overflow-hidden" style={{ height: "8px", background: "rgba(255,255,255,0.06)" }}>
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${g.pct}%`, background: g.done ? "#3D9A5C" : "#9146FF" }} />
            </div>

            {/* Ручной счётчик — плюс/минус и ввод */}
            {!g.meta.auto && (
              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={() => updateGoal(g.id, { current: Math.max(0, (Number(g.current) || 0) - 1) })}
                  className="rounded-full flex items-center justify-center text-lg"
                  style={{ width: "40px", height: "40px", background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
                >−</button>
                <NumInput
                  value={g.current ?? 0}
                  onCommit={(v) => updateGoal(g.id, { current: Number(v) || 0 })}
                  className="num text-center text-[17px] rounded-2xl outline-none flex-1"
                  style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7", height: "40px" }}
                />
                <button
                  onClick={() => updateGoal(g.id, { current: (Number(g.current) || 0) + 1 })}
                  className="rounded-full flex items-center justify-center text-lg"
                  style={{ width: "40px", height: "40px", background: "#9146FF", color: "#fff" }}
                >+</button>
              </div>
            )}
          </Card>
        ))}

        {enriched.length === 0 && (
          <EmptyState icon="◎" title="Пока нет целей" hint="Добавь любую цель: рост подписчиков, число видео, просмотры или свой счётчик." />
        )}
      </div>
    </div>
  );
}

function GoalsReflection() {
  const { reflections, addReflection, removeReflection, content, audience, audienceGoals, setAudienceGoal, contentGoals, setContentGoal, retention, addRetention, removeRetention } = useStore();
  const [note, setNote] = useState("");
  const [showRetentionForm, setShowRetentionForm] = useState(false);
  const [retForm, setRetForm] = useState({ contentTitle: "", reason: "" });

  const published = content.filter((c) => c.status === "Опубликовано").length;
  const latest = audience[audience.length - 1] || { tt: 0, tg: 0, yt: 0, ig: 0 };
  const daysLeft = daysUntil(CONFIG.brand.deadline);

  const submit = () => {
    if (!note.trim()) return;
    addReflection(note);
    setNote("");
  };

  const submitRetention = () => {
    if (!retForm.contentTitle.trim() || !retForm.reason.trim()) return;
    addRetention(retForm);
    setRetForm({ contentTitle: "", reason: "" });
    setShowRetentionForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="px-1">
        <h1 style={{ color: "#F5F3F7" }}>Дневник</h1>
        <p className="text-[15px] mt-1" style={{ color: "#8A8296" }}>Выводы, рефлексия и разборы контента</p>
      </div>

      <Card className="p-4 mx-1 flex flex-col gap-3">
        <div className="text-sm font-medium" style={{ color: "#EDEDEF" }}>Новая заметка</div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Что получилось, что нет, какие выводы..."
          rows={3}
          className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
          style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
        />
        <button
          onClick={submit}
          className="text-sm px-3 py-2 rounded-lg font-medium"
          style={{ background: "#5FA86E", color: "#0F0518" }}
        >
          Сохранить
        </button>
      </Card>

      <div className="flex flex-col gap-2 px-1">
        {reflections.map((r) => (
          <Card key={r.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <p className="text-sm flex-1" style={{ color: "#EDEDEF" }}>{r.note}</p>
              <DeleteButton onDelete={() => removeReflection(r.id)} itemName="эту заметку" />
            </div>
            <span className="text-xs num mt-1 block" style={{ color: "#5A5A5F" }}>{r.date}</span>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between px-1 mt-2">
        <h2 className="text-lg font-semibold" style={{ color: "#EDEDEF" }}>Retention notes</h2>
        <button
          onClick={() => setShowRetentionForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showRetentionForm ? "Закрыть" : "+ Заметка"}
        </button>
      </div>
      <p className="text-xs px-1 -mt-2" style={{ color: "#5A5A5F" }}>Почему видео не сработало — без цифр, просто вывод для следующего раза.</p>

      {showRetentionForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Какое видео"
            value={retForm.contentTitle}
            onChange={(e) => setRetForm({ ...retForm, contentTitle: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <textarea
            placeholder="Почему не сработало (твой вывод)"
            value={retForm.reason}
            onChange={(e) => setRetForm({ ...retForm, reason: e.target.value })}
            rows={2}
            className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button onClick={submitRetention} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex flex-col gap-2 px-1">
        {retention.map((r) => (
          <Card key={r.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1 flex-1">
                <span className="text-sm font-medium" style={{ color: "#EDEDEF" }}>{r.contentTitle}</span>
                <span className="text-xs" style={{ color: "#8A8A8F" }}>{r.reason}</span>
                <span className="text-xs num" style={{ color: "#5A5A5F" }}>{r.date}</span>
              </div>
              <DeleteButton onDelete={() => removeRetention(r.id)} itemName="эту заметку" />
            </div>
          </Card>
        ))}
        {retention.length === 0 && <EmptyState icon="📉" title="Нет заметок" hint="Когда видео не зайдёт — запиши почему. Это твоя база обучения." />}
      </div>
    </div>
  );
}

/* ============================================================
   FINANCES — доходы (из проектов) + расходы + прибыль
   ============================================================ */
/* ============================================================
   BONEPACKS — бизнес цифровых продуктов
   ============================================================ */
function Bonepacks() {
  const {
    packs, addPack, updatePack, removePack,
    packsMeta, setPacksMetaField,
    packsRoadmap, addRoadmapItem, updateRoadmapItem, removeRoadmapItem,
    packsFeedback, addFeedback, removeFeedback,
  } = useStore();
  const [sub, setSub] = useState("overview");

  const totalRevenue = packs.reduce((s, p) => s + (Number(p.revenue) || 0), 0);
  const totalSold = packs.reduce((s, p) => s + (Number(p.sold) || 0), 0);
  const livePacks = packs.filter((p) => p.status === "live").length;

  const subs = [
    { id: "overview", label: "Обзор" },
    { id: "products", label: `Продукты${packs.length ? ` (${packs.length})` : ""}` },
    { id: "sales", label: "Продажи" },
    { id: "feedback", label: `Фидбек${packsFeedback.length ? ` (${packsFeedback.length})` : ""}` },
    { id: "roadmap", label: "Roadmap" },
  ];

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="px-1">
        <h1 style={{ color: "#F5F3F7" }}>Bonepacks</h1>
        <p className="text-[14px] mt-0.5" style={{ color: "#8A8296" }}>
          Цифровые продукты для видеомонтажёров
        </p>
      </div>

      {/* Подвкладки */}
      <div className="flex gap-1.5 px-1 overflow-x-auto tabs-scroll">
        {subs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className="text-[13px] px-3.5 py-1.5 rounded-full whitespace-nowrap"
            style={{
              background: sub === t.id ? "#9146FF" : "rgba(255,255,255,0.06)",
              color: sub === t.id ? "#fff" : "#8A8296",
              fontWeight: sub === t.id ? 600 : 500,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === "overview" && (
        <PacksOverview
          meta={packsMeta}
          setMetaField={setPacksMetaField}
          totalRevenue={totalRevenue}
          packs={packs}
          onGoSub={setSub}
        />
      )}

      {sub === "products" && (
        <PacksProducts packs={packs} addPack={addPack} updatePack={updatePack} removePack={removePack} />
      )}

      {sub === "sales" && (
        <PacksSales packs={packs} totalRevenue={totalRevenue} totalSold={totalSold} meta={packsMeta} />
      )}

      {sub === "feedback" && (
        <PacksFeedback items={packsFeedback} addFeedback={addFeedback} removeFeedback={removeFeedback} />
      )}

      {sub === "roadmap" && (
        <PacksRoadmap
          items={packsRoadmap}
          addItem={addRoadmapItem}
          updateItem={updateRoadmapItem}
          removeItem={removeRoadmapItem}
        />
      )}
    </div>
  );
}

/* Обзор: ключевые цифры проекта */
function PacksOverview({ meta, setMetaField, totalRevenue, packs, onGoSub }) {
  const stats = [
    { key: "waitlist", goalKey: "waitlistGoal", label: "Waitlist", color: "#9146FF" },
    { key: "customers", goalKey: "customersGoal", label: "Клиентов", color: "#3D9A5C" },
  ];
  const revenueGoal = Number(meta.revenueGoal) || 0;
  const revPct = revenueGoal ? Math.min(100, Math.round((totalRevenue / revenueGoal) * 100)) : 0;
  const readyPacks = packs.filter((p) => p.status === "live" || p.status === "ready").length;

  return (
    <div className="flex flex-col gap-3">
      {/* Стадия и фокус */}
      <Card className="p-4 mx-1">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[12px]" style={{ color: "#8A8296" }}>Стадия проекта</span>
          <select
            value={meta.stage}
            onChange={(e) => setMetaField("stage", e.target.value)}
            className="text-[12px] rounded-full px-3 py-1 outline-none"
            style={{ background: "#9146FF22", color: "#B07FE8", border: "none", fontWeight: 600 }}
          >
            {CONFIG.packStages.map((st) => <option key={st}>{st}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[11px]" style={{ color: "#635a75", letterSpacing: "0.06em" }}>СЕЙЧАС В ФОКУСЕ</span>
          <EditableTitle
            value={meta.focus || ""}
            onSave={(v) => setMetaField("focus", v)}
            placeholder="+ над чем работаешь"
            className="text-[16px] font-semibold"
            style={{ color: "#F5F3F7" }}
          />
        </div>
      </Card>

      {/* Метрики */}
      <div className="grid grid-cols-2 gap-2 px-1">
        {stats.map((s) => {
          const val = Number(meta[s.key]) || 0;
          const goal = Number(meta[s.goalKey]) || 0;
          const pct = goal ? Math.min(100, Math.round((val / goal) * 100)) : 0;
          return (
            <Card key={s.key} className="p-4">
              <div className="text-[12px] mb-2" style={{ color: "#8A8296" }}>{s.label}</div>
              <div className="flex items-baseline gap-1.5 mb-2">
                <NumInput
                  value={val}
                  onCommit={(v) => setMetaField(s.key, Number(v) || 0)}
                  className="num text-[22px] rounded-lg outline-none px-1"
                  style={{ background: "transparent", border: "none", color: s.color, width: "56px" }}
                />
                <span className="num text-[13px]" style={{ color: "#6B6478" }}>/ {goal}</span>
              </div>
              <div className="w-full rounded-full overflow-hidden" style={{ height: "5px", background: "rgba(255,255,255,0.06)" }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: s.color }} />
              </div>
            </Card>
          );
        })}

        <Card className="p-4">
          <div className="text-[12px] mb-2" style={{ color: "#8A8296" }}>Revenue</div>
          <div className="flex items-baseline gap-1.5 mb-2">
            <span className="num text-[22px]" style={{ color: "#3D9A5C" }}>${totalRevenue}</span>
            <span className="num text-[13px]" style={{ color: "#6B6478" }}>/ ${revenueGoal}</span>
          </div>
          <div className="w-full rounded-full overflow-hidden" style={{ height: "5px", background: "rgba(255,255,255,0.06)" }}>
            <div className="h-full rounded-full" style={{ width: `${revPct}%`, background: "#3D9A5C" }} />
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-[12px] mb-2" style={{ color: "#8A8296" }}>Продуктов готово</div>
          <div className="num text-[22px]" style={{ color: "#F5F3F7" }}>{readyPacks} <span className="text-[13px]" style={{ color: "#6B6478" }}>/ {packs.length}</span></div>
        </Card>
      </div>

      {/* Что дальше — из чек-листа активного продукта */}
      {(() => {
        const active = packs.find((p) => p.status === "dev") || packs[0];
        if (!active) return null;
        const next = (active.checklist || []).filter((c) => !c.done).slice(0, 3);
        if (next.length === 0) return null;
        return (
          <Card className="p-4 mx-1">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[15px] font-semibold" style={{ color: "#F5F3F7" }}>Что дальше</span>
              <button onClick={() => onGoSub("products")} className="text-[12px]" style={{ color: "#9146FF" }}>Продукт →</button>
            </div>
            <div className="flex flex-col gap-2">
              {next.map((c, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <span className="rounded-md flex-shrink-0" style={{ width: "6px", height: "6px", background: "#9146FF" }} />
                  <span className="text-[13px]" style={{ color: "#C9C2D6" }}>{c.text}</span>
                </div>
              ))}
            </div>
          </Card>
        );
      })()}
    </div>
  );
}

/* Продукты */
function PacksProducts({ packs, addPack, updatePack, removePack }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [expanded, setExpanded] = useState(null);

  const statusById = (id) => CONFIG.packStatuses.find((s) => s.id === id) || CONFIG.packStatuses[0];

  return (
    <div className="flex flex-col gap-3">
      <div className="px-1">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-[13px] px-3.5 py-2 rounded-full font-semibold"
          style={{ background: "#9146FF", color: "#fff" }}
        >
          {showForm ? "Закрыть" : "+ Продукт"}
        </button>
      </div>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            autoFocus
            placeholder="Название продукта"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />
          <button
            onClick={() => { if (name.trim()) { addPack({ name: name.trim() }); setName(""); setShowForm(false); } }}
            className="text-[15px] px-4 py-3 rounded-2xl font-semibold"
            style={{ background: "#3D9A5C", color: "#fff" }}
          >
            Создать
          </button>
        </Card>
      )}

      {packs.map((p) => {
        const st = statusById(p.status);
        const isOpen = expanded === p.id;
        const done = (p.checklist || []).filter((c) => c.done).length;
        const total = (p.checklist || []).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const soldPct = p.goalSold ? Math.min(100, Math.round((p.sold / p.goalSold) * 100)) : 0;

        return (
          <Card key={p.id} className="p-4 mx-1">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <EditableTitle
                  value={p.name}
                  onSave={(v) => updatePack(p.id, { name: v })}
                  className="text-[17px] font-semibold"
                  style={{ color: "#F5F3F7" }}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={p.status}
                    onChange={(e) => updatePack(p.id, { status: e.target.value })}
                    className="text-[11px] rounded-full px-2.5 py-0.5 outline-none"
                    style={{ background: `${st.color}22`, color: st.color, border: "none", fontWeight: 600 }}
                  >
                    {CONFIG.packStatuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                  <div className="flex items-center gap-1">
                    <span className="text-[12px]" style={{ color: "#6B6478" }}>$</span>
                    <NumInput
                      value={p.price ?? 0}
                      onCommit={(v) => updatePack(p.id, { price: Number(v) || 0 })}
                      className="num text-[13px] rounded-lg outline-none px-1.5 py-0.5"
                      style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7", width: "52px" }}
                    />
                  </div>
                  <input
                    type="date"
                    value={p.releaseDate || ""}
                    onChange={(e) => updatePack(p.id, { releaseDate: e.target.value })}
                    className="num text-[11px] rounded-lg px-2 py-0.5 outline-none"
                    style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.06)", color: "#6B6478" }}
                  />
                </div>
              </div>
              <DeleteButton onDelete={() => removePack(p.id)} itemName="этот продукт" />
            </div>

            {/* Готовность и продажи */}
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span style={{ color: "#8A8296" }}>Готовность</span>
                  <span className="num" style={{ color: "#9146FF" }}>{pct}%</span>
                </div>
                <div className="w-full rounded-full overflow-hidden" style={{ height: "5px", background: "rgba(255,255,255,0.06)" }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "#9146FF" }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span style={{ color: "#8A8296" }}>Продано</span>
                  <span className="num" style={{ color: "#3D9A5C" }}>{p.sold} / {p.goalSold}</span>
                </div>
                <div className="w-full rounded-full overflow-hidden" style={{ height: "5px", background: "rgba(255,255,255,0.06)" }}>
                  <div className="h-full rounded-full" style={{ width: `${soldPct}%`, background: "#3D9A5C" }} />
                </div>
              </div>
            </div>

            <button
              onClick={() => setExpanded(isOpen ? null : p.id)}
              className="text-[12px] mt-3"
              style={{ color: "#9146FF" }}
            >
              {isOpen ? "Свернуть" : "Подробнее"}
            </button>

            {isOpen && (
              <div className="flex flex-col gap-4 mt-3" style={{ animation: "slideUp 0.2s ease" }}>
                {/* Чек-лист */}
                <div>
                  <div className="text-[12px] mb-2" style={{ color: "#8A8296" }}>Чек-лист запуска</div>
                  <div className="flex flex-col gap-1.5">
                    {(p.checklist || []).map((c, i) => (
                      <button
                        key={i}
                        onClick={() => updatePack(p.id, {
                          checklist: p.checklist.map((x, j) => (j === i ? { ...x, done: !x.done } : x)),
                        })}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span
                          className="rounded-md flex items-center justify-center flex-shrink-0 text-[10px]"
                          style={{
                            width: "18px", height: "18px",
                            background: c.done ? "#3D9A5C" : "transparent",
                            border: `1.5px solid ${c.done ? "#3D9A5C" : "#4A4358"}`,
                            color: "#fff",
                          }}
                        >{c.done ? "✓" : ""}</span>
                        <span className="text-[13px]" style={{ color: c.done ? "#4A4358" : "#C9C2D6", textDecoration: c.done ? "line-through" : "none" }}>
                          {c.text}
                        </span>
                      </button>
                    ))}
                  </div>
                  <ChecklistAdd onAdd={(text) => updatePack(p.id, { checklist: [...(p.checklist || []), { text, done: false }] })} />
                </div>

                {/* Категории */}
                <div>
                  <div className="text-[12px] mb-2" style={{ color: "#8A8296" }}>Что внутри</div>
                  <div className="flex gap-1.5 flex-wrap">
                    {(p.categories || []).map((c, i) => (
                      <span key={i} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)", color: "#C9C2D6" }}>
                        {c}
                        <button
                          onClick={() => updatePack(p.id, { categories: p.categories.filter((_, j) => j !== i) })}
                          style={{ color: "#6B6478" }}
                        >✕</button>
                      </span>
                    ))}
                  </div>
                  <ChecklistAdd
                    placeholder="+ категория"
                    onAdd={(text) => updatePack(p.id, { categories: [...(p.categories || []), text] })}
                  />
                </div>

                {/* Продажи и версия */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px]" style={{ color: "#635a75" }}>ПРОДАНО</span>
                    <NumInput
                      value={p.sold ?? 0}
                      onCommit={(v) => updatePack(p.id, { sold: Number(v) || 0, revenue: (Number(v) || 0) * (Number(p.price) || 0) })}
                      className="num text-[14px] rounded-lg outline-none px-2 py-1.5"
                      style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px]" style={{ color: "#635a75" }}>ЦЕЛЬ</span>
                    <NumInput
                      value={p.goalSold ?? 0}
                      onCommit={(v) => updatePack(p.id, { goalSold: Number(v) || 0 })}
                      className="num text-[14px] rounded-lg outline-none px-2 py-1.5"
                      style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px]" style={{ color: "#635a75" }}>ВЕРСИЯ</span>
                    <EditableTitle
                      value={p.version || "1.0"}
                      onSave={(v) => updatePack(p.id, { version: v })}
                      className="num text-[14px]"
                      style={{ color: "#F5F3F7" }}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px]" style={{ color: "#635a75" }}>ЗАМЕТКА / ОФФЕР</span>
                  <ResourceNote value={p.note || ""} onSave={(v) => updatePack(p.id, { note: v })} />
                </div>
              </div>
            )}
          </Card>
        );
      })}

      {packs.length === 0 && (
        <EmptyState icon="📦" title="Нет продуктов" hint="Добавь первый продукт — распишешь его по шагам." />
      )}
    </div>
  );
}

/* Поле быстрого добавления в список */
function ChecklistAdd({ onAdd, placeholder = "+ пункт" }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    onAdd(text.trim());
    setText("");
  };
  return (
    <div className="flex gap-2 mt-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
        placeholder={placeholder}
        className="flex-1 px-3 py-2 rounded-lg text-[13px] outline-none"
        style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.06)", color: "#F5F3F7" }}
      />
      <button onClick={submit} className="px-3 rounded-lg text-[13px]" style={{ background: "rgba(145,70,255,0.15)", color: "#9146FF" }}>+</button>
    </div>
  );
}

/* Продажи */
function PacksSales({ packs, totalRevenue, totalSold, meta }) {
  const customers = Number(meta.customers) || 0;
  const aov = totalSold ? Math.round(totalRevenue / totalSold) : 0;
  const waitlist = Number(meta.waitlist) || 0;
  const conversion = waitlist ? Math.round((customers / waitlist) * 100) : 0;
  const maxRev = Math.max(...packs.map((p) => Number(p.revenue) || 0), 1);

  return (
    <div className="flex flex-col gap-3">
      <Card className="p-5 mx-1 text-center">
        <div className="text-[10px] mb-1.5" style={{ color: "#635a75", letterSpacing: "0.1em" }}>REVENUE</div>
        <div className="num" style={{ fontSize: "34px", color: "#3D9A5C", lineHeight: 1 }}>${totalRevenue.toLocaleString()}</div>
      </Card>

      <div className="grid grid-cols-2 gap-2 px-1">
        {[
          { label: "Продано", value: totalSold, color: "#F5F3F7" },
          { label: "Клиентов", value: customers, color: "#F5F3F7" },
          { label: "Средний чек", value: `$${aov}`, color: "#9146FF" },
          { label: "Конверсия", value: `${conversion}%`, color: "#D9A03B" },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <div className="num text-[22px]" style={{ color: s.color, lineHeight: 1 }}>{s.value}</div>
            <div className="text-[12px] mt-1.5" style={{ color: "#8A8296" }}>{s.label}</div>
          </Card>
        ))}
      </div>

      {packs.some((p) => p.revenue > 0) && (
        <Card className="p-4 mx-1">
          <div className="text-[13px] font-medium mb-3" style={{ color: "#F5F3F7" }}>По продуктам</div>
          <div className="flex flex-col gap-2.5">
            {packs.filter((p) => p.revenue > 0).sort((a, b) => b.revenue - a.revenue).map((p) => (
              <div key={p.id} className="flex flex-col gap-1">
                <div className="flex justify-between text-[13px]">
                  <span style={{ color: "#C9C2D6" }}>{p.name} <span style={{ color: "#4A4358" }}>({p.sold})</span></span>
                  <span className="num" style={{ color: "#3D9A5C" }}>${p.revenue}</span>
                </div>
                <div className="w-full rounded-full overflow-hidden" style={{ height: "5px", background: "rgba(255,255,255,0.06)" }}>
                  <div className="h-full rounded-full" style={{ width: `${(p.revenue / maxRev) * 100}%`, background: "#3D9A5C" }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {totalRevenue === 0 && (
        <EmptyState icon="$" title="Продаж пока нет" hint="Впиши продажи в карточке продукта — revenue посчитается сам." />
      )}
    </div>
  );
}

/* Фидбек */
function PacksFeedback({ items, addFeedback, removeFeedback }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ text: "", type: "request", from: "" });

  const typeById = (id) => CONFIG.feedbackTypes.find((t) => t.id === id) || CONFIG.feedbackTypes[0];

  return (
    <div className="flex flex-col gap-3">
      <div className="px-1">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-[13px] px-3.5 py-2 rounded-full font-semibold"
          style={{ background: "#9146FF", color: "#fff" }}
        >
          {showForm ? "Закрыть" : "+ Запись"}
        </button>
      </div>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <textarea
            autoFocus
            placeholder="Что написали — запрос, отзыв, проблема"
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
            rows={3}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />
          <div className="flex gap-1.5 flex-wrap">
            {CONFIG.feedbackTypes.map((t) => {
              const on = form.type === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setForm({ ...form, type: t.id })}
                  className="text-[12px] px-3 py-1.5 rounded-full"
                  style={{
                    background: on ? t.color : "#0F0518",
                    color: on ? "#fff" : "#8A8296",
                    border: `1px solid ${on ? t.color : "rgba(255,255,255,0.08)"}`,
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <input
            placeholder="От кого (необязательно)"
            value={form.from}
            onChange={(e) => setForm({ ...form, from: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[14px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />
          <button
            onClick={() => {
              if (!form.text.trim()) return;
              addFeedback(form);
              setForm({ text: "", type: "request", from: "" });
              setShowForm(false);
            }}
            className="text-[15px] px-4 py-3 rounded-2xl font-semibold"
            style={{ background: "#3D9A5C", color: "#fff" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      {items.map((f) => {
        const t = typeById(f.type);
        return (
          <Card key={f.id} className="p-4 mx-1">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <p className="text-[14px]" style={{ color: "#F5F3F7", lineHeight: 1.5 }}>{f.text}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full" style={{ background: `${t.color}22`, color: t.color, fontWeight: 600 }}>
                    {t.label}
                  </span>
                  {f.from && <span className="text-[12px]" style={{ color: "#8A8296" }}>{f.from}</span>}
                  <span className="num text-[11px]" style={{ color: "#635a75" }}>{f.date}</span>
                </div>
              </div>
              <DeleteButton onDelete={() => removeFeedback(f.id)} itemName="эту запись" />
            </div>
          </Card>
        );
      })}

      {items.length === 0 && (
        <EmptyState icon="💬" title="Пока пусто" hint="Запросы, отзывы и жалобы клиентов — всё сюда." />
      )}
    </div>
  );
}

/* Roadmap — канбан из трёх колонок */
function PacksRoadmap({ items, addItem, updateItem, removeItem }) {
  return (
    <div className="flex flex-col gap-3 px-1">
      {CONFIG.roadmapColumns.map((col) => {
        const colItems = items.filter((i) => i.column === col.id);
        return (
          <Card key={col.id} className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="rounded-full" style={{ width: "8px", height: "8px", background: col.color }} />
              <span className="text-[14px] font-semibold" style={{ color: "#F5F3F7" }}>{col.label}</span>
              <span className="num text-[11px]" style={{ color: "#635a75" }}>{colItems.length}</span>
            </div>

            <div className="flex flex-col gap-1.5">
              {colItems.map((item) => (
                <div key={item.id} className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "#0F0518" }}>
                  <EditableTitle
                    value={item.text}
                    onSave={(v) => updateItem(item.id, { text: v })}
                    className="text-[13px] flex-1 min-w-0"
                    style={{ color: "#C9C2D6" }}
                  />
                  <select
                    value={item.column}
                    onChange={(e) => updateItem(item.id, { column: e.target.value })}
                    className="text-[11px] rounded-lg px-1.5 py-0.5 outline-none"
                    style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.06)", color: "#6B6478" }}
                  >
                    {CONFIG.roadmapColumns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                  <DeleteButton onDelete={() => removeItem(item.id)} itemName="этот пункт" />
                </div>
              ))}
            </div>

            <ChecklistAdd placeholder="+ задача" onAdd={(text) => addItem({ text, column: col.id })} />
          </Card>
        );
      })}
    </div>
  );
}

/* ============================================================
   ИСТОЧНИКИ ДОХОДА — откуда приходят деньги и сколько даёт каждое направление
   ============================================================ */
function IncomeSources({ onGoTab }) {
  const { incomeSources, addIncomeSource, updateIncomeSource, removeIncomeSource, projects } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", type: "products", note: "" });

  const typeById = (id) => CONFIG.incomeTypes.find((t) => t.id === id) || CONFIG.incomeTypes[3];

  // Клиентские источники тянут цифры из проектов автоматически
  const now = new Date();
  const clientTotal = projects.filter((p) => p.paid).reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const clientMonth = projects
    .filter((p) => p.paid && p.paidDate && new Date(p.paidDate) >= new Date(now.getFullYear(), now.getMonth(), 1))
    .reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const clientOrders = projects.filter((p) => p.paid).length;

  const enriched = incomeSources.map((s) => {
    const auto = s.tab === "projects";
    return {
      ...s,
      meta: typeById(s.type),
      totalVal: auto ? clientTotal : Number(s.total) || 0,
      monthVal: auto ? clientMonth : Number(s.monthly) || 0,
      ordersVal: auto ? clientOrders : Number(s.orders) || 0,
      auto,
    };
  });

  const activeList = enriched.filter((s) => s.status === "active");
  const totalIncome = enriched.reduce((sum, s) => sum + s.totalVal, 0);
  const monthIncome = enriched.reduce((sum, s) => sum + s.monthVal, 0);

  const submit = () => {
    if (!form.name.trim()) return;
    addIncomeSource({ name: form.name.trim(), type: form.type, note: form.note });
    setForm({ name: "", type: "products", note: "" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-3 mt-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[15px] font-semibold" style={{ color: "#F5F3F7" }}>Источники дохода</span>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-[13px] px-3.5 py-1.5 rounded-full font-semibold"
          style={{ background: "#9146FF", color: "#fff" }}
        >
          {showForm ? "Закрыть" : "+ Источник"}
        </button>
      </div>

      {/* Общая сводка */}
      <Card className="p-5 mx-1">
        <div className="flex items-end justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] mb-1" style={{ color: "#635a75", letterSpacing: "0.1em" }}>TOTAL INCOME</span>
            <span className="num" style={{ fontSize: "30px", color: "#3D9A5C", lineHeight: 1 }}>
              ${totalIncome.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] mb-1" style={{ color: "#635a75", letterSpacing: "0.1em" }}>В ЭТОМ МЕСЯЦЕ</span>
            <span className="num text-[18px]" style={{ color: "#F5F3F7" }}>${monthIncome.toLocaleString()}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-3 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <span className="text-[12px]" style={{ color: "#8A8296" }}>
            Активных источников: <span className="num" style={{ color: "#F5F3F7" }}>{activeList.length}</span>
          </span>
        </div>
        {/* Вклад каждого источника */}
        {totalIncome > 0 && (
          <div className="flex w-full rounded-full overflow-hidden mt-3" style={{ height: "6px", background: "rgba(255,255,255,0.06)" }}>
            {enriched.filter((s) => s.totalVal > 0).map((s) => (
              <div key={s.id} style={{ width: `${(s.totalVal / totalIncome) * 100}%`, background: s.meta.color }} />
            ))}
          </div>
        )}
      </Card>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            autoFocus
            placeholder="Название источника"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />
          <div className="flex gap-1.5 flex-wrap">
            {CONFIG.incomeTypes.map((t) => {
              const on = form.type === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setForm({ ...form, type: t.id })}
                  className="text-[12px] px-3 py-2 rounded-xl"
                  style={{
                    background: on ? t.color : "#0F0518",
                    color: on ? "#fff" : "#8A8296",
                    border: `1px solid ${on ? t.color : "rgba(255,255,255,0.08)"}`,
                    fontWeight: on ? 600 : 500,
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <input
            placeholder="Описание (необязательно)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />
          <button onClick={submit} className="text-[15px] px-4 py-3 rounded-2xl font-semibold" style={{ background: "#3D9A5C", color: "#fff" }}>
            Добавить источник
          </button>
        </Card>
      )}

      {/* Карточки источников */}
      <div className="flex flex-col gap-2.5 px-1">
        {enriched.map((s) => {
          const inactive = s.status !== "active";
          return (
            <Card key={s.id} className="p-4" style={inactive ? { opacity: 0.5 } : {}}>
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full flex-shrink-0" style={{ width: "8px", height: "8px", background: s.meta.color }} />
                    <EditableTitle
                      value={s.name}
                      onSave={(v) => updateIncomeSource(s.id, { name: v })}
                      className="text-[16px] font-semibold"
                      style={{ color: "#F5F3F7" }}
                    />
                  </div>
                  <select
                    value={s.type}
                    onChange={(e) => updateIncomeSource(s.id, { type: e.target.value })}
                    className="text-[11px] rounded-full px-2 py-0.5 outline-none self-start"
                    style={{ background: `${s.meta.color}22`, color: s.meta.color, border: "none", fontWeight: 600 }}
                  >
                    {CONFIG.incomeTypes.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                  <EditableTitle
                    value={s.note || ""}
                    onSave={(v) => updateIncomeSource(s.id, { note: v })}
                    placeholder="+ описание"
                    className="text-[12px]"
                    style={{ color: "#8A8296" }}
                  />
                </div>
                <DeleteButton onDelete={() => removeIncomeSource(s.id)} itemName="этот источник" />
              </div>

              {/* Цифры */}
              <div className="grid grid-cols-3 gap-2 mt-3">
                <div className="flex flex-col">
                  <span className="text-[10px] mb-1" style={{ color: "#635a75" }}>ВСЕГО</span>
                  {s.auto ? (
                    <span className="num text-[15px]" style={{ color: "#3D9A5C" }}>${s.totalVal.toLocaleString()}</span>
                  ) : (
                    <NumInput
                      value={s.total ?? 0}
                      onCommit={(v) => updateIncomeSource(s.id, { total: Number(v) || 0 })}
                      className="num text-[15px] rounded-lg outline-none px-2 py-1"
                      style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#3D9A5C", width: "100%" }}
                    />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] mb-1" style={{ color: "#635a75" }}>ЗА МЕСЯЦ</span>
                  {s.auto ? (
                    <span className="num text-[15px]" style={{ color: "#F5F3F7" }}>${s.monthVal.toLocaleString()}</span>
                  ) : (
                    <NumInput
                      value={s.monthly ?? 0}
                      onCommit={(v) => updateIncomeSource(s.id, { monthly: Number(v) || 0 })}
                      className="num text-[15px] rounded-lg outline-none px-2 py-1"
                      style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7", width: "100%" }}
                    />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] mb-1" style={{ color: "#635a75" }}>ЗАКАЗОВ</span>
                  {s.auto ? (
                    <span className="num text-[15px]" style={{ color: "#F5F3F7" }}>{s.ordersVal}</span>
                  ) : (
                    <NumInput
                      value={s.orders ?? 0}
                      onCommit={(v) => updateIncomeSource(s.id, { orders: Number(v) || 0 })}
                      className="num text-[15px] rounded-lg outline-none px-2 py-1"
                      style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7", width: "100%" }}
                    />
                  )}
                </div>
              </div>

              {s.auto && (
                <p className="text-[11px] mt-2" style={{ color: "#635a75" }}>
                  Считается автоматически из оплаченных проектов
                </p>
              )}

              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={() => updateIncomeSource(s.id, { status: inactive ? "active" : "inactive" })}
                  className="text-[12px] px-3 py-1.5 rounded-lg"
                  style={{
                    background: inactive ? "rgba(255,255,255,0.06)" : "rgba(61,154,92,0.15)",
                    color: inactive ? "#8A8296" : "#3D9A5C",
                  }}
                >
                  {inactive ? "Inactive" : "Active"}
                </button>
                {s.tab && onGoTab && (
                  <button
                    onClick={() => onGoTab(s.tab)}
                    className="text-[12px] px-3 py-1.5 rounded-lg"
                    style={{ background: "rgba(255,255,255,0.06)", color: "#9146FF" }}
                  >
                    Открыть раздел →
                  </button>
                )}
              </div>
            </Card>
          );
        })}

        {enriched.length === 0 && (
          <EmptyState icon="$" title="Нет источников" hint="Добавь направления, из которых приходят деньги." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   ДОХОДЫ — заработок по проектам, разбивка, динамика
   ============================================================ */
function Finances({ onGoTab }) {
  const { projects } = useStore();
  const [period, setPeriod] = useState("all");

  const paid = projects.filter((p) => p.paid);

  // Фильтр по периоду (по дате оплаты paidDate)
  const now = new Date();
  const inPeriod = (p) => {
    if (period === "all") return true;
    if (!p.paidDate) return false;
    const d = new Date(p.paidDate);
    const diffDays = (now - d) / 86400000;
    if (period === "week") return diffDays <= 7;
    if (period === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (period === "year") return d.getFullYear() === now.getFullYear();
    return true;
  };
  const paidInPeriod = paid.filter(inPeriod);

  const earned = paidInPeriod.reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const pending = projects.filter((p) => !p.paid && !p.archived).reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const avgCheck = paidInPeriod.length ? Math.round(earned / paidInPeriod.length) : 0;

  // Разбивка по клиентам (за период)
  const byClient = useMemo(() => {
    const map = {};
    paidInPeriod.forEach((p) => {
      const key = p.client || "—";
      map[key] = (map[key] || 0) + (Number(p.payment) || 0);
    });
    return Object.entries(map).map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, period]);

  const maxClient = byClient.length ? byClient[0].total : 1;
  const topClient = byClient[0];

  // Помесячная разбивка (по всем оплаченным с датой) — для «лучшего месяца»
  const byMonth = useMemo(() => {
    const map = {};
    paid.forEach((p) => {
      if (!p.paidDate) return;
      const d = new Date(p.paidDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map[key] = (map[key] || 0) + (Number(p.payment) || 0);
    });
    return Object.entries(map).map(([month, total]) => ({ month, total })).sort((a, b) => a.month.localeCompare(b.month));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects]);

  const maxMonth = byMonth.length ? Math.max(...byMonth.map((m) => m.total)) : 1;
  const bestMonth = byMonth.length ? [...byMonth].sort((a, b) => b.total - a.total)[0] : null;
  const monthName = (key) => {
    const names = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
    const [y, m] = key.split("-");
    return `${names[Number(m) - 1]} ${y.slice(2)}`;
  };

  const periods = [
    { id: "week", label: "Неделя" },
    { id: "month", label: "Месяц" },
    { id: "year", label: "Год" },
    { id: "all", label: "Всё время" },
  ];

  return (
    <div className="flex flex-col gap-4 pb-24">
      <h1 style={{ color: "#F5F3F7" }}>Доходы</h1>

      {/* Переключатель периода */}
      <div className="flex gap-1 p-1 rounded-2xl mx-1" style={{ background: "#17102A", border: "1px solid rgba(255,255,255,0.06)" }}>
        {periods.map((pr) => (
          <button
            key={pr.id}
            onClick={() => setPeriod(pr.id)}
            className="flex-1 text-[13px] py-2 rounded-xl"
            style={{
              background: period === pr.id ? "#9146FF" : "transparent",
              color: period === pr.id ? "#fff" : "#8A8296",
              fontWeight: period === pr.id ? 600 : 500,
            }}
          >
            {pr.label}
          </button>
        ))}
      </div>

      {/* Главная цифра */}
      <Card className="p-5 mx-1 text-center">
        <div className="text-[10px] mb-1.5" style={{ color: "#635a75", letterSpacing: "0.1em" }}>
          ЗАРАБОТАНО {period === "all" ? "ВСЕГО" : period === "week" ? "ЗА НЕДЕЛЮ" : period === "month" ? "В ЭТОМ МЕСЯЦЕ" : "В ЭТОМ ГОДУ"}
        </div>
        <div className="num" style={{ fontSize: "38px", color: "#3D9A5C", lineHeight: 1 }}>
          ${earned.toLocaleString()}
        </div>
        {pending > 0 && period === "all" && (
          <div className="text-xs mt-2.5" style={{ color: "#D9A03B" }}>
            + ${pending.toLocaleString()} ждёт оплаты
          </div>
        )}
      </Card>

      <div className="grid grid-cols-3 gap-2 px-1">
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#635a75" }}>ПРОЕКТОВ</div>
          <div className="num text-base" style={{ color: "#F5F3F7" }}>{paidInPeriod.length}</div>
        </Card>
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#635a75" }}>СРЕДНИЙ ЧЕК</div>
          <div className="num text-base" style={{ color: "#F5F3F7" }}>${avgCheck.toLocaleString()}</div>
        </Card>
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#635a75" }}>КЛИЕНТОВ</div>
          <div className="num text-base" style={{ color: "#F5F3F7" }}>{byClient.length}</div>
        </Card>
      </div>

      {/* Заработок по месяцам + лучший месяц */}
      {byMonth.length > 0 && (
        <Card className="p-4 mx-1">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium" style={{ color: "#F5F3F7" }}>Заработок по месяцам</span>
            {bestMonth && (
              <span className="text-[12px]" style={{ color: "#3D9A5C" }}>
                лучший: {monthName(bestMonth.month)} · ${bestMonth.total.toLocaleString()}
              </span>
            )}
          </div>
          <div className="flex items-end gap-1.5" style={{ height: "120px" }}>
            {byMonth.map((m) => {
              const h = Math.max(4, (m.total / maxMonth) * 100);
              const isBest = bestMonth && m.month === bestMonth.month;
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-1.5 justify-end" style={{ height: "100%" }}>
                  <span className="num text-[9px]" style={{ color: isBest ? "#3D9A5C" : "#635a75" }}>${(m.total / 1000).toFixed(m.total >= 1000 ? 1 : 0)}k</span>
                  <div
                    className="w-full rounded-t-md transition-all"
                    style={{ height: `${h}%`, background: isBest ? "#3D9A5C" : "#9146FF", minHeight: "4px" }}
                  />
                  <span className="text-[9px]" style={{ color: "#635a75" }}>{monthName(m.month).split(" ")[0]}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {topClient && (
        <Card className="p-3 mx-1 flex items-center justify-between">
          <span className="text-xs" style={{ color: "#9B93AB" }}>Топ-клиент — {topClient.name}</span>
          <span className="num text-sm" style={{ color: "#9146FF" }}>${topClient.total.toLocaleString()}</span>
        </Card>
      )}

      {/* Разбивка по клиентам */}
      {byClient.length > 0 && (
        <Card className="p-4 mx-1">
          <div className="text-sm font-medium mb-3" style={{ color: "#F5F3F7" }}>Кто сколько принёс</div>
          <div className="flex flex-col gap-2.5">
            {byClient.map((c) => (
              <div key={c.name} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span style={{ color: "#F5F3F7" }}>{c.name}</span>
                  <span className="num" style={{ color: "#9B93AB" }}>${c.total.toLocaleString()}</span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "#2E1B47" }}>
                  <div className="h-full rounded-full" style={{ width: `${(c.total / maxClient) * 100}%`, background: "linear-gradient(90deg, #9146FF, #9146FFCC)" }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <IncomeSources onGoTab={onGoTab} />

      {byClient.length === 0 && (
        <EmptyState icon="💰" title="Пока нет доходов" hint={period === "all" ? "Отметь проекты как оплаченные во вкладке Клиенты." : "За этот период нет оплат. Переключи период или отметь оплату."} />
      )}
    </div>
  );
}

/* ============================================================
   INSPIRATION BANK — референсы с тегами приёмов
   ============================================================ */
function InspirationBank() {
  const { inspiration, addInspiration, updateInspiration, removeInspiration, inspirationToIdea } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterTag, setFilterTag] = useState("all");
  const [form, setForm] = useState({ title: "", link: "", tags: [], note: "" });

  const filtered = filterTag === "all"
    ? inspiration
    : inspiration.filter((i) => (i.tags || []).includes(filterTag));

  const toggleFormTag = (tagId) =>
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tagId) ? f.tags.filter((t) => t !== tagId) : [...f.tags, tagId],
    }));

  const submit = () => {
    if (!form.title.trim()) return;
    addInspiration(form);
    setForm({ title: "", link: "", tags: [], note: "" });
    setShowForm(false);
  };

  const tagById = (id) => CONFIG.inspirationTags.find((t) => t.id === id);

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>Банк вдохновения</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Референс"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#5A5A5F" }}>
        Приёмы, которые хочешь повторить. Ссылку кидай с таймкодом — потом не придётся искать момент.
      </p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Что за приём"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Ссылка (youtu.be/...?t=463)"
            value={form.link}
            onChange={(e) => setForm({ ...form, link: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="flex gap-1.5 flex-wrap">
            {CONFIG.inspirationTags.map((t) => (
              <button
                key={t.id}
                onClick={() => toggleFormTag(t.id)}
                className="text-xs px-2.5 py-1 rounded-full"
                style={{
                  background: form.tags.includes(t.id) ? t.color : "#3A2459",
                  color: form.tags.includes(t.id) ? "#0F0518" : "#8A8A8F",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <input
            placeholder="Заметка (как это сделано)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterTag("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterTag === "all" ? "#9146FF" : "#3A2459", color: filterTag === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все ({inspiration.length})
        </button>
        {CONFIG.inspirationTags.map((t) => {
          const count = inspiration.filter((i) => (i.tags || []).includes(t.id)).length;
          if (count === 0) return null;
          return (
            <button
              key={t.id}
              onClick={() => setFilterTag(t.id)}
              className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
              style={{ background: filterTag === t.id ? t.color : "#3A2459", color: filterTag === t.id ? "#0F0518" : "#8A8A8F" }}
            >
              {t.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 px-1">
        {filtered.map((i) => (
          <Card key={i.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <EditableTitle
                  value={i.title}
                  onSave={(v) => updateInspiration(i.id, { title: v })}
                  className="text-sm font-medium"
                  style={{ color: "#EDEDEF" }}
                />
                <div className="flex gap-1.5 flex-wrap">
                  {(i.tags || []).map((tid) => {
                    const t = tagById(tid);
                    return t ? <Badge key={tid} color={t.color}>{t.label}</Badge> : null;
                  })}
                </div>
                {i.note && <span className="text-xs" style={{ color: "#8A8A8F" }}>{i.note}</span>}
                {i.link && (
                  <a href={i.link} target="_blank" rel="noreferrer" className="text-xs truncate" style={{ color: "#9146FF" }}>
                    {i.link.replace(/^https?:\/\//, "")}
                  </a>
                )}
              </div>
              <DeleteButton onDelete={() => removeInspiration(i.id)} itemName="этот референс" />
            </div>
            <div className="mt-2.5">
              <LinkAction onClick={() => inspirationToIdea(i)}>✦ Хочу применить → в Идеи</LinkAction>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState icon="✨" title="Пусто" hint="Увидел крутой приём — закинь сюда с таймкодом и тегом." />
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   NOTES — учебные заметки, конспекты
   ============================================================ */

/* ============================================================
   RESOURCES — софт, плагины, книги, footage
   ============================================================ */
function Resources() {
  const { resources, addResource, updateResource, removeResource, customCategories, addCategory, removeCategory } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState("all");
  const [filterGroup, setFilterGroup] = useState("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [collapsedGroups, setCollapsedGroups] = useState([]);
  const [newCat, setNewCat] = useState("");
  const [showCatManager, setShowCatManager] = useState(false);

  const customTypes = customCategories.resourceTypes || [];
  const allTypes = [...CONFIG.resourceTypes, ...customTypes];
  const groupTypes = filterGroup === "custom"
    ? customTypes
    : (CONFIG.resourceGroups.find((g) => g.name === filterGroup)?.types || []);

  const [form, setForm] = useState({ name: "", type: CONFIG.resourceTypes[0], link: "", note: "" });
  const [suggested, setSuggested] = useState(null);

  // Поиск по названию и тексту + фильтр по категории
  const filtered = resources.filter((r) => {
    const inGroup = filterGroup === "all" ? true : groupTypes.includes(r.type);
    const okType = filterType === "all" ? inGroup : r.type === filterType;
    if (!okType) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (r.name || "").toLowerCase().includes(q) || (r.note || "").toLowerCase().includes(q);
  });

  // Группируем по категориям — так проще возвращаться к материалам
  const grouped = useMemo(() => {
    const map = {};
    filtered.forEach((r) => {
      const key = r.type || "Другое";
      (map[key] = map[key] || []).push(r);
    });
    return Object.entries(map).sort((a, b) => b[1].length - a[1].length);
  }, [filtered]);

  // При вводе текста подсказываем категорию
  const onNoteChange = (value) => {
    setForm((f) => ({ ...f, note: value }));
    const guess = guessCategory(value);
    setSuggested(guess && guess !== form.type ? guess : null);
  };

  const applySuggestion = () => {
    if (!suggested) return;
    // Если такой категории ещё нет — заводим её автоматически
    if (!allTypes.includes(suggested)) addCategory("resourceTypes", suggested);
    setForm((f) => ({ ...f, type: suggested }));
    setSuggested(null);
  };

  const submit = () => {
    if (!form.name.trim() && !form.note.trim()) return;
    // Название не обязательно — берём первую строку конспекта
    const name = form.name.trim() || form.note.trim().split("\n")[0].slice(0, 60);
    addResource({ ...form, name });
    setForm({ name: "", type: CONFIG.resourceTypes[0], link: "", note: "" });
    setSuggested(null);
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 style={{ color: "#F5F3F7" }}>Ресурсы</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-[15px] px-4 py-2 rounded-full font-semibold"
          style={{ background: "#9146FF", color: "#fff" }}
        >
          {showForm ? "Закрыть" : "+ Ресурс"}
        </button>
      </div>

      {/* Поиск */}
      <div className="px-1">
        <input
          placeholder="Поиск по названию и тексту…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full px-4 py-3 rounded-2xl text-[15px] outline-none"
          style={{ background: "#17102A", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
        />
        {query && (
          <div className="text-[12px] mt-1.5 px-1" style={{ color: "#8A8296" }}>
            найдено: <span className="num">{filtered.length}</span>
            <button onClick={() => setQuery("")} className="ml-2" style={{ color: "#9146FF" }}>сбросить</button>
          </div>
        )}
      </div>

      {showForm && (
        <Card className="p-5 mx-0.5 flex flex-col gap-3">
          <textarea
            autoFocus
            placeholder="Вставь конспект или заметку — категорию подскажу сам"
            value={form.note}
            onChange={(e) => onNoteChange(e.target.value)}
            rows={5}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7", lineHeight: 1.6 }}
          />

          {/* Подсказка категории */}
          {suggested && (
            <button
              onClick={applySuggestion}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-left"
              style={{ background: "#9146FF18", border: "1px solid #9146FF55" }}
            >
              <span style={{ fontSize: "15px" }}>✨</span>
              <span className="text-[13px] flex-1" style={{ color: "#C9C2D6" }}>
                Похоже на <span style={{ color: "#B07FE8", fontWeight: 600 }}>{suggested}</span> — поставить?
              </span>
              <span className="text-[12px]" style={{ color: "#9146FF" }}>Да</span>
            </button>
          )}

          <input
            placeholder="Название (можно не писать — возьму первую строку)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] px-1" style={{ color: "#6B6478", letterSpacing: "0.04em" }}>КАТЕГОРИЯ</span>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="px-4 py-3 rounded-2xl text-[15px] outline-none"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            >
              {allTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          <input
            placeholder="Ссылка (необязательно)"
            value={form.link}
            onChange={(e) => setForm({ ...form, link: e.target.value })}
            className="px-4 py-3 rounded-2xl text-[15px] outline-none"
            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
          />

          <button onClick={submit} className="text-[15px] px-4 py-3 rounded-2xl font-semibold" style={{ background: "#3D9A5C", color: "#fff" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Фильтр: сначала группы, потом категории внутри */}
      <div className="flex flex-col gap-2 px-1">
        <div className="flex gap-2 overflow-x-auto tabs-scroll">
          <button
            onClick={() => { setFilterGroup("all"); setFilterType("all"); }}
            className="text-[13px] px-3.5 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: filterGroup === "all" ? "#9146FF" : "rgba(255,255,255,0.06)", color: filterGroup === "all" ? "#fff" : "#8A8296", fontWeight: filterGroup === "all" ? 600 : 500 }}
          >
            Всё ({resources.length})
          </button>
          {CONFIG.resourceGroups.map((g) => {
            const cnt = resources.filter((r) => g.types.includes(r.type)).length;
            return (
              <button
                key={g.name}
                onClick={() => { setFilterGroup(g.name); setFilterType("all"); }}
                className="text-[13px] px-3.5 py-1.5 rounded-full whitespace-nowrap"
                style={{ background: filterGroup === g.name ? "#9146FF" : "rgba(255,255,255,0.06)", color: filterGroup === g.name ? "#fff" : "#8A8296", fontWeight: filterGroup === g.name ? 600 : 500 }}
              >
                {g.name} ({cnt})
              </button>
            );
          })}
          {customTypes.length > 0 && (
            <button
              onClick={() => { setFilterGroup("custom"); setFilterType("all"); }}
              className="text-[13px] px-3.5 py-1.5 rounded-full whitespace-nowrap"
              style={{ background: filterGroup === "custom" ? "#9146FF" : "rgba(255,255,255,0.06)", color: filterGroup === "custom" ? "#fff" : "#8A8296" }}
            >
              Мои ({resources.filter((r) => customTypes.includes(r.type)).length})
            </button>
          )}
          <button
            onClick={() => setShowCatManager((s) => !s)}
            className="text-[13px] px-3 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: "transparent", color: "#9146FF", border: "1px dashed #9146FF55" }}
          >
            ⚙
          </button>
        </div>

        {/* Категории внутри выбранной группы */}
        {filterGroup !== "all" && (
          <div className="flex gap-1.5 overflow-x-auto tabs-scroll">
            <button
              onClick={() => setFilterType("all")}
              className="text-[12px] px-3 py-1 rounded-full whitespace-nowrap"
              style={{ background: filterType === "all" ? "rgba(145,70,255,0.25)" : "transparent", color: filterType === "all" ? "#B07FE8" : "#6B6478", border: "1px solid rgba(255,255,255,0.06)" }}
            >
              все
            </button>
            {groupTypes.map((t) => {
              const cnt = resources.filter((r) => r.type === t).length;
              return (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className="text-[12px] px-3 py-1 rounded-full whitespace-nowrap"
                  style={{
                    background: filterType === t ? "rgba(145,70,255,0.25)" : "transparent",
                    color: filterType === t ? "#B07FE8" : cnt ? "#8A8296" : "#4A4358",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  {t}{cnt ? ` (${cnt})` : ""}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Менеджер категорий */}
      {showCatManager && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <span className="text-[13px] font-medium" style={{ color: "#F5F3F7" }}>Свои категории</span>
          <div className="flex gap-2">
            <input
              placeholder="Например: LUTs, Пресеты, Музыка"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { addCategory("resourceTypes", newCat); setNewCat(""); } }}
              className="flex-1 px-3 py-2.5 rounded-xl text-[14px] outline-none"
              style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            />
            <button
              onClick={() => { addCategory("resourceTypes", newCat); setNewCat(""); }}
              className="px-4 rounded-xl text-[14px] font-semibold"
              style={{ background: "#9146FF", color: "#fff" }}
            >+</button>
          </div>
          {customTypes.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              {customTypes.map((c) => (
                <span key={c} className="flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full" style={{ background: "#9146FF20", color: "#B07FE8" }}>
                  {c}
                  <button onClick={() => removeCategory("resourceTypes", c)} style={{ color: "#8A7BA0" }}>✕</button>
                </span>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Плотный список: одна карточка на категорию, внутри строки */}
      <div className="flex flex-col gap-2.5 px-1">
        {grouped.map(([category, items]) => {
          const collapsed = collapsedGroups.includes(category);
          return (
            <Card key={category} className="overflow-hidden">
              <button
                onClick={() => setCollapsedGroups((prev) =>
                  prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
                )}
                className="flex items-center gap-2 w-full px-3.5 py-2.5"
                style={{ background: "rgba(255,255,255,0.02)" }}
              >
                <span className="text-[13px] font-semibold flex-1 text-left" style={{ color: "#C9C2D6" }}>{category}</span>
                <span className="num text-[11px]" style={{ color: "#635a75" }}>{items.length}</span>
                <span className="text-[10px]" style={{ color: "#635a75", transform: collapsed ? "rotate(-90deg)" : "none", transition: "transform 0.2s" }}>▾</span>
              </button>

              {!collapsed && items.map((r) => {
                const isOpen = expanded === r.id;
                return (
                  <div key={r.id} style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                    <div className="flex items-center gap-1.5 pl-3.5 pr-2 py-2">
                      <button
                        onClick={() => setExpanded(isOpen ? null : r.id)}
                        className="flex-1 text-left min-w-0 flex items-center gap-2"
                      >
                        <span className="text-[13px] truncate" style={{ color: isOpen ? "#B07FE8" : "#E8E4EE" }}>{r.name}</span>
                        {r.link && <span className="text-[10px] flex-shrink-0" style={{ color: "#4A4358" }}>🔗</span>}
                      </button>
                      <span
                        className="text-[10px] flex-shrink-0 px-1"
                        style={{ color: "#4A4358", transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}
                      >▾</span>
                      <DeleteButton onDelete={() => removeResource(r.id)} itemName="этот ресурс" />
                    </div>

                    {isOpen && (
                      <div className="px-3.5 pb-3.5 flex flex-col gap-2.5" style={{ animation: "slideUp 0.2s ease" }}>
                        <EditableTitle
                          value={r.name}
                          onSave={(v) => updateResource(r.id, { name: v })}
                          className="text-[14px] font-semibold"
                          style={{ color: "#F5F3F7" }}
                        />
                        <ResourceNote value={r.note || ""} onSave={(v) => updateResource(r.id, { note: v })} />
                        <div className="flex items-center gap-2 flex-wrap">
                          <select
                            value={r.type}
                            onChange={(e) => updateResource(r.id, { type: e.target.value })}
                            className="text-[12px] rounded-lg px-2.5 py-1.5 outline-none"
                            style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#8A8296" }}
                          >
                            {allTypes.map((t) => <option key={t}>{t}</option>)}
                          </select>
                          <EditableTitle
                            value={r.link || ""}
                            onSave={(v) => updateResource(r.id, { link: v })}
                            placeholder="+ ссылка"
                            className="text-[12px] flex-1 min-w-0"
                            style={{ color: "#9146FF" }}
                          />
                          {r.link && (
                            <a href={r.link} target="_blank" rel="noreferrer" className="text-[11px]" style={{ color: "#635a75" }}>↗</a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <EmptyState
            icon="🧰"
            title={query ? "Ничего не нашлось" : "Пусто"}
            hint={query ? "Попробуй другое слово или сбрось поиск." : "Вставь конспект — категорию подскажу автоматически."}
          />
        )}
      </div>
    </div>
  );
}

/* Многострочная заметка ресурса с локальным состоянием */
function ResourceNote({ value, onSave }) {
  const [draft, setDraft] = useState(value);
  const timer = useRef(null);
  const dirty = useRef(false);

  useEffect(() => { if (!dirty.current) setDraft(value); }, [value]);

  const handle = (v) => {
    setDraft(v);
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { onSave(v); dirty.current = false; }, 500);
  };

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <textarea
      value={draft}
      onChange={(e) => handle(e.target.value)}
      onBlur={() => { if (dirty.current) { onSave(draft); dirty.current = false; } }}
      placeholder="Текст конспекта"
      rows={6}
      className="px-3 py-2.5 rounded-xl text-[13px] outline-none w-full"
      style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#C9C2D6", lineHeight: 1.6, resize: "vertical" }}
    />
  );
}

/* ============================================================
   BRAND BANK
   ============================================================ */
function ColorSwatch({ color }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(color.hex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button onClick={copy} className="flex items-center gap-3 p-3 rounded-xl w-full text-left" style={{ background: "#0F0518", border: "1px solid #3A2459" }}>
      <div className="w-10 h-10 rounded-lg flex-shrink-0" style={{ background: color.hex, border: "1px solid #3A2459" }} />
      <div className="flex flex-col flex-1">
        <span className="text-sm font-medium" style={{ color: "#EDEDEF" }}>{color.name}</span>
        <span className="text-xs num" style={{ color: "#8A8A8F" }}>{color.hex} · {color.pantone}</span>
      </div>
      <span className="text-xs" style={{ color: copied ? "#5FA86E" : "#5A5A5F" }}>{copied ? "✓" : "copy"}</span>
    </button>
  );
}

/* ============================================================
   АПГРЕЙДЫ — идеи по улучшению самого приложения
   ============================================================ */
/* ============================================================
   ГАЙД — как пользоваться приложением
   ============================================================ */
/* Короткая шпаргалка. Без простыней — только то, что реально нужно помнить. */
const GUIDE_ROWS = [
  { k: "Идея пришла", v: "Контент → «💡 Идея». Дату можно не ставить" },
  { k: "Пора снимать", v: "У идеи поставь дату — уйдёт в план" },
  { k: "Написать сценарий", v: "В карточке «✍ сценарий» — блоки и раскадровка" },
  { k: "Видео вышло", v: "Статус «Опубликовано» → дата встанет сама, впиши просмотры" },
  { k: "Вышел пост в TG", v: "Telegram → «+ Пост». Охват впишешь позже" },
  { k: "Написал лиду", v: "Клиенты → Аутрич. Ответили — жми «Создать проект»" },
  { k: "Деньги пришли", v: "В проекте «Отметить оплату» — попадёт в Доходы" },
  { k: "Увидел приём", v: "Вдохновение → потом «Хочу применить»" },
  { k: "Данные в облаке", v: "Точка внизу меню зелёная — всё сохраняется" },
  { k: "Бэкап", v: "Раз в неделю: Brand Bank → «Скачать бэкап»" },
];

function Guide() {
  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="px-1">
        <h1 style={{ color: "#F5F3F7" }}>Шпаргалка</h1>
      </div>

      <Card className="p-1 mx-1">
        {GUIDE_ROWS.map((r, i) => (
          <div
            key={r.k}
            className="flex items-start gap-3 px-3 py-3"
            style={{ borderBottom: i < GUIDE_ROWS.length - 1 ? "1px solid rgba(255,255,255,0.05)" : "none" }}
          >
            <span className="text-[13px] flex-shrink-0" style={{ color: "#B07FE8", width: "42%", fontWeight: 500 }}>{r.k}</span>
            <span className="text-[13px] flex-1" style={{ color: "#8A8296", lineHeight: 1.45 }}>{r.v}</span>
          </div>
        ))}
      </Card>

      <p className="text-[12px] px-3" style={{ color: "#635a75", lineHeight: 1.5 }}>
        Главное: не держи в голове. Записал — приложение проведёт дальше по цепочке.
      </p>
    </div>
  );
}

function Upgrades() {
  const { upgrades, addUpgrade, updateUpgrade, removeUpgrade } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("open");
  const [form, setForm] = useState({ title: "", note: "", priority: "want" });

  const prioById = (id) => CONFIG.upgradePriorities.find((p) => p.id === id);

  const filtered = upgrades.filter((u) => {
    if (filter === "open") return u.status !== "Готово";
    if (filter === "done") return u.status === "Готово";
    return true;
  });

  // Сортировка: сначала по важности, потом новые
  const order = { must: 0, want: 1, maybe: 2 };
  const sorted = [...filtered].sort((a, b) => {
    const d = (order[a.priority] ?? 9) - (order[b.priority] ?? 9);
    return d !== 0 ? d : new Date(b.date) - new Date(a.date);
  });

  const openCount = upgrades.filter((u) => u.status !== "Готово").length;
  const doneCount = upgrades.filter((u) => u.status === "Готово").length;

  const submit = () => {
    if (!form.title.trim()) return;
    addUpgrade(form);
    setForm({ title: "", note: "", priority: "want" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 style={{ color: "#F0EEF5" }}>Апгрейды</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Идея"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#635a75" }}>
        Что доработать в самом приложении. Записывай сразу, как заметил — потом соберём в задачу.
      </p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Что улучшить"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />
          <textarea
            placeholder="Зачем это нужно / как должно работать"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            rows={2}
            className="px-3 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5", lineHeight: 1.5 }}
          />
          <div className="flex gap-1.5">
            {CONFIG.upgradePriorities.map((p) => (
              <button
                key={p.id}
                onClick={() => setForm({ ...form, priority: p.id })}
                className="flex-1 text-xs py-2 rounded-lg font-medium"
                style={{
                  background: form.priority === p.id ? p.color : "#0F0518",
                  color: form.priority === p.id ? "#0F0518" : "#9B93AB",
                  border: `1px solid ${form.priority === p.id ? p.color : "#2E1B47"}`,
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button onClick={submit} className="text-sm px-3 py-2.5 rounded-xl font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Фильтр */}
      <div className="flex gap-1 p-1 rounded-xl mx-1" style={{ background: "#17092A", border: "1px solid #2E1B47" }}>
        {[
          { id: "open", label: `Активные (${openCount})` },
          { id: "done", label: `Готово (${doneCount})` },
          { id: "all", label: "Все" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className="flex-1 text-xs py-2 rounded-lg"
            style={{
              background: filter === f.id ? "#9146FF" : "transparent",
              color: filter === f.id ? "#0F0518" : "#9B93AB",
              fontWeight: filter === f.id ? 600 : 500,
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {sorted.map((u) => {
          const prio = prioById(u.priority);
          const done = u.status === "Готово";
          return (
            <Card key={u.id} className="p-3" style={done ? { opacity: 0.55 } : {}}>
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <EditableTitle
                    value={u.title}
                    onSave={(v) => updateUpgrade(u.id, { title: v })}
                    className="text-sm font-medium"
                    style={{ color: "#F0EEF5", textDecoration: done ? "line-through" : "none" }}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    {prio && <Badge color={prio.color} bg={`${prio.color}22`}>{prio.label}</Badge>}
                    <span className="num text-xs" style={{ color: "#635a75" }}>{u.date}</span>
                  </div>
                  {u.note && <span className="text-xs mt-0.5" style={{ color: "#9B93AB", lineHeight: 1.5 }}>{u.note}</span>}
                </div>
                <DeleteButton onDelete={() => removeUpgrade(u.id)} itemName="эту идею" />
              </div>

              <div className="flex gap-1.5 mt-2.5">
                {CONFIG.upgradeStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateUpgrade(u.id, { status: s })}
                    className="flex-1 text-xs py-1.5 rounded-lg"
                    style={{
                      background: u.status === s ? (s === "Готово" ? "#5FA86E" : "#9146FF") : "#0F0518",
                      color: u.status === s ? "#0F0518" : "#9B93AB",
                      border: "1px solid #2E1B47",
                      fontWeight: u.status === s ? 600 : 450,
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Card>
          );
        })}
        {sorted.length === 0 && (
          <EmptyState icon="🛠" title="Пока пусто" hint="Заметил, чего не хватает в приложении — запиши сюда, пока не забыл." />
        )}
      </div>
    </div>
  );
}

/* Редактор категорий контента: название, описание, целевая доля */
function PillarEditor() {
  const { pillarOverrides, setPillarOverride } = useStore();
  const [open, setOpen] = useState(false);
  const pillars = CONFIG.pillars.map((p) => ({ ...p, ...(pillarOverrides[p.id] || {}) }));
  const totalTarget = pillars.reduce((s, p) => s + (Number(p.target) || 0), 0);

  return (
    <Card className="p-4 mx-1">
      <button onClick={() => setOpen((s) => !s)} className="flex items-center justify-between w-full">
        <span className="text-sm font-medium" style={{ color: "#F5F3F7" }}>Категории контента</span>
        <span className="text-[11px]" style={{ color: "#635a75", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</span>
      </button>

      {!open && (
        <p className="text-[12px] mt-1.5" style={{ color: "#8A8296" }}>
          {pillars.map((p) => p.name).join(" · ")}
        </p>
      )}

      {open && (
        <div className="flex flex-col gap-4 mt-4" style={{ animation: "slideUp 0.2s ease" }}>
          <p className="text-[12px]" style={{ color: "#635a75", lineHeight: 1.5 }}>
            Это направления твоего контента. Доля — сколько процентов роликов должно быть в каждом,
            чтобы канал не перекосило в одну тему.
          </p>

          {pillars.map((p) => (
            <div key={p.id} className="flex flex-col gap-2 pb-4 border-b last:border-0 last:pb-0" style={{ borderColor: "#2E1B47" }}>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full flex-shrink-0" style={{ width: "10px", height: "10px", background: p.color }} />
                <EditableTitle
                  value={p.name}
                  onSave={(v) => setPillarOverride(p.id, { name: v })}
                  className="text-[15px] font-medium flex-1"
                  style={{ color: "#F5F3F7" }}
                />
                <div className="flex items-center gap-1 flex-shrink-0">
                  <NumInput
                    value={p.target ?? ""}
                    onCommit={(v) => setPillarOverride(p.id, { target: Number(v) || 0 })}
                    className="num text-[14px] text-right rounded-lg outline-none"
                    style={{ background: "#0F0518", border: "1px solid rgba(255,255,255,0.08)", color: "#F5F3F7", width: "50px", padding: "4px 6px" }}
                  />
                  <span className="text-[13px]" style={{ color: "#635a75" }}>%</span>
                </div>
              </div>
              <EditableTitle
                value={p.desc || ""}
                onSave={(v) => setPillarOverride(p.id, { desc: v })}
                placeholder="+ описание: что сюда относится"
                className="text-[12px]"
                style={{ color: "#8A8296" }}
              />
            </div>
          ))}

          <div className="flex items-center justify-between">
            <span className="text-[12px]" style={{ color: "#635a75" }}>Сумма долей</span>
            <span className="num text-[14px]" style={{ color: totalTarget === 100 ? "#3D9A5C" : "#D9A03B" }}>
              {totalTarget}%{totalTarget !== 100 ? " — должно быть 100" : ""}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}

function BrandBank() {
  return (
    <div className="flex flex-col gap-5 pb-24">
      <div className="px-1">
        <h1 style={{ color: "#F0EEF5" }}>Brand Bank</h1>
        <p className="text-sm mt-1" style={{ color: "#9B93AB" }}>Все активы bone.aep в одном месте</p>
      </div>

      {/* Logo */}
      <Card className="p-8 mx-1 flex flex-col items-center gap-4">
        <BoneLogo height={40} showTagline />
        <a href={`https://${CONFIG.website}`} target="_blank" rel="noreferrer" className="text-xs num mt-1" style={{ color: "#9146FF" }}>
          {CONFIG.website}
        </a>
      </Card>

      {/* Категории контента — можно переименовать и задать доли */}
      <PillarEditor />

      {/* Правила логотипа */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#F0EEF5" }}>Правила логотипа</div>
        <div className="flex flex-col gap-2">
          {CONFIG.logoRules.map((rule, i) => (
            <div key={i} className="flex gap-2.5 items-start">
              <span className="num text-xs flex-shrink-0 mt-0.5" style={{ color: "#9146FF" }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="text-xs" style={{ color: "#9B93AB", lineHeight: 1.55 }}>{rule}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Social links */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#EDEDEF" }}>Соцсети</div>
        <div className="flex flex-col gap-2">
          {CONFIG.social.map((s) => (
            <a
              key={s.id}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between py-2 px-1 border-b last:border-0"
              style={{ borderColor: "#3A2459" }}
            >
              <span className="text-sm" style={{ color: "#EDEDEF" }}>{s.label}</span>
              <span className="text-xs num" style={{ color: "#9146FF" }}>{s.handle}</span>
            </a>
          ))}
        </div>
      </Card>

      {/* Primary colors */}
      <div className="px-1">
        <div className="text-sm font-medium mb-2" style={{ color: "#EDEDEF" }}>Основные цвета</div>
        <div className="flex flex-col gap-2">
          {CONFIG.brandColors.primary.map((c) => <ColorSwatch key={c.hex} color={c} />)}
        </div>
      </div>

      {/* Secondary colors */}
      <div className="px-1">
        <div className="text-sm font-medium mb-2" style={{ color: "#EDEDEF" }}>Дополняющие цвета</div>
        <div className="flex flex-col gap-2">
          {CONFIG.brandColors.secondary.map((c) => <ColorSwatch key={c.hex} color={c} />)}
        </div>
      </div>

      {/* Typography */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#F0EEF5" }}>Типографика</div>
        <div className="flex flex-col gap-3">
          {[
            { label: "Дисплей", value: CONFIG.typography.display, sample: "bone.aep", style: { fontSize: "20px", fontWeight: 700, letterSpacing: "-0.03em" } },
            { label: "Текст", value: CONFIG.typography.body, sample: "Основной текст интерфейса", style: { fontSize: "14px", fontWeight: 450 } },
            { label: "Цифры", value: CONFIG.typography.numbers, sample: "$8,094 · 1,100", style: { fontSize: "16px" }, cls: "num" },
            { label: "Акцент", value: CONFIG.typography.accent, sample: CONFIG.tagline, style: { fontFamily: "Playfair Display, serif", fontStyle: "italic", fontSize: "15px" } },
          ].map((t) => (
            <div key={t.label} className="flex flex-col gap-1 pb-3 border-b last:border-0 last:pb-0" style={{ borderColor: "#2E1B47" }}>
              <div className="flex justify-between items-baseline gap-3">
                <span className="text-[10px] uppercase flex-shrink-0" style={{ color: "#635a75", letterSpacing: "0.08em" }}>{t.label}</span>
                <span className="text-[11px] text-right" style={{ color: "#9B93AB" }}>{t.value}</span>
              </div>
              <span className={t.cls || ""} style={{ color: "#F0EEF5", ...t.style }}>{t.sample}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Brand voice / vision */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-2" style={{ color: "#EDEDEF" }}>Видение</div>
        <p className="text-sm" style={{ color: "#8A8A8F" }}>{CONFIG.brand.vision}</p>
      </Card>

      <DataBackup />
    </div>
  );
}

/* Бэкап данных — скачать/загрузить всё в файл. Страховка от потери. */
function DataBackup() {
  const { exportData, importData } = useStore();
  const confirm = useConfirm();
  const fileRef = useRef(null);

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await confirm({
      title: "Загрузить из файла?",
      message: "Текущие данные будут заменены содержимым файла. Сделай бэкап заранее, если нужно.",
      confirmLabel: "Загрузить",
    });
    if (!ok) { e.target.value = ""; return; }
    const text = await file.text();
    const success = importData(text);
    if (!success) {
      await confirm({ title: "Не получилось", message: "Файл повреждён или неверного формата.", confirmLabel: "Ок" });
    }
    e.target.value = "";
  };

  return (
    <Card className="p-4 mx-1">
      <div className="text-sm font-medium mb-1" style={{ color: "#F0EEF5" }}>Бэкап данных</div>
      <p className="text-xs mb-3" style={{ color: "#635a75", lineHeight: 1.5 }}>
        Скачай всё в файл на всякий случай. Если что-то случится с базой — восстановишь одним кликом.
      </p>
      <div className="flex gap-2">
        <button
          onClick={exportData}
          className="flex-1 text-sm py-2.5 rounded-xl font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          ↓ Скачать бэкап
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex-1 text-sm py-2.5 rounded-xl font-medium"
          style={{ background: "#1E0E33", color: "#9146FF", border: "1px solid #9146FF" }}
        >
          ↑ Загрузить
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImport} style={{ display: "none" }} />
      </div>
    </Card>
  );
}

/* ============================================================
   NAV + APP SHELL
   ============================================================ */
const TABS = [
  { id: "dashboard", label: "Сегодня", icon: "◉", group: "Обзор" },
  { id: "weekly", label: "Прогресс", icon: "✓", group: "Обзор" },
  { id: "goals", label: "Цели", icon: "◎", group: "Обзор" },
  { id: "journal", label: "Дневник", icon: "✎", group: "Обзор" },

  { id: "planner", label: "Контент", icon: "▦", group: "Контент" },
  { id: "inspiration", label: "Вдохновение", icon: "✨", group: "Контент" },
  { id: "trends", label: "Тренды", icon: "◈", group: "Контент" },

  { id: "audience", label: "Рост", icon: "↗", group: "Аудитория" },
  { id: "telegram", label: "Telegram", icon: "✈", group: "Аудитория" },

  { id: "projects", label: "Клиенты", icon: "◆", group: "Бизнес" },
  { id: "finances", label: "Доходы", icon: "$", group: "Бизнес" },
  { id: "bonepacks", label: "Bonepacks", icon: "📦", group: "Бизнес" },
  { id: "brand", label: "Brand Bank", icon: "🦴", group: "Бизнес" },

  { id: "resources", label: "Ресурсы", icon: "🧰", group: "База знаний" },
  { id: "upgrades", label: "Апгрейды", icon: "🛠", group: "База знаний" },
  { id: "guide", label: "Шпаргалка", icon: "?", group: "База знаний" },
];

const TAB_GROUPS = ["Обзор", "Контент", "Аудитория", "Бизнес", "База знаний"];

/* Главные вкладки в нижнем меню на телефоне — остальные под кнопкой "Ещё" */
const MOBILE_MAIN = ["dashboard", "planner", "weekly", "projects"];

/* Предупреждение, когда приложение не видит облако.
   Без него легко решить, что данные пропали, хотя они лежат в базе. */
function CloudWarning() {
  const { storageStatus, reconnectStorage } = useStore();
  const [retrying, setRetrying] = useState(false);
  const [hidden, setHidden] = useState(false);

  if (storageStatus === "cloud" || hidden) return null;

  const isLocal = storageStatus === "local";

  const retry = async () => {
    setRetrying(true);
    await reconnectStorage();
    setRetrying(false);
  };

  return (
    <div
      className="rounded-2xl p-4 mb-4 mx-1"
      style={{
        background: isLocal ? "rgba(217,160,59,0.1)" : "rgba(217,110,110,0.1)",
        border: `1px solid ${isLocal ? "rgba(217,160,59,0.35)" : "rgba(217,110,110,0.35)"}`,
      }}
    >
      <div className="flex items-start gap-2.5">
        <span style={{ fontSize: "16px", lineHeight: 1.2 }}>{isLocal ? "⚠️" : "🔌"}</span>
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <span className="text-[14px] font-semibold" style={{ color: isLocal ? "#D9A03B" : "#E88B8B" }}>
            {isLocal ? "Нет доступа к облаку" : "База не отвечает"}
          </span>
          <span className="text-[12px]" style={{ color: "#9B93AB", lineHeight: 1.5 }}>
            {isLocal
              ? "Приложение не получило ключи Supabase. Твои данные в базе целы — их просто не видно. Проверь переменные VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY на Vercel и сделай Redeploy без кэша."
              : "Похоже, проект Supabase на паузе. Зайди в панель Supabase и восстанови его, потом нажми «Переподключиться»."}
          </span>
          <span className="text-[12px] mt-0.5" style={{ color: "#8A7BA0" }}>
            Пока связи нет, изменения в облако не пишутся — старые данные не затрутся.
          </span>
          <div className="flex gap-2 mt-2">
            <button
              onClick={retry}
              className="text-[12px] px-3 py-1.5 rounded-lg"
              style={{ background: "rgba(255,255,255,0.08)", color: "#F5F3F7" }}
            >
              {retrying ? "Проверяю…" : "Переподключиться"}
            </button>
            <button
              onClick={() => setHidden(true)}
              className="text-[12px] px-3 py-1.5 rounded-lg"
              style={{ color: "#6B6478" }}
            >
              Скрыть
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BoneOSInner() {
  const [tab, setTab] = useState("dashboard");
  const [moreOpen, setMoreOpen] = useState(false);
  const { isLoaded } = useStore();

  if (!isLoaded) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#0F0518" }}>
        <div className="flex flex-col items-center gap-4" style={{ animation: "pulse 1.6s ease-in-out infinite" }}>
          <BoneLogo height={34} showTagline />
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full md:flex"
      style={{ background: "radial-gradient(120% 80% at 15% 0%, #150A24 0%, #0F0518 55%)" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital@1&display=swap');
        :root {
          --font-display: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', system-ui, sans-serif;
          --accent: #9146FF;
        }
        * { font-family: var(--font-display); box-sizing: border-box; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
        body { margin: 0; }
        span, div, p, button, a, label, li, input, textarea, select { font-weight: 500; }
        h1, h2, h3 { letter-spacing: -0.025em; font-weight: 600; }

        /* Цифры — табличные, плотный трекинг (Linear/Stripe стиль) */
        .num {
          font-feature-settings: 'tnum' 1, 'cv01' 1;
          font-variant-numeric: tabular-nums;
          letter-spacing: -0.02em;
          font-weight: 560;
        }

        select, input, textarea { -webkit-appearance: none; appearance: none; }

        /* Поля даты: возвращаем нативный календарь (appearance:none его ломал) */
        input[type="date"] {
          -webkit-appearance: auto;
          appearance: auto;
          position: relative;
          cursor: pointer;
          min-height: 40px;
        }
        /* Иконка календаря — белая и на всю ширину поля, чтобы попадать пальцем */
        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: invert(65%) sepia(30%) saturate(2000%) hue-rotate(230deg);
          cursor: pointer;
          position: absolute;
          left: 0; top: 0;
          width: 100%; height: 100%;
          opacity: 0;
        }
        input[type="date"]::-webkit-datetime-edit { padding: 0; }
        .tabs-scroll::-webkit-scrollbar { display: none; }
        ::-webkit-scrollbar { width: 7px; height: 7px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2E1B47; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #432B63; }
        .desktop-nav { display: none; }
        .mobile-nav { display: flex; }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.96) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.55; } }

        .content-area > * { animation: slideUp 0.35s cubic-bezier(0.22, 1, 0.36, 1); }

        button { transition: opacity 0.15s ease, background 0.18s ease, color 0.15s ease, transform 0.1s ease; cursor: pointer; }
        button:active { transform: scale(0.975); }
        button:disabled { cursor: not-allowed; }

        input, textarea, select {
          transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
        }
        input:focus, textarea:focus, select:focus {
          border-color: #9146FF !important;
          outline: none;
          box-shadow: 0 0 0 3px rgba(145,70,255,0.12);
        }
        input::placeholder, textarea::placeholder { color: #635a75; }
        input:hover, textarea:hover, select:hover { border-color: #432B63 !important; }

        /* iOS: шрифт < 16px в полях вызывает автозум при фокусе — не даём */
        @media (max-width: 767px) {
          input, textarea, select { font-size: 16px !important; }
          button { min-height: 38px; }
          .content-area { padding-bottom: 110px; }
        }
        /* Убираем подсветку тапа на iOS */
        * { -webkit-tap-highlight-color: transparent; }
        /* Плавный скролл с инерцией */
        .content-area { -webkit-overflow-scrolling: touch; }

        .card-hover { transition: border-color 0.18s ease, transform 0.18s ease; }
        .card-hover:hover { border-color: #432B63 !important; }

        /* Мягкое свечение активного элемента */
        .glow { box-shadow: 0 0 0 1px rgba(145,70,255,0.25), 0 6px 20px rgba(145,70,255,0.18); }

        h1 { font-size: 30px; font-weight: 700; letter-spacing: -0.03em; }
        @media (min-width: 768px) { h1 { font-size: 34px; } }

        @media (min-width: 768px) {
          .desktop-nav { display: flex; }
          .mobile-nav { display: none; }
          .content-area { max-width: 720px; margin: 0 auto; padding: 48px 40px; }
        }
        @media (min-width: 1200px) {
          .content-area { max-width: 820px; }
        }
      `}</style>

      {/* Desktop sidebar */}
      <div
        className="desktop-nav tabs-scroll"
        style={{
          width: "232px",
          flexShrink: 0,
          flexDirection: "column",
          gap: "1px",
          padding: "28px 12px",
          borderRight: "1px solid #3A2459",
          position: "sticky",
          top: 0,
          height: "100vh",
          overflowY: "auto",
        }}
      >
        <div className="px-3 mb-7">
          <BoneLogo height={24} />
        </div>
        {TAB_GROUPS.map((group) => (
          <div key={group} className="mb-4">
            <div className="text-[10px] uppercase px-3 mb-1.5" style={{ color: "#5A5A5F", letterSpacing: "0.08em", fontWeight: 600 }}>
              {group}
            </div>
            {TABS.filter((t) => t.group === group).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`text-sm px-3 py-2 rounded-lg text-left w-full flex items-center gap-2.5 ${tab === t.id ? "glow" : ""}`}
                style={{
                  background: tab === t.id ? "#9146FF" : "transparent",
                  color: tab === t.id ? "#0F0518" : "#8A8A8F",
                  fontWeight: tab === t.id ? 600 : 500,
                }}
                onMouseEnter={(e) => { if (tab !== t.id) e.currentTarget.style.background = "#1B0E2E"; }}
                onMouseLeave={(e) => { if (tab !== t.id) e.currentTarget.style.background = "transparent"; }}
              >
                <span style={{ fontSize: "12px", width: "14px", opacity: tab === t.id ? 1 : 0.6 }}>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        ))}
        <div className="mt-auto pt-3" style={{ borderTop: "1px solid #2E1B47" }}>
          <SyncIndicator />
        </div>
      </div>

      {/* Main content */}
      <div
        className="content-area flex-1 overflow-y-auto px-3 pt-5 max-w-md mx-auto w-full md:max-w-none md:mx-0"
        style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}
      >
        <CloudWarning />
        {tab === "dashboard" && <Dashboard onGoTab={setTab} />}
        {tab === "planner" && <ContentPlanner />}
        {tab === "weekly" && <WeeklySystem />}
        {tab === "audience" && <AudienceTracker />}
        {tab === "telegram" && <TelegramHub />}
        {tab === "projects" && <ProjectsClients />}
        {tab === "trends" && <TrendRadar />}
        {tab === "goals" && <Goals />}
        {tab === "journal" && <GoalsReflection />}
        {tab === "inspiration" && <InspirationBank />}
        {tab === "finances" && <Finances onGoTab={setTab} />}
        {tab === "resources" && <Resources />}
        {tab === "upgrades" && <Upgrades />}
        {tab === "guide" && <Guide />}
        {tab === "bonepacks" && <Bonepacks />}
        {tab === "brand" && <BrandBank />}
      </div>

      {/* Mobile "more" sheet */}
      {moreOpen && (
        <div
          className="mobile-nav"
          onClick={() => setMoreOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 3, 20, 0.7)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            zIndex: 90,
            alignItems: "flex-end",
            animation: "fadeIn 0.15s ease",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl"
            style={{
              background: "#1B0E2E",
              borderTop: "1px solid #3A2459",
              padding: "20px 16px",
              paddingBottom: "calc(20px + env(safe-area-inset-bottom))",
              animation: "scaleIn 0.2s ease",
            }}
          >
            <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: "#3A2459" }} />
            {TAB_GROUPS.map((group) => {
              const items = TABS.filter((t) => t.group === group && !MOBILE_MAIN.includes(t.id));
              if (items.length === 0) return null;
              return (
                <div key={group} className="mb-4">
                  <div className="text-[10px] uppercase px-1 mb-2" style={{ color: "#5A5A5F", letterSpacing: "0.08em", fontWeight: 600 }}>
                    {group}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {items.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => { setTab(t.id); setMoreOpen(false); }}
                        className="flex flex-col items-center gap-1.5 py-3 rounded-xl"
                        style={{
                          background: tab === t.id ? "#9146FF" : "#0F0518",
                          color: tab === t.id ? "#0F0518" : "#8A8A8F",
                          border: "1px solid #3A2459",
                        }}
                      >
                        <span style={{ fontSize: "16px" }}>{t.icon}</span>
                        <span className="text-xs" style={{ fontWeight: 500 }}>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile bottom nav */}
      <div
        className="mobile-nav fixed bottom-0 left-0 right-0 justify-center"
        style={{ paddingBottom: "env(safe-area-inset-bottom)", zIndex: 80 }}
      >
        <div
          className="flex gap-1 p-1.5 rounded-2xl mb-3 mx-3 w-full max-w-md"
          style={{ background: "#1B0E2ECC", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid #3A2459" }}
        >
          {TABS.filter((t) => MOBILE_MAIN.includes(t.id)).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl"
              style={{
                background: tab === t.id ? "#9146FF" : "transparent",
                color: tab === t.id ? "#0F0518" : "#8A8A8F",
              }}
            >
              <span style={{ fontSize: "14px" }}>{t.icon}</span>
              <span className="text-[10px]" style={{ fontWeight: tab === t.id ? 600 : 500 }}>{t.label}</span>
            </button>
          ))}
          <button
            onClick={() => setMoreOpen(true)}
            className="flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl"
            style={{
              background: moreOpen ? "#9146FF" : "transparent",
              color: !MOBILE_MAIN.includes(tab) ? "#9146FF" : "#8A8A8F",
            }}
          >
            <span style={{ fontSize: "14px" }}>⋯</span>
            <span className="text-[10px]" style={{ fontWeight: 500 }}>Ещё</span>
          </button>
        </div>
      </div>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("Bone OS поймал ошибку:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center px-6" style={{ background: "#0F0518" }}>
          <div className="flex flex-col items-center gap-4 text-center" style={{ maxWidth: "360px" }}>
            <BoneLogo height={30} />
            <div className="text-sm" style={{ color: "#9B93AB", lineHeight: 1.6 }}>
              Что-то пошло не так на этом экране. Данные в безопасности — они сохранены.
            </div>
            <button
              onClick={() => window.location.reload()}
              className="text-sm px-4 py-2.5 rounded-xl font-medium"
              style={{ background: "#9146FF", color: "#0F0518" }}
            >
              Перезагрузить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function BoneOS() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <ConfirmProvider>
          <BoneOSInner />
        </ConfirmProvider>
      </StoreProvider>
    </ErrorBoundary>
  );
}
