/* Все факты, KPI, пилары, бренд-цвета. Правь тут — не по компонентам. */
const CONFIG = {
  brand: {
    name: "Bone.aep",
    vision: "Личный бренд вокруг контента, видеопродакшна и пути к своему бизнесу.",
    seasonGoal: "Создать первое настоящее ядро аудитории",
    deadline: "2026-08-31",
  },
  platforms: ["TikTok", "YouTube", "Instagram", "Telegram"],
  kpis: [
    { id: "tg", label: "Telegram", current: 700, target: 1000, unit: "подписчиков" },
    { id: "ig", label: "Instagram", current: 54, target: 1000, unit: "подписчиков" },
    { id: "tt", label: "TikTok", current: 1100, target: null, unit: "подписчиков" },
    { id: "yt", label: "YouTube", current: 76, target: null, unit: "подписчиков" },
  ],
  contentGoal: { min: 20, max: 25 },
  pillars: [
    { id: "bip", name: "Building in Public", target: 40, color: "#9146FF", desc: "Ethena Visuals, клиенты, ошибки, доходы, съёмки" },
    { id: "edit", name: "Content & Editing", target: 30, color: "#5FA86E", desc: "Монтаж, съёмка, советы новичкам" },
    { id: "self", name: "Self Development", target: 20, color: "#6E9CD9", desc: "Польский C1, дисциплина, развитие" },
    { id: "life", name: "Lifestyle", target: 10, color: "#B07FD9", desc: "Путешествия, закулисье, жизнь креатора" },
  ],
  weeklySystem: [
    { id: "videos", label: "3 коротких видео", count: 3 },
    { id: "tg_posts", label: "2–3 поста в Telegram", count: 3 },
    { id: "story", label: "1 личная история", count: 1 },
    { id: "useful", label: "1 полезный пост", count: 1 },
  ],
  statuses: ["Идея", "Сценарий", "Съёмка", "Монтаж", "Опубликовано"],
  tgTags: [
    { id: "insight", label: "Инсайт", color: "#9146FF" },
    { id: "case", label: "Кейс", color: "#5FA86E" },
    { id: "behind", label: "Закулисье", color: "#B07FD9" },
    { id: "mistake", label: "Ошибка", color: "#D96E6E" },
  ],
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
  footageStatuses: ["Не разобрано", "В монтаже", "Использовано", "Архив"],
  footageTags: ["B-roll", "Интервью", "Talking head", "Закулисье", "Экран/скринкаст"],
  insightTags: ["Идея для видео", "Частый вопрос", "Похвала", "Критика"],
  outreachStatuses: [
    { id: "new", label: "Не отправлял", color: "#5A5A5F" },
    { id: "sent", label: "Отправил", color: "#6E9CD9" },
    { id: "replied", label: "Ответили", color: "#5FA86E" },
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
  resourceTypes: ["Софт", "Плагин", "Книга", "Курс", "Footage", "Другое"],

  // Апгрейды самого приложения
  upgradePriorities: [
    { id: "must", label: "Очень нужно", color: "#E06B6B" },
    { id: "want", label: "Хочу", color: "#D9A03B" },
    { id: "maybe", label: "Когда-нибудь", color: "#635a75" },
  ],
  upgradeStatuses: ["Идея", "В работе", "Готово"],
  habitTarget: { label: "Польский C1", weeklyTarget: 5 },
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

export default CONFIG;
