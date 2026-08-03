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

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isConfigured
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

export function getStorageStatus() {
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
export async function loadState() {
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
  return loadLocal();
}

export async function saveState(state) {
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
export async function retryCloud() {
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

export function subscribeToState(onChange) {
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
