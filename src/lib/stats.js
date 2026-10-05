/* Статистика видео из таблицы video_stats (заполняет сервер). Общий кэш на всё приложение. */
import { useEffect, useState } from "react";
import { fetchVideoStats } from "./storage";

let cache = null;
const listeners = new Set();

export async function reloadStats() {
  const rows = await fetchVideoStats();
  const map = {};
  rows.forEach((r) => {
    (map[r.content_id] = map[r.content_id] || {})[r.platform] = r;
  });
  cache = map;
  listeners.forEach((fn) => fn(map));
  return map;
}

/* { [contentId]: { YouTube: { views, likes, comments, fetched_at } } } */
export function useVideoStats() {
  const [stats, setStats] = useState(cache || {});
  useEffect(() => {
    listeners.add(setStats);
    if (!cache) reloadStats();
    return () => listeners.delete(setStats);
  }, []);
  return stats;
}

export const totalViews = (byPlatform) =>
  Object.values(byPlatform || {}).reduce((s, r) => s + (Number(r.views) || 0), 0);

export function fmtViews(n) {
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  if (v < 1e6) return `${(v / 1000).toFixed(v < 10000 ? 1 : 0).replace(".", ",")} тыс`;
  return `${(v / 1e6).toFixed(1).replace(".", ",")} млн`;
}
