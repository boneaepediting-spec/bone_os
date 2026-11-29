/* Все константы бренда и справочники. Правь тут — не по компонентам. */
const CONFIG = {
  brand: {
    name: "Bone.aep",
    vision: "Личный бренд вокруг контента, видеопродакшна и пути к своему бизнесу.",
  },

  platforms: ["TikTok", "YouTube", "Instagram", "Telegram"],
  // Куда обычно уходит один вертикальный ролик
  shortPlatforms: ["TikTok", "YouTube", "Instagram"],

  contentFormats: [
    { id: "short", label: "Шортс", color: "#9146FF" },
    { id: "long", label: "Длинное", color: "#E0616F" },
  ],

  pillars: [
    { id: "bip", name: "Путь и бизнес", target: 40, color: "#9146FF", desc: "Как строю Ethena Visuals: клиенты, доходы, ошибки, закулисье работы" },
    { id: "edit", name: "Монтаж и польза", target: 30, color: "#3D9A5C", desc: "Приёмы монтажа, разборы, советы новичкам — то, чему учишь" },
    { id: "self", name: "Развитие", target: 20, color: "#6E9CD9", desc: "Дисциплина, обучение, мышление, как расту как специалист" },
    { id: "life", name: "Личное", target: 10, color: "#B07FD9", desc: "Жизнь, путешествия, что происходит вне работы" },
  ],

  // Путь ролика. step — конкретное действие, которое двигает его дальше.
  statuses: [
    { id: "Идея", step: "Написать хук и набросать сценарий" },
    { id: "Сценарий", step: "Дописать сценарий и раскадровку" },
    { id: "Съёмка", step: "Снять материал" },
    { id: "Монтаж", step: "Смонтировать и выложить" },
    { id: "Опубликовано", step: "" },
  ],

  // Недельный ритм. Факт считается сам из данных — ничего не вбиваешь руками.
  weeklyGoals: [
    { id: "videos", label: "Видео вышло", target: 2 },
    { id: "tg_posts", label: "Постов в Telegram", target: 3 },
    { id: "outreach", label: "Написал лидам", target: 5 },
  ],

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
  tagColors: ["#9146FF", "#3D9A5C", "#D96E6E", "#6E9CD9", "#D9A03B", "#E88BA0", "#7FD9C4", "#8A7BE8", "#D98B5F", "#B07FD9"],
  tgStatuses: ["Идея", "Готово", "Опубликовано"],

  clientRegions: ["CIS", "US", "Другое"],
  clientCurrencies: ["USD", "EUR", "PLN", "RUB", "Другое"],
  // Сколько злотых за единицу валюты. Меняются на экране «Деньги».
  defaultRates: { USD: 3.9, EUR: 4.38, PLN: 1 },
  defaultBaseCurrency: "USD",
  clientStatuses: ["Бриф", "В работе", "Ревью", "Сдано", "Оплачено"],
  rateCard: [
    { id: "rc1", service: "Short-form монтаж (до 60 сек)", price: 50, currency: "USD" },
    { id: "rc2", service: "YouTube видео (5-15 мин)", price: 200, currency: "USD" },
    { id: "rc3", service: "Motion-графика / анимация", price: 120, currency: "USD" },
    { id: "rc4", service: "Цветокоррекция (за минуту)", price: 15, currency: "USD" },
  ],

  outreachStatuses: [
    { id: "new", label: "Не писал", color: "#8A8296" },
    { id: "sent", label: "Написал", color: "#6E9CD9" },
    { id: "replied", label: "Ответили", color: "#D9A03B" },
    { id: "client", label: "Клиент", color: "#3D9A5C" },
    { id: "rejected", label: "Отказ", color: "#D96E6E" },
  ],
  niches: ["Финансы", "Фитнес", "Бизнес", "Крипто", "Гейминг", "Обучение", "Lifestyle", "Тех", "Другое"],

  packStatuses: [
    { id: "idea", label: "Идея", color: "#8A8296" },
    { id: "dev", label: "В разработке", color: "#D9A03B" },
    { id: "ready", label: "Готов", color: "#6E9CD9" },
    { id: "live", label: "В продаже", color: "#3D9A5C" },
  ],
  roadmapColumns: [
    { id: "now", label: "Сейчас", color: "#3D9A5C" },
    { id: "next", label: "Дальше", color: "#D9A03B" },
    { id: "later", label: "Потом", color: "#8A8296" },
  ],

  inspirationTags: [
    { id: "vfx", label: "VFX", color: "#D9843B" },
    { id: "subs", label: "Субтитры / шрифты", color: "#6E9CD9" },
    { id: "comp", label: "Композиция / цвет", color: "#5FA86E" },
    { id: "sound", label: "Звук / музыка", color: "#B07FD9" },
    { id: "transition", label: "Переходы", color: "#D96E6E" },
    { id: "hook", label: "Хуки / интро", color: "#9146FF" },
  ],

  resourceTypes: [
    "Монтаж", "Цветокор", "Звук", "Графика/моушн", "VFX", "Титры/субтитры",
    "Пресеты", "LUTs", "Плагины", "Шрифты", "Музыка", "SFX", "Футаж", "Шаблоны",
    "Съёмка", "Свет", "Техника",
    "Софт", "Клиенты", "Продвижение", "Обучение", "Референсы", "Другое",
  ],
  // Автоподсказка категории ресурса по тексту. Первое совпадение выигрывает.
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
    { category: "Техника", words: ["микрофон", "петличк", "sd карт", "накопител", "ssd", "риг", "оборудован"] },
    { category: "Софт", words: ["premiere", "after effects", "davinci", "резолв", "фотошоп", "photoshop", "blender", "capcut", "final cut", "софт"] },
    { category: "Клиенты", words: ["клиент", "бриф", "договор", "предоплат", "смет", "прайс", "правк", "техзадан", "тз "] },
    { category: "Продвижение", words: ["хук", "hook", "алгоритм", "охват", "ретеншн", "retention", "тренд", "виральн", "удержан", "подписчик"] },
    { category: "Обучение", words: ["курс", "урок", "модуль", "лекци", "книг", "глава", "конспект"] },
    { category: "Референсы", words: ["референс", "reference", "вдохновени", "пример работ", "разбор ролик"] },
  ],

  // Сценарий
  defaultScriptBlocks: [
    { id: "hook", label: "Хук", hint: "Первые 3 секунды — зачем смотреть дальше" },
    { id: "conflict", label: "Конфликт", hint: "Какая проблема или боль" },
    { id: "solution", label: "Решение", hint: "Как решается, по шагам" },
    { id: "cta", label: "Финал / CTA", hint: "Вывод или призыв" },
  ],
  scriptPresets: [
    { name: "Шортс", blocks: ["Хук", "Конфликт", "Решение", "Финал / CTA"] },
    { name: "Обучающий", blocks: ["Хук", "Проблема", "Шаг 1", "Шаг 2", "Шаг 3", "Итог"] },
    { name: "Кейс", blocks: ["Хук", "Задача", "Что сделал", "Результат", "CTA"] },
    { name: "Простой", blocks: ["Хук", "Основное", "Финал"] },
  ],
  shotTypes: ["Крупный", "Средний", "Общий", "Деталь", "Экран", "B-roll"],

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
    display: "SF Pro Medium — заголовки, логотип, основной текст",
    body: "SF Pro Light — подписи, описания, второстепенный текст",
    numbers: "SF Pro Medium, tabular-nums — все цифры и суммы",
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

export default CONFIG;
