import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import CONFIG from "../config/brand";
import { loadState, saveState, subscribeToState, getStorageStatus, retryCloud } from "../services/storage";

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

const seedGoals = [
  { id: "goal1", title: "1000 подписчиков в Telegram", metric: "tg", target: 1000, current: 0 },
  { id: "goal2", title: "30 видео за сезон", metric: "videos_published", target: 30, current: 0 },
  { id: "goal3", title: "100 000 просмотров", metric: "total_views", target: 100000, current: 0 },
  { id: "goal4", title: "$10 000 заработать", metric: "earned", target: 10000, current: 0 },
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
  // Цели на неделю: { videos: 3, tg_posts: 3, ... } — редактируются
  const [weeklyTargets, setWeeklyTargets] = useState(
    Object.fromEntries(CONFIG.weeklyGoals.map((g) => [g.id, g.target]))
  );
  // Ручные значения по целям без автоподсчёта: { "2026-W30": { custom1: 2 } }
  const [weeklyManual, setWeeklyManual] = useState({});

  const [isLoaded, setIsLoaded] = useState(false);
  const [storageStatus, setStorageStatus] = useState('cloud');
  const saveTimer = useRef(null);
  const applyingRemote = useRef(false);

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
    weeklyTargets: [weeklyTargets, setWeeklyTargets],
    weeklyManual: [weeklyManual, setWeeklyManual],
  };

  const applySnapshot = (snapshot) => {
    applyingRemote.current = true;
    Object.entries(fields).forEach(([key, [, setter]]) => {
      if (snapshot[key] !== undefined) setter(snapshot[key]);
    });
    // Держим флаг чуть дольше дебаунса сохранения (700мс), чтобы
    // применение чужого снапшота не улетело обратно как наше изменение,
    // но при этом собственные правки после этого окна сохранялись нормально.
    setTimeout(() => { applyingRemote.current = false; }, 250);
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
    const unsub = subscribeToState((remote) => applySnapshot(remote));
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Автосохранение с дебаунсом.
  // Флаг applyingRemote проверяем ВНУТРИ таймера, а не на входе:
  // иначе изменение, совпавшее по времени с realtime-снапшотом, терялось бы.
  useEffect(() => {
    if (!isLoaded) return;

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (applyingRemote.current) return; // это эхо чужого изменения — не пишем обратно
      const snapshot = Object.fromEntries(
        Object.entries(fields).map(([k, [v]]) => [k, v])
      );
      saveState(snapshot).then(() => setStorageStatus(getStorageStatus()));
    }, 700);

    return () => clearTimeout(saveTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, audience, tgPosts, projects, ideas, reflections, trends,
      insights, retention, outreach, inspiration, resources, upgrades, audienceGoals, contentGoals, goals, weeklyTargets, weeklyManual, isLoaded]);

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
    setContent((prev) => [{ id: `c${Date.now()}`, ...item }, ...prev]);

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

  // Лид согласился → превращаем в проект, убираем из аутрича
  const convertToProject = (lead) => {
    addProject({
      client: lead.name,
      contact: lead.email || lead.channel,
      region: "Другое",
      service: "",
      status: CONFIG.clientStatuses[0],
      deadline: "",
      payment: 0,
      currency: CONFIG.clientCurrencies[0],
    });
    removeOutreach(lead.id);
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

  const setWeeklyTarget = (goalId, value) =>
    setWeeklyTargets((prev) => ({ ...prev, [goalId]: value === "" ? 0 : Number(value) }));

  const setWeeklyManualValue = (weekKey, goalId, value) =>
    setWeeklyManual((prev) => ({
      ...prev,
      [weekKey]: { ...(prev[weekKey] || {}), [goalId]: value === "" ? 0 : Number(value) },
    }));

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
    insights, addInsight, removeInsight, promoteInsight,
    retention, addRetention, removeRetention,
    outreach, addOutreach, updateOutreach, removeOutreach, convertToProject,
    inspiration, addInspiration, updateInspiration, removeInspiration,
    resources, addResource, updateResource, removeResource,
    upgrades, addUpgrade, updateUpgrade, removeUpgrade,
    audienceGoals, setAudienceGoal,
    contentGoals, setContentGoal,
    goals, addGoal, updateGoal, removeGoal,
    weeklyTargets, setWeeklyTarget,
    weeklyManual, setWeeklyManualValue,
    updateAudienceEntry, removeAudienceEntry,
    isLoaded,
    storageStatus, reconnectStorage,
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

export { StoreProvider, useStore };
