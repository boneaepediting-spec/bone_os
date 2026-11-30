/* Настройки: аккаунт, недельный план, курсы, автоматика, данные */
import React, { useEffect, useRef, useState } from "react";
import CONFIG from "../config";
import { useStore } from "../store";
import { Card, PageHeader, SectionTitle, Button, Chip, Label, NumInput, useConfirm, field, fieldSm } from "../ui";
import { Icon, IconTile } from "../icons";
import { cloudEnabled, getSession, setNewPassword, runServerTask, signOut } from "../lib/storage";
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

export default function Settings() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Настройки" />
      <div className="columns-1 lg:columns-2 gap-4">
        <Brick><Account /></Brick>
        <Brick><Week /></Brick>
        <Brick><Rates /></Brick>
        {cloudEnabled && <Brick><Automation /></Brick>}
        <Brick><Backup /></Brick>
      </div>
    </div>
  );
}

function Brick({ children }) {
  return <div className="break-inside-avoid mb-4 flex flex-col gap-3">{children}</div>;
}

/* ---------- Аккаунт ---------- */

function Account() {
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (cloudEnabled) getSession().then((s) => setEmail(s?.user?.email || ""));
  }, []);

  return (
    <>
      <SectionTitle icon="clients">Аккаунт</SectionTitle>
      <Card className="divide-y divide-white/[0.05]">
        <div className="flex items-center gap-3 px-4 py-3.5">
          <IconTile name="clients" tone="#9146FF" size={36} />
          <div className="min-w-0 flex-1">
            <div className="text-[14px] text-ink truncate">{cloudEnabled ? email || "…" : "Без аккаунта"}</div>
            <div className="text-[12px] text-sub">{cloudEnabled ? "Supabase" : "Данные только в этом браузере"}</div>
          </div>
        </div>

        {cloudEnabled && (
          <>
            <button onClick={() => setOpen((s) => !s)} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
              <IconTile name="settings" tone="#6E8CFF" size={36} />
              <span className="flex-1 text-[14px] text-ink">Сменить пароль</span>
              <Icon name="chevron" size={16} className={`text-mute transition-transform ${open ? "rotate-90" : ""}`} />
            </button>
            {open && <ChangePassword onDone={() => setOpen(false)} />}

            <button onClick={signOut} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
              <IconTile name="logout" tone="#E06B6B" size={36} />
              <span className="flex-1 text-[14px] text-bad">Выйти</span>
            </button>
          </>
        )}
      </Card>
    </>
  );
}

function ChangePassword({ onDone }) {
  const [pass, setPass] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (pass.length < 6) return setError("Минимум 6 символов");
    if (pass !== again) return setError("Пароли не совпадают");
    setBusy(true);
    const err = await setNewPassword(pass);
    setBusy(false);
    if (err) return setError(err);
    setOk(true);
    setPass("");
    setAgain("");
    setTimeout(onDone, 1500);
  };

  return (
    <form onSubmit={submit} className="px-4 py-3.5 flex flex-col gap-2.5 animate-rise">
      <input type="password" autoComplete="new-password" placeholder="Новый пароль" value={pass} onChange={(e) => setPass(e.target.value)} className={field} autoFocus />
      <input type="password" autoComplete="new-password" placeholder="Ещё раз" value={again} onChange={(e) => setAgain(e.target.value)} className={field} />
      {error && <p className="text-[13px] text-bad">{error}</p>}
      {ok && <p className="text-[13px] text-ok flex items-center gap-2"><Icon name="check" size={15} />Пароль изменён</p>}
      <Button type="submit" disabled={busy} className="py-2.5">{busy ? "…" : "Сохранить"}</Button>
    </form>
  );
}

/* ---------- Неделя ---------- */

const WEEK = { videos: ["video", "#EE6FA8"], tg_posts: ["send", "#3CC6B0"], outreach: ["chat", "#6E8CFF"] };

function Week() {
  const { data, setObjectField } = useStore();
  return (
    <>
      <SectionTitle icon="calendar">План на неделю</SectionTitle>
      <Card className="divide-y divide-white/[0.05]">
        {CONFIG.weeklyGoals.map((g) => (
          <div key={g.id} className="flex items-center gap-3 px-4 py-3">
            <IconTile name={WEEK[g.id][0]} tone={WEEK[g.id][1]} size={36} />
            <span className="flex-1 text-[14px] text-ink">{g.label}</span>
            <NumInput
              value={data.weeklyTargets[g.id]}
              onCommit={(v) => setObjectField("weeklyTargets", g.id, Number(v) || 0)}
              className={`${fieldSm} w-14 text-center text-ink`}
            />
          </div>
        ))}
      </Card>
    </>
  );
}

/* ---------- Курсы ---------- */

function Rates() {
  const { data, setRate, setObjectField } = useStore();
  const { ratesPLN, baseCurrency } = data.settings;
  const list = CONFIG.clientCurrencies.filter((c) => c !== "PLN" && c !== "Другое");

  return (
    <>
      <SectionTitle icon="coin" right={<span className="text-[12px] text-mute">zł за 1</span>}>Курсы</SectionTitle>
      <Card className="p-4 flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          {list.map((c) => (
            <label key={c} className="flex flex-col gap-1">
              <Label>{c}</Label>
              <NumInput value={ratesPLN[c] ?? ""} placeholder="—" onCommit={(v) => setRate(c, v)} className={`${fieldSm} w-full text-ink`} />
            </label>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[13px] text-sub">Итоги в</span>
          {["USD", "EUR", "PLN"].map((c) => (
            <Chip key={c} active={baseCurrency === c} onClick={() => setObjectField("settings", "baseCurrency", c)}>{c}</Chip>
          ))}
        </div>
      </Card>
    </>
  );
}

/* ---------- Автоматика ---------- */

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
      <SectionTitle icon="refresh">Автоматика</SectionTitle>
      <Card className="divide-y divide-white/[0.05]">
        <button onClick={() => run("stats")} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
          <IconTile name="eye" tone="#EE6FA8" size={36} />
          <span className="flex-1 text-[14px] text-ink">Обновить просмотры YouTube</span>
          {busy === "stats" ? <span className="text-mute">…</span> : <Icon name="refresh" size={16} className="text-mute" />}
        </button>
        <button onClick={() => run("remind")} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
          <IconTile name="bell" tone="#3CC6B0" size={36} />
          <span className="flex-1 text-[14px] text-ink">Тест сводки в Telegram</span>
          {busy === "remind" ? <span className="text-mute">…</span> : <Icon name="send" size={16} className="text-mute" />}
        </button>
        {msg && <p className="px-4 py-3 text-[13px] text-accent2 break-words">{msg}</p>}
      </Card>
    </>
  );
}

/* ---------- Данные ---------- */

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
      <SectionTitle icon="archive">Данные</SectionTitle>
      <Card className="divide-y divide-white/[0.05]">
        <button onClick={exportData} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
          <IconTile name="download" tone="#9146FF" size={36} />
          <span className="flex-1 text-[14px] text-ink">Скачать бэкап</span>
        </button>
        <button onClick={() => fileRef.current?.click()} className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
          <IconTile name="upload" tone="#D9A03B" size={36} />
          <span className="flex-1 text-[14px] text-ink">Загрузить из файла</span>
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={onFile} className="hidden" />
        {retired.length > 0 && (
          <p className="px-4 py-3 text-[12px] text-mute leading-relaxed">
            В бэкапе также: {retired.map((r) => `${r.label} (${r.n})`).join(", ")}.
          </p>
        )}
      </Card>
    </>
  );
}
