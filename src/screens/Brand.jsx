/* Бренд + настройки: лого, рубрики контента, цвета, бэкап данных */
import React, { useRef, useState } from "react";
import CONFIG from "../config";
import { useStore } from "../store";
import { Card, PageHeader, SectionTitle, BoneLogo, EditableText, NumInput, Button, useConfirm, fieldSm } from "../ui";
import { pillarsWith } from "../lib/domain";
import { cloudEnabled, runServerTask, signOut } from "../lib/storage";
import { reloadStats } from "../lib/stats";

/* Разделы, которые убраны из интерфейса. Данные лежат в базе и попадают в бэкап. */
const RETIRED = {
  audience: "Рост (подписчики)",
  goals: "Цели",
  trends: "Тренды",
  insights: "Инсайты аудитории",
  reflections: "Дневник",
  retention: "Разборы видео",
  upgrades: "Апгрейды",
  incomeSources: "Источники дохода",
  packs: "Bonepacks",
  packsRoadmap: "План Bonepacks",
  packsFeedback: "Фидбек Bonepacks",
  customWeeklyGoals: "Свои недельные цели",
};

export default function Brand() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Бренд" subtitle="Активы bone.aep и настройки" />

      <Card className="p-8 flex flex-col items-center gap-3">
        <BoneLogo height={40} showTagline />
        <a href={`https://${CONFIG.website}`} target="_blank" rel="noreferrer" className="text-[13px] text-accent2">{CONFIG.website}</a>
      </Card>

      <Pillars />

      <SectionTitle>Соцсети</SectionTitle>
      <Card className="divide-y divide-white/[0.05]">
        {CONFIG.social.map((s) => (
          <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="flex items-center justify-between px-4 py-3">
            <span className="text-[14px] text-ink">{s.label}</span>
            <span className="text-[13px] text-accent2">{s.handle} ↗</span>
          </a>
        ))}
      </Card>

      <SectionTitle>Цвета <span className="text-[12px] text-mute font-normal">· нажми, чтобы скопировать</span></SectionTitle>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {[...CONFIG.brandColors.primary, ...CONFIG.brandColors.secondary].map((c) => <Swatch key={c.hex} color={c} />)}
      </div>

      <SectionTitle>Типографика</SectionTitle>
      <Card className="p-4 flex flex-col gap-3">
        {[
          { label: "Основной", value: CONFIG.typography.display, sample: "bone.aep — основной текст", cls: "text-[20px] font-medium tracking-tight" },
          { label: "Второй", value: CONFIG.typography.body, sample: "Подписи и описания", cls: "text-[14px] font-light" },
          { label: "Цифры", value: CONFIG.typography.numbers, sample: "$8,094 · 1,100", cls: "num text-[16px]" },
          { label: "Акцент", value: CONFIG.typography.accent, sample: CONFIG.tagline, cls: "text-[16px] italic", font: "'Playfair Display', serif" },
        ].map((t) => (
          <div key={t.label} className="flex flex-col gap-1 pb-3 border-b border-white/[0.05] last:border-0 last:pb-0">
            <div className="flex justify-between gap-3 text-[11px]">
              <span className="uppercase tracking-wider text-mute">{t.label}</span>
              <span className="text-sub text-right">{t.value}</span>
            </div>
            <span className={`text-ink ${t.cls}`} style={t.font ? { fontFamily: t.font } : undefined}>{t.sample}</span>
          </div>
        ))}
      </Card>

      <SectionTitle>Правила логотипа</SectionTitle>
      <Card className="p-4 flex flex-col gap-2">
        {CONFIG.logoRules.map((rule, i) => (
          <div key={i} className="flex gap-2.5 text-[13px]">
            <span className="num text-accent2">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-sub leading-relaxed">{rule}</span>
          </div>
        ))}
      </Card>

      <Card className="p-4">
        <div className="text-[14px] font-medium text-ink mb-1">Видение</div>
        <p className="text-[14px] text-sub leading-relaxed">{CONFIG.brand.vision}</p>
      </Card>

      {cloudEnabled && <Automation />}
      <Backup />
    </div>
  );
}

function Pillars() {
  const { data, setPillar } = useStore();
  const pillars = pillarsWith(data.pillarOverrides);
  const total = pillars.reduce((s, p) => s + (Number(p.target) || 0), 0);

  // Фактический баланс по опубликованным роликам
  const published = data.content.filter((c) => c.status === "Опубликовано");
  const share = (id) => (published.length ? Math.round((published.filter((c) => c.pillarId === id).length / published.length) * 100) : 0);

  return (
    <>
      <SectionTitle right={<span className={`num text-[12px] ${total === 100 ? "text-mute" : "text-warn"}`}>план {total}%</span>}>
        Рубрики контента
      </SectionTitle>
      <Card className="p-4 flex flex-col gap-4">
        {published.length > 0 && (
          <div className="flex w-full h-2 rounded-full overflow-hidden bg-white/[0.06]">
            {pillars.map((p) => <div key={p.id} style={{ width: `${share(p.id)}%`, background: p.color }} />)}
          </div>
        )}
        {pillars.map((p) => (
          <div key={p.id} className="flex flex-col gap-1">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: p.color }} />
              <EditableText value={p.name} onSave={(v) => setPillar(p.id, { name: v || p.name })} className="text-[15px] font-medium text-ink flex-1" />
              <span className="num text-[12px] text-mute">факт {share(p.id)}% · план</span>
              <NumInput value={p.target} onCommit={(v) => setPillar(p.id, { target: Number(v) || 0 })} className={`${fieldSm} w-12 text-right text-ink`} />
            </div>
            <EditableText value={p.desc} onSave={(v) => setPillar(p.id, { desc: v })} className="text-[13px] text-mute pl-5" placeholder="+ что сюда относится" />
          </div>
        ))}
      </Card>
    </>
  );
}

function Swatch({ color }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try { await navigator.clipboard.writeText(color.hex); setCopied(true); setTimeout(() => setCopied(false), 1200); } catch { /* нет доступа */ }
      }}
      className="flex items-center gap-3 p-3 rounded-xl bg-card border border-white/[0.06] text-left"
    >
      <span className="w-10 h-10 rounded-lg flex-shrink-0 border border-line" style={{ background: color.hex }} />
      <span className="flex flex-col flex-1 min-w-0">
        <span className="text-[14px] text-ink">{color.name}</span>
        <span className="num text-[12px] text-mute">{color.hex} · {color.pantone}</span>
      </span>
      <span className={`text-[12px] ${copied ? "text-ok" : "text-mute"}`}>{copied ? "✓" : "copy"}</span>
    </button>
  );
}

function Backup() {
  const { data, exportData, importData } = useStore();
  const confirm = useConfirm();
  const fileRef = useRef(null);

  const retired = Object.entries(RETIRED)
    .map(([key, label]) => ({ label, n: Array.isArray(data[key]) ? data[key].length : 0 }))
    .filter((x) => x.n > 0);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const ok = await confirm({
      title: "Загрузить из файла?",
      message: "Текущие данные заменятся содержимым файла. Сначала скачай бэкап, если не уверен.",
      confirmLabel: "Загрузить",
    });
    if (!ok) return;
    if (!importData(await file.text())) {
      await confirm({ title: "Не получилось", message: "Файл повреждён или это не бэкап Bone OS.", confirmLabel: "Ок", alert: true, danger: false });
    }
  };

  return (
    <>
      <SectionTitle>Данные</SectionTitle>
      <Card className="p-4 flex flex-col gap-3">
        <p className="text-[13px] text-sub leading-relaxed">
          Всё хранится в Supabase и копией в этом браузере. Бэкап — файл со всеми данными на случай, если что-то случится с базой.
        </p>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={exportData}>↓ Скачать бэкап</Button>
          <Button variant="outline" className="flex-1" onClick={() => fileRef.current?.click()}>↑ Загрузить</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={onFile} className="hidden" />
        </div>
        {retired.length > 0 && (
          <p className="text-[12px] text-mute leading-relaxed">
            Старые разделы убраны из интерфейса, но их записи не удалены и есть в бэкапе:{" "}
            {retired.map((r) => `${r.label} (${r.n})`).join(", ")}.
          </p>
        )}
      </Card>
    </>
  );
}

function Automation() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");

  const run = async (task) => {
    setBusy(task);
    setMsg("");
    const r = await runServerTask(task);
    setBusy("");
    if (!r.ok) return setMsg(r.error);
    if (task === "stats") {
      await reloadStats();
      const s = r.stats || {};
      setMsg(s.error ? `Ошибка: ${s.error}` : s.skipped ? s.skipped : `Обновлено роликов: ${s.updated}`);
    } else {
      const s = r.remind || {};
      setMsg(s.error ? `Ошибка: ${s.error}` : s.skipped ? s.skipped : "Сводка отправлена в Telegram ✓");
    }
  };

  return (
    <>
      <SectionTitle>Автоматика</SectionTitle>
      <Card className="p-4 flex flex-col gap-3">
        <p className="text-[13px] text-sub leading-relaxed">
          Каждое утро сервер обновляет просмотры YouTube по ссылкам в карточках роликов и присылает сводку в Telegram: горящие дедлайны, неоплаченное, ролики на ближайшие дни.
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button variant="ghost" onClick={() => run("stats")}>{busy === "stats" ? "Обновляю…" : "Обновить просмотры"}</Button>
          <Button variant="ghost" onClick={() => run("remind")}>{busy === "remind" ? "Отправляю…" : "Тест напоминания"}</Button>
        </div>
        {msg && <p className="text-[13px] text-accent2 break-words">{msg}</p>}
        <div className="pt-3 border-t border-white/[0.05] flex justify-end">
          <Button variant="quiet" onClick={signOut}>Выйти из аккаунта</Button>
        </div>
      </Card>
    </>
  );
}
