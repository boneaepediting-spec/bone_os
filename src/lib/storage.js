/* Хранилище: Supabase (одна JSON-строка в таблице app_state) + localStorage.
   Здесь только транспорт. Решения «что кому перезаписывать» — в store.jsx. */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const cloudEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);
export const supabase = cloudEnabled ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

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

export function clearLocal() {
  try {
    localStorage.removeItem(LOCAL_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch {
    // ignore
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

/* ---------- Вход ---------- */

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthChange(cb) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => cb(session, event));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? error.message : null;
}

/* Письмо со ссылкой для сброса пароля. Ссылка ведёт обратно на этот же сайт —
   адрес должен быть в Supabase → Authentication → URL Configuration → Redirect URLs. */
export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  return error ? error.message : null;
}

export async function setNewPassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  return error ? error.message : null;
}

export async function signOut() {
  clearLocal();
  if (supabase) await supabase.auth.signOut();
}

/* ---------- Картинки раскадровки (Supabase Storage) ---------- */

const BUCKET = "bone-os";
const signedCache = new Map(); // path -> { url, until }

export const isStoredImage = (v) => typeof v === "string" && v.startsWith("storage:");

/* Загружает картинку, возвращает ссылку вида "storage:<путь>" для хранения в данных.
   Без облака — null (вызывающий оставит картинку внутри данных). */
export async function uploadImage(blob) {
  if (!supabase) return null;
  const path = `shots/${new Date().toISOString().slice(0, 7)}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) {
    console.error("Storage: загрузка не удалась", error);
    return null;
  }
  return `storage:${path}`;
}

/* Временная ссылка на приватную картинку (кэш на час) */
export async function imageUrl(ref) {
  if (!isStoredImage(ref)) return ref;
  if (!supabase) return null;
  const path = ref.slice("storage:".length);
  const cached = signedCache.get(path);
  if (cached && cached.until > Date.now()) return cached.url;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error) return null;
  signedCache.set(path, { url: data.signedUrl, until: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

export async function deleteImage(ref) {
  if (!isStoredImage(ref) || !supabase) return;
  await supabase.storage.from(BUCKET).remove([ref.slice("storage:".length)]);
}

/* ---------- Статистика видео и серверные задачи ---------- */

export async function fetchVideoStats() {
  if (!supabase) return [];
  const { data, error } = await supabase.from("video_stats").select("*");
  if (error) {
    console.warn("video_stats недоступна (выполни supabase/schema.sql):", error.message);
    return [];
  }
  return data || [];
}

/* Запуск серверной задачи (/api/cron) от имени вошедшего пользователя */
export async function runServerTask(task) {
  const session = await getSession();
  if (!session) return { ok: false, error: "Нет входа" };
  try {
    const res = await fetch(`/api/cron?task=${encodeURIComponent(task)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const body = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, ...body } : { ok: false, error: body.error || `Ошибка ${res.status}` };
  } catch (e) {
    return { ok: false, error: "Сервер недоступен (локально /api не работает — только на Vercel)" };
  }
}
