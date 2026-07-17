/**
 * Storage-адаптер Bone OS — Supabase.
 *
 * Два режима, переключаются сами:
 *
 * 1. SUPABASE — если заданы VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.
 *    Данные в облаке, синк между телефоном и компом в реальном времени.
 *
 * 2. localStorage — если ключей нет. Ничего не ломается, просто
 *    данные живут только в этом браузере, без синка.
 *
 * В localStorage пишем ВСЕГДА — как мгновенный кэш и страховка,
 * если отвалится интернет.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

if (!isConfigured) {
  console.info('Bone OS: ключи Supabase не заданы — работаю на localStorage.');
}

// Всё состояние — одна строка в одной таблице. Для одного пользователя
// это проще и надёжнее, чем 18 отдельных таблиц.
const ROW_ID = 'bone-os';
const LOCAL_KEY = 'bone-os-state-v1';

export async function loadState() {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('app_state')
        .select('state')
        .eq('id', ROW_ID)
        .maybeSingle();

      if (error) {
        console.error('Supabase load failed, беру localStorage:', error);
      } else if (data) {
        return data.state ?? loadLocal();
      }
    } catch (e) {
      console.error('Supabase load failed:', e);
    }
  }
  return loadLocal();
}

export async function saveState(state) {
  saveLocal(state);

  if (supabase) {
    try {
      const { error } = await supabase
        .from('app_state')
        .upsert({ id: ROW_ID, state, updated_at: new Date().toISOString() });

      if (error) console.error('Supabase save failed (сохранено локально):', error);
    } catch (e) {
      console.error('Supabase save failed:', e);
    }
  }
}

/**
 * Realtime-подписка: поменял с телефона — на компьютере обновится
 * само, без перезагрузки страницы. Возвращает функцию отписки.
 */
export function subscribeToState(onChange) {
  if (!supabase) return () => {};

  const channel = supabase
    .channel('app_state_changes')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'app_state', filter: `id=eq.${ROW_ID}` },
      (payload) => {
        if (payload.new?.state) onChange(payload.new.state);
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

export const storageMode = isConfigured ? 'supabase' : 'local';
