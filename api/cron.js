/* /api/cron — раз в день (vercel.json) обновляет статистику YouTube и шлёт
   сводку в Telegram. Можно вызвать вручную из приложения:
   ?task=stats — только статистика, ?task=remind — только сводка. */
import { admin, authorize, loadState, refreshYouTube, buildDigest, sendTelegram } from "./_lib.js";

export default async function handler(req, res) {
  try {
    const sb = admin();
    const who = await authorize(req, sb);
    if (!who) return res.status(401).json({ error: "Нет доступа" });

    const task = req.query?.task || "all";
    const state = await loadState(sb);
    const result = {};

    if (task === "all" || task === "stats") {
      try {
        result.stats = await refreshYouTube(sb, state);
      } catch (e) {
        result.stats = { error: e.message };
      }
    }
    if (task === "all" || task === "remind") {
      try {
        result.remind = await sendTelegram(buildDigest(state));
      } catch (e) {
        result.remind = { error: e.message };
      }
    }
    return res.status(200).json(result);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
