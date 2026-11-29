/* Всё состояние приложения.

   Данные — один объект (как и раньше лежит одной JSON-строкой в Supabase).
   Ключи, для которых больше нет экранов (audience, goals, trends и т.п.),
   НЕ выбрасываются: они сохраняются как есть, поэтому старые данные целы.

   Правила синхронизации:
   - Сохраняем только после действий пользователя (mutate), а не на любое
     изменение состояния — так входящий снапшот с другого устройства
     никогда не улетает обратно и не затирает свежие правки.
   - Пока есть несохранённые правки, входящие снапшоты не применяем.
   - Если на старте облако не ответило, в него ничего не пишем, пока связь
     не подтвердится. После восстановления связи офлайн-правки сливаются с
     облачной версией (ничего не теряется), а облачная копия на всякий
     случай кладётся в localStorage. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import CONFIG from "./config";
import { seedProjects } from "./seed";
import { uid, newContent, makeMoney } from "./lib/domain";
import { today } from "./lib/dates";
import {
  cloudEnabled, loadLocal, saveLocal, backupCloudCopy, fetchCloud, pushCloud, subscribeCloud, uploadImage,
} from "./lib/storage";

const LISTS = ["content", "tgPosts", "projects", "outreach", "inspiration", "resources", "packs", "packsRoadmap"];

const DEFAULTS = {
  customCategories: {},
  pillarOverrides: {},
  weeklyTargets: Object.fromEntries(CONFIG.weeklyGoals.map((g) => [g.id, g.target])),
  settings: { ratesPLN: CONFIG.defaultRates, baseCurrency: CONFIG.defaultBaseCurrency },
};

const FIRST_RUN = { projects: seedProjects };

/* Приводим любые сохранённые данные к текущему виду. Возвращает [данные, изменилось?] */
function migrate(raw) {
  const d = { ...(raw || {}) };
  let changed = false;

  LISTS.forEach((k) => {
    if (!Array.isArray(d[k])) { d[k] = []; changed = changed || raw?.[k] !== undefined; }
  });
  Object.entries(DEFAULTS).forEach(([k, v]) => {
    if (!d[k] || typeof d[k] !== "object") d[k] = v;
  });
  d.weeklyTargets = { ...DEFAULTS.weeklyTargets, ...d.weeklyTargets };
  // Один раз снижаем старую цель «3 видео в неделю» до 2 — дальше меняется на «Сегодня»
  if (!d.settings?.videoTargetV2) {
    if (Number(d.weeklyTargets.videos) === 3) d.weeklyTargets = { ...d.weeklyTargets, videos: 2 };
    d.settings = { ...(d.settings || {}), videoTargetV2: true };
    changed = true;
  }
  d.settings = {
    ...DEFAULTS.settings,
    ...d.settings,
    ratesPLN: { ...DEFAULTS.settings.ratesPLN, ...(d.settings?.ratesPLN || {}) },
  };

  // Раньше «Идеи» жили в отдельном списке, который нигде не показывался:
  // кнопки «→ в Идеи» отправляли туда записи, и они пропадали из вида.
  // Переносим их в Контент со статусом «Идея».
  if (Array.isArray(d.ideas) && d.ideas.length > 0) {
    const moved = d.ideas.map((i) => ({
      id: `c_${i.id}`,
      ...newContent({ title: i.title || "Без названия", hook: i.hook || "", pillarId: i.pillarId || CONFIG.pillars[0].id }),
      ...(i.sourceLink ? { sourceLink: i.sourceLink } : {}),
    }));
    const existing = new Set(d.content.map((c) => c.id));
    d.content = [...moved.filter((m) => !existing.has(m.id)), ...d.content];
    d.ideas = [];
    changed = true;
  }

  // Старый баг: новый продукт получал статус "In Development", которого нет в списке
  if (d.packs.some((p) => p.status === "In Development")) {
    d.packs = d.packs.map((p) => (p.status === "In Development" ? { ...p, status: "dev" } : p));
    changed = true;
  }

  return [d, changed];
}

/* Слияние офлайн-правок с облаком: по каждому списку берём облачные записи,
   заменяем их локальными версиями и добавляем локальные новые. */
function mergeOffline(cloud, local) {
  const out = { ...cloud, ...local };
  Object.keys(out).forEach((k) => {
    const a = cloud?.[k];
    const b = local?.[k];
    if (Array.isArray(a) && Array.isArray(b)) {
      const localById = new Map(b.filter((x) => x && x.id).map((x) => [x.id, x]));
      const merged = a.map((x) => (x && localById.has(x.id) ? localById.get(x.id) : x));
      const cloudIds = new Set(a.map((x) => x?.id));
      b.forEach((x) => { if (x && !cloudIds.has(x.id)) merged.unshift(x); });
      out[k] = merged;
    } else if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a)) {
      out[k] = { ...a, ...b };
    }
  });
  return out;
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState(cloudEnabled ? "loading" : "local"); // cloud | offline | local
  const [lastSavedAt, setLastSavedAt] = useState(null);

  const dataRef = useRef(null);
  const dirty = useRef(false);          // есть несохранённые в облако правки
  const offlineEdits = useRef(false);   // правки сделаны, пока облако не было подтверждено
  const cloudConfirmed = useRef(false);
  const saving = useRef(false);
  const timer = useRef(null);
  const retryTimer = useRef(null);

  const commit = (next) => {
    dataRef.current = next;
    setData(next);
  };

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current || !dataRef.current) return;
    if (saving.current) { timer.current = setTimeout(flush, 300); return; }

    const snapshot = dataRef.current;
    saveLocal(snapshot);

    if (!cloudEnabled) {
      dirty.current = false;
      setLastSavedAt(Date.now());
      return;
    }
    if (!cloudConfirmed.current) {
      offlineEdits.current = true; // в облако нельзя — не знаем, что там лежит
      setStatus("offline");
      return;
    }

    saving.current = true;
    dirty.current = false;
    const ok = await pushCloud(snapshot);
    saving.current = false;
    if (ok) {
      setStatus("cloud");
      setLastSavedAt(Date.now());
    } else {
      dirty.current = true;
      setStatus("offline");
      clearTimeout(retryTimer.current);
      retryTimer.current = setTimeout(flush, 15000);
    }
  }, []);

  const mutate = useCallback((fn) => {
    if (!dataRef.current) return;
    commit(fn(dataRef.current));
    dirty.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
  }, [flush]);

  const applyRemote = useCallback((remote) => {
    if (!remote || dirty.current || saving.current) return;
    const [next] = migrate(remote);
    commit(next);
    saveLocal(next);
  }, []);

  /* Восстановление связи с облаком */
  const reconnect = useCallback(async () => {
    if (!cloudEnabled) return false;
    const res = await fetchCloud();
    if (!res.ok) { setStatus("offline"); return false; }

    if (!cloudConfirmed.current) {
      cloudConfirmed.current = true;
      if (offlineEdits.current && dataRef.current) {
        if (res.state) backupCloudCopy(res.state);
        const [merged] = migrate(res.state ? mergeOffline(res.state, dataRef.current) : dataRef.current);
        commit(merged);
        offlineEdits.current = false;
        dirty.current = true;
      } else if (res.state) {
        commit(migrate(res.state)[0]);
        saveLocal(dataRef.current);
      }
    } else if (!dirty.current && res.state) {
      applyRemote(res.state);
    }
    setStatus("cloud");
    if (dirty.current) await flush();
    return true;
  }, [applyRemote, flush]);

  /* Загрузка */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = loadLocal();
      let initial;
      let needSave = false;

      if (!cloudEnabled) {
        initial = local ?? FIRST_RUN;
        needSave = !local;
      } else {
        const res = await fetchCloud();
        if (cancelled) return;
        if (res.ok) {
          cloudConfirmed.current = true;
          setStatus("cloud");
          initial = res.state ?? local ?? FIRST_RUN;
          needSave = !res.state;
        } else {
          setStatus("offline");
          // Облако молчит — НЕ подставляем стартовые данные: в базе могут быть настоящие
          initial = local ?? {};
        }
      }

      const [migrated, changed] = migrate(initial);
      commit(migrated);
      saveLocal(migrated);
      if (needSave || changed) {
        dirty.current = true;
        flush();
      }
      if (cloudConfirmed.current) moveImagesToStorage();
    })();
    return () => { cancelled = true; };
  }, [flush]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Старые картинки раскадровок лежат base64 внутри JSON и раздувают его.
     Один раз переносим их в Storage и заменяем на короткие ссылки. */
  const moveImagesToStorage = async () => {
    const pending = [];
    (dataRef.current?.content || []).forEach((c) =>
      (c.script?.shots || []).forEach((sh) => {
        if (typeof sh.image === "string" && sh.image.startsWith("data:image")) pending.push({ cid: c.id, sid: sh.id, image: sh.image });
      })
    );
    for (const p of pending) {
      try {
        const blob = await (await fetch(p.image)).blob();
        const ref = await uploadImage(blob);
        if (!ref) return; // хранилище не настроено — оставляем как есть
        mutate((d) => ({
          ...d,
          content: d.content.map((c) => (c.id !== p.cid || !c.script?.shots ? c : {
            ...c,
            script: { ...c.script, shots: c.script.shots.map((sh) => (sh.id === p.sid && sh.image === p.image ? { ...sh, image: ref } : sh)) },
          })),
        }));
      } catch {
        return;
      }
    }
  };

  /* Realtime + возврат во вкладку + офлайн/онлайн */
  useEffect(() => {
    const unsub = subscribeCloud(applyRemote);
    const onVisible = () => {
      if (document.visibilityState === "hidden") { flush(); return; }
      // Телефон мог проспать realtime — перечитываем облако
      if (cloudEnabled) reconnect();
    };
    const onOnline = () => reconnect();
    const onHide = () => flush();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onHide);
    return () => {
      unsub();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onHide);
    };
  }, [applyRemote, flush, reconnect]);

  /* Пока облако недоступно — тихо пробуем раз в 30 секунд */
  useEffect(() => {
    if (status !== "offline") return;
    const t = setInterval(reconnect, 30000);
    return () => clearInterval(t);
  }, [status, reconnect]);

  const api = useMemo(() => {
    const list = (key, prefix) => ({
      add: (item) => {
        const id = item.id || uid(prefix);
        mutate((d) => ({ ...d, [key]: [{ ...item, id }, ...d[key]] }));
        return id;
      },
      update: (id, patch) =>
        mutate((d) => ({ ...d, [key]: d[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      remove: (id) => mutate((d) => ({ ...d, [key]: d[key].filter((x) => x.id !== id) })),
    });

    return {
      content: list("content", "c"),
      tgPosts: list("tgPosts", "t"),
      projects: list("projects", "p"),
      outreach: list("outreach", "o"),
      inspiration: list("inspiration", "insp"),
      resources: list("resources", "res"),

      setObjectField: (key, field, value) =>
        mutate((d) => ({ ...d, [key]: { ...(d[key] || {}), [field]: value } })),

      setRate: (cur, value) =>
        mutate((d) => ({
          ...d,
          settings: { ...d.settings, ratesPLN: { ...d.settings.ratesPLN, [cur]: value === "" ? null : Number(value) } },
        })),

      setPillar: (id, patch) =>
        mutate((d) => ({
          ...d,
          pillarOverrides: { ...d.pillarOverrides, [id]: { ...(d.pillarOverrides[id] || {}), ...patch } },
        })),

      addCategory: (kind, name) => {
        const v = (name || "").trim();
        if (!v) return;
        mutate((d) => {
          const cur = d.customCategories[kind] || [];
          if (cur.includes(v)) return d;
          return { ...d, customCategories: { ...d.customCategories, [kind]: [...cur, v] } };
        });
      },
      removeCategory: (kind, name) =>
        mutate((d) => ({
          ...d,
          customCategories: { ...d.customCategories, [kind]: (d.customCategories[kind] || []).filter((x) => x !== name) },
        })),

      /* Лид → проект. Лид остаётся и помечается «клиент». */
      leadToProject: (lead) => {
        const projectId = uid("p");
        mutate((d) => ({
          ...d,
          projects: [{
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
            paid: false,
            archived: false,
          }, ...d.projects],
          outreach: d.outreach.map((o) => {
            if (o.id !== lead.id) return o;
            const ids = Array.isArray(o.projectIds) ? o.projectIds : o.projectId ? [o.projectId] : [];
            return { ...o, status: "client", date: o.date || today(), projectIds: [...ids, projectId] };
          }),
        }));
      },

      exportData: () => {
        const blob = new Blob([JSON.stringify(dataRef.current, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `bone-os-backup-${today()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },

      importData: (text) => {
        try {
          const parsed = JSON.parse(text);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
          const [next] = migrate(parsed);
          mutate(() => next);
          return true;
        } catch {
          return false;
        }
      },
    };
  }, [mutate]);

  const value = useMemo(
    () => ({ data, status, lastSavedAt, reconnect, ...api }),
    [data, status, lastSavedAt, reconnect, api]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

/* Деньги с учётом курсов из настроек */
export function useMoney() {
  const { data } = useStore();
  return useMemo(() => makeMoney(data?.settings), [data?.settings]);
}
