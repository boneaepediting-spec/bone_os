/* Общий код серверных функций Vercel (файлы с "_" не становятся адресами). */
import { createClient } from "@supabase/supabase-js";
import CONFIG from "../src/config.js";
import { today, startOfWeek, addDays, daysFromToday, dueLabel, fmtDay, fmtToday } from "../src/lib/dates.js";
import {
  isPublished, isPaid, nextStatus, stepFor, weekFacts, sumByCurrency, makeMoney, platformsOf,
} from "../src/lib/domain.js";

const ROW_ID = "bone-os";

/* Клиент с service role — обходит RLS, поэтому живёт только на сервере */
export function admin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Нет SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY в настройках Vercel");
  return createClient(url, key, { auth: { persistSession: false } });
}

/* Кто вызывает: крон Vercel (CRON_SECRET) или вошедший пользователь (токен Supabase) */
export async function authorize(req, sb) {
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  if (process.env.CRON_SECRET && token === process.env.CRON_SECRET) return "cron";
  const { data, error } = await sb.auth.getUser(token);
  return !error && data?.user ? "user" : null;
}

export async function loadState(sb) {
  const { data, error } = await sb.from("app_state").select("state").eq("id", ROW_ID).maybeSingle();
  if (error) throw new Error(`app_state: ${error.message}`);
  const s = data?.state || {};
  return {
    content: s.content || [],
    projects: s.projects || [],
    tgPosts: s.tgPosts || [],
    outreach: s.outreach || [],
    weeklyTargets: s.weeklyTargets || {},
    settings: s.settings || {},
  };
}

/* ---------- YouTube ---------- */

export function youtubeId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);
  return m ? m[1] : null;
}

export async function refreshYouTube(sb, state) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return { skipped: "Нет YOUTUBE_API_KEY" };

  const items = state.content
    .map((c) => ({ id: c.id, url: c.links?.YouTube, vid: youtubeId(c.links?.YouTube) }))
    .filter((x) => x.vid);
  if (items.length === 0) return { updated: 0 };

  const rows = [];
  for (let i = 0; i < items.length; i += 50) {
    const chunk = items.slice(i, i + 50);
    const ids = chunk.map((x) => x.vid).join(",");
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ids}&key=${key}`);
    const body = await res.json();
    if (!res.ok) throw new Error(`YouTube: ${body.error?.message || res.status}`);
    const byVid = new Map((body.items || []).map((v) => [v.id, v.statistics || {}]));
    chunk.forEach((x) => {
      const st = byVid.get(x.vid);
      if (!st) return;
      rows.push({
        content_id: x.id,
        platform: "YouTube",
        url: x.url,
        views: Number(st.viewCount) || 0,
        likes: st.likeCount !== undefined ? Number(st.likeCount) : null,
        comments: st.commentCount !== undefined ? Number(st.commentCount) : null,
        fetched_at: new Date().toISOString(),
      });
    });
  }
  if (rows.length) {
    const { error } = await sb.from("video_stats").upsert(rows);
    if (error) throw new Error(`video_stats: ${error.message}`);
  }
  return { updated: rows.length };
}

/* ---------- Сводка в Telegram ---------- */

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function buildDigest(state) {
  const { content, projects, tgPosts, outreach, weeklyTargets, settings } = state;
  const money = makeMoney(settings);
  const lines = [`<b>Bone OS · ${fmtToday()}</b>`];

  const urgent = projects
    .filter((p) => !isPaid(p) && !p.archived && p.deadline && p.status !== "Сдано")
    .map((p) => ({ p, days: daysFromToday(p.deadline) }))
    .filter((x) => x.days !== null && x.days <= 3)
    .sort((a, b) => a.days - b.days);
  const awaiting = projects.filter((p) => !isPaid(p) && !p.archived && p.status === "Сдано");

  if (urgent.length || awaiting.length) {
    lines.push("", "<b>Клиенты</b>");
    urgent.forEach(({ p, days }) =>
      lines.push(`${days < 0 ? "🔴" : days === 0 ? "🟠" : "•"} ${esc(p.client)}${p.videoTitle ? ` — ${esc(p.videoTitle)}` : ""}: ${dueLabel(days)}`)
    );
    if (awaiting.length) {
      lines.push(`💸 Ждут оплаты: ${awaiting.map((p) => esc(p.client)).join(", ")} — ${money.fmt(sumByCurrency(awaiting))}`);
    }
  }

  const planned = content
    .filter((c) => !isPublished(c) && c.date)
    .map((c) => ({ c, days: daysFromToday(c.date) }))
    .filter((x) => x.days !== null && x.days <= 2)
    .sort((a, b) => a.days - b.days);
  if (planned.length) {
    lines.push("", "<b>Контент</b>");
    planned.forEach(({ c, days }) => {
      const when = days < 0 ? dueLabel(days) : days <= 1 ? dueLabel(days) : fmtDay(c.date);
      lines.push(`${days < 0 ? "🔴" : "•"} ${esc(c.title)} — ${esc(c.status)}, ${when}\n   → ${esc(stepFor(c.status))}`);
    });
  }

  const from = startOfWeek();
  const facts = weekFacts({ content, tgPosts, outreach }, from, addDays(from, 6));
  const targets = { ...Object.fromEntries(CONFIG.weeklyGoals.map((g) => [g.id, g.target])), ...weeklyTargets };
  lines.push(
    "",
    `<b>Неделя:</b> ${CONFIG.weeklyGoals.map((g) => `${g.label.toLowerCase()} ${facts[g.id] || 0}/${targets[g.id] || 0}`).join(" · ")}`
  );

  if (!urgent.length && !awaiting.length && !planned.length) {
    const ideas = content.filter((c) => c.status === "Идея" && !c.date).length;
    lines.splice(1, 0, "", `Ничего не горит. Идей в запасе: ${ideas} — возьми одну и поставь дату.`);
  }

  return lines.join("\n");
}

export async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { skipped: "Нет TELEGRAM_BOT_TOKEN" };

  let chatId = process.env.TELEGRAM_CHAT_ID;
  if (!chatId) {
    // Подсказка: напиши боту /start — и chat id найдётся здесь
    const upd = await (await fetch(`https://api.telegram.org/bot${token}/getUpdates`)).json();
    const last = (upd.result || []).reverse().find((u) => u.message?.chat?.id);
    if (!last) return { skipped: "Нет TELEGRAM_CHAT_ID. Напиши боту /start и запусти ещё раз." };
    chatId = String(last.message.chat.id);
    return { skipped: `Добавь в Vercel TELEGRAM_CHAT_ID=${chatId} и сделай Redeploy`, chatId };
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  const body = await res.json();
  if (!body.ok) throw new Error(`Telegram: ${body.description || res.status}`);
  return { sent: true };
}

export { today, platformsOf };
