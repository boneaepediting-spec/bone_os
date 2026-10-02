/* Хранилище: Supabase (одна JSON-строка в таблице app_state) + localStorage.
   Здесь только транспорт. Решения «что кому перезаписывать» — в store.jsx. */
import { createClient } from "@supabase/supabase-js";

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(URL && KEY);
const supabase = cloudEnabled ? createClient(URL, KEY) : null;

const ROW_ID = "bone-os";
const LOCAL_KEY = "bone-os-state-v1";
const BACKUP_KEY = "bone-os-cloud-backup";

// ID вкладки — чтобы не применять собственное эхо из realtime
const CLIENT_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

const strip = (state) => {
  if (!state || typeof state !== "object") return null;
  const { __writer, ...rest } = state;
  return rest;
};

export function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? strip(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveLocal(state) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("localStorage write failed:", e);
  }
}

/* Копия облачных данных перед тем, как их перезапишут офлайн-правки */
export function backupCloudCopy(state) {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: new Date().toISOString(), state }));
  } catch {
    // нет места — не критично
  }
}

/* { ok: true, state } — облако ответило (state может быть null: строки ещё нет)
   { ok: false } — облако недоступно, ответу верить нельзя */
export async function fetchCloud() {
  if (!supabase) return { ok: false };
  try {
    const { data, error } = await supabase
      .from("app_state")
      .select("state")
      .eq("id", ROW_ID)
      .maybeSingle();
    if (error) {
      console.error("Supabase: чтение не удалось", error);
      return { ok: false };
    }
    return { ok: true, state: strip(data?.state) };
  } catch (e) {
    console.error("Supabase: чтение не удалось", e);
    return { ok: false };
  }
}

export async function pushCloud(state) {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from("app_state")
      .upsert({ id: ROW_ID, state: { ...state, __writer: CLIENT_ID }, updated_at: new Date().toISOString() });
    if (error) {
      console.error("Supabase: запись не удалась (данные есть локально)", error);
      return false;
    }
    return true;
  } catch (e) {
    console.error("Supabase: запись не удалась (данные есть локально)", e);
    return false;
  }
}

/* Изменения с других устройств. Своё эхо отбрасываем. */
export function subscribeCloud(onRemote) {
  if (!supabase) return () => {};
  const channel = supabase
    .channel("app_state_changes")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "app_state", filter: `id=eq.${ROW_ID}` },
      (payload) => {
        const incoming = payload.new?.state;
        if (!incoming || incoming.__writer === CLIENT_ID) return;
        onRemote(strip(incoming));
      }
    )
    .subscribe();
  return () => supabase.removeChannel(channel);
}
