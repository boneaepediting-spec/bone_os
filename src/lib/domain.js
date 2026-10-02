/* Предметная логика: что считать опубликованным, сколько денег, что делать дальше. */
import CONFIG from "../config";
import { today, parseDay, dayIn, daysFromToday } from "./dates";

export const uid = (prefix) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ---------- Контент ---------- */

// Старые записи хранили одну площадку в c.platform
export const platformsOf = (c) =>
  Array.isArray(c.platforms) ? c.platforms : c.platform ? [c.platform] : [];

export const isPublished = (c) => c.status === "Опубликовано";
export const pubDate = (c) => c.publishedDate || c.date || "";

export const statusIndex = (s) => CONFIG.statuses.findIndex((x) => x.id === s);
export const nextStatus = (s) => {
  const i = statusIndex(s);
  return i >= 0 && i < CONFIG.statuses.length - 1 ? CONFIG.statuses[i + 1].id : null;
};
export const stepFor = (s) => CONFIG.statuses.find((x) => x.id === s)?.step || "";

/* Патч для смены статуса: при публикации фиксируем дату */
export function statusPatch(item, status) {
  const patch = { status };
  if (status === "Опубликовано") {
    const t = today();
    if (!item.publishedDate) patch.publishedDate = t;
    if (!item.date) patch.date = t;
  }
  return patch;
}

export function pillarsWith(overrides = {}) {
  return CONFIG.pillars.map((p) => ({ ...p, ...(overrides[p.id] || {}) }));
}

export function newContent(fields = {}) {
  return {
    title: "",
    hook: "",
    format: "short",
    platforms: [...CONFIG.shortPlatforms],
    pillarId: CONFIG.pillars[0].id,
    status: "Идея",
    date: "",
    createdAt: today(),
    ...fields,
  };
}

/* ---------- Деньги ---------- */

const CURRENCY_SIGN = { USD: "$", PLN: "zł", RUB: "₽" };

export function fmtMoney(amount, currency = "USD") {
  const n = Math.round(Number(amount) || 0).toLocaleString("ru-RU");
  if (currency === "USD") return `$${n}`;
  return `${n} ${CURRENCY_SIGN[currency] || currency || ""}`.trim();
}

/* Суммы по валютам — нельзя складывать доллары со злотыми */
export function sumByCurrency(projects) {
  const out = {};
  projects.forEach((p) => {
    const cur = p.currency || "USD";
    out[cur] = (out[cur] || 0) + (Number(p.payment) || 0);
  });
  return out;
}

/* "$1 200 + 300 zł" */
export function fmtTotals(totals) {
  const entries = Object.entries(totals).filter(([, v]) => v);
  if (entries.length === 0) return fmtMoney(0);
  entries.sort(([a], [b]) => (a === "USD" ? -1 : b === "USD" ? 1 : a.localeCompare(b)));
  return entries.map(([cur, v]) => fmtMoney(v, cur)).join(" + ");
}

export const isPaid = (p) => Boolean(p.paid) || p.status === "Оплачено";

/* Оплату и статус «Оплачено» держим согласованными */
export function projectStatusPatch(p, status) {
  if (status === "Оплачено") return { status, paid: true, paidDate: p.paidDate || today() };
  if (isPaid(p)) return { status, paid: false };
  return { status };
}

export function togglePaidPatch(p) {
  if (isPaid(p)) return { paid: false, status: p.status === "Оплачено" ? "Сдано" : p.status };
  return { paid: true, status: "Оплачено", paidDate: p.paidDate || today() };
}

/* ---------- Неделя ---------- */

export function weekFacts({ content, tgPosts, outreach }, from, to) {
  return {
    videos: content.filter((c) => isPublished(c) && dayIn(pubDate(c), from, to)).length,
    tg_posts: tgPosts.filter((p) => p.status === "Опубликовано" && dayIn(p.date, from, to)).length,
    outreach: outreach.filter((o) => o.status !== "new" && dayIn(o.date, from, to)).length,
  };
}

/* ---------- Клиенты ---------- */

export function projectUrgency(p) {
  if (isPaid(p) || p.archived) return null;
  const days = daysFromToday(p.deadline);
  return days;
}

export { parseDay };
