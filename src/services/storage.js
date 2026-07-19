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
        // сохранение в облако будет заблокировано, локальные данные не затрут облачные.
        cloudReachable = false;
        console.error('Supabase недоступна при загрузке — работаю из localStorage, в облако пока не пишу:', error);
        return loadLocal();
      }

      // Связь есть
      cloudConfirmed = true;
      cloudReachable = true;

      if (data && data.state) return data.state;
      // Строки нет — первый запуск. Берём локальное, если есть.
      return loadLocal();
    } catch (e) {
      cloudReachable = false;
      console.error('Supabase недоступна (исключение):', e);
      return loadLocal();
    }
  }
  return loadLocal();
}

export async function saveState(state) {
  // localStorage — всегда
  saveLocal(state);

  if (!supabase) return;

  // Не пишем в облако, пока не подтвердили связь успешным чтением.
  // Иначе рискуем затереть реальные данные, если база просто "спала" на старте.
  if (!cloudConfirmed) {
    console.warn('Пропускаю запись в облако: связь ещё не подтверждена (данные сохранены локально).');
    return;
  }

  try {
    const { error } = await supabase
      .from('app_state')
      .upsert({ id: ROW_ID, state, updated_at: new Date().toISOString() });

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
        if (payload.new && payload.new.state) onChange(payload.new.state);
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
