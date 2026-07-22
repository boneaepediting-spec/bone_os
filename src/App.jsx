import React, { createContext, useContext, useState, useMemo, useEffect, useRef } from "react";
import CONFIG from "./config/brand";
import { StoreProvider, useStore } from "./hooks/useStore";

/* ============================================================
   BRAND ASSETS — лого-кость как inline SVG
   ============================================================ */
/* Фирменная кость bone.aep — наклонённая, как в брендбуке */
function BoneIcon({ size = 24, color = "#9146FF" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-18 32 32)">
        <rect x="26" y="14" width="12" height="36" rx="6" fill={color} />
        <circle cx="25" cy="16" r="8.5" fill={color} />
        <circle cx="39" cy="16" r="8.5" fill={color} />
        <circle cx="25" cy="48" r="8.5" fill={color} />
        <circle cx="39" cy="48" r="8.5" fill={color} />
      </g>
    </svg>
  );
}

/* Полный логотип-лого: кость + "bone.aep" + фиолетовая точка */
function BoneLogo({ height = 26, showTagline = false }) {
  return (
    <div className="flex items-center gap-2" style={{ lineHeight: 1 }}>
      <BoneIcon size={height} color="#9146FF" />
      <div className="flex flex-col" style={{ gap: "1px" }}>
        <span style={{ fontSize: height * 0.82, fontWeight: 700, color: "#EDEDEF", letterSpacing: "-0.03em", lineHeight: 1 }}>
          bone<span style={{ color: "#9146FF" }}>.</span>aep
        </span>
        {showTagline && (
          <span style={{ fontSize: height * 0.32, fontWeight: 300, color: "#8A8A8F", letterSpacing: "0.02em", lineHeight: 1 }}>
            makes video better
          </span>
        )}
      </div>
    </div>
  );
}


function daysUntil(dateStr) {
  const diff = new Date(dateStr) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function pillarById(id) {
  return CONFIG.pillars.find((p) => p.id === id);
}

/* ============================================================
   SHARED UI PRIMITIVES
   ============================================================ */
/* ============================================================
   CONFIRM DIALOG — подтверждение удаления
   ============================================================ */
const ConfirmContext = createContext(null);

function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  const confirm = (opts) =>
    new Promise((resolve) => {
      setDialog({
        title: opts.title || "Удалить?",
        message: opts.message || "Это действие нельзя отменить.",
        confirmLabel: opts.confirmLabel || "Удалить",
        onResolve: resolve,
      });
    });

  const close = (result) => {
    if (dialog) dialog.onResolve(result);
    setDialog(null);
  };

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === "Escape") close(false);
      if (e.key === "Enter") close(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <div
          onClick={() => close(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 3, 20, 0.7)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: "20px",
            animation: "fadeIn 0.15s ease",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl w-full"
            style={{
              maxWidth: "340px",
              background: "#1B0E2E",
              border: "1px solid #3A2459",
              padding: "24px",
              boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
              animation: "scaleIn 0.15s ease",
            }}
          >
            <div className="text-base mb-2" style={{ color: "#EDEDEF", fontWeight: 600 }}>
              {dialog.title}
            </div>
            <p className="text-sm mb-6" style={{ color: "#8A8A8F", lineHeight: 1.5 }}>
              {dialog.message}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => close(false)}
                className="flex-1 text-sm py-2.5 rounded-xl transition-opacity"
                style={{ background: "#0F0518", color: "#8A8A8F", border: "1px solid #3A2459", fontWeight: 500 }}
              >
                Отмена
              </button>
              <button
                onClick={() => close(true)}
                className="flex-1 text-sm py-2.5 rounded-xl transition-opacity"
                style={{ background: "#D96E6E", color: "#0F0518", fontWeight: 600 }}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider");
  return ctx;
}

/* Кнопка удаления с подтверждением — единая для всего приложения */
function DeleteButton({ onDelete, itemName = "запись", className = "" }) {
  const confirm = useConfirm();
  const handle = async (e) => {
    e.stopPropagation();
    const ok = await confirm({
      title: `Удалить ${itemName}?`,
      message: "Это действие нельзя отменить.",
    });
    if (ok) onDelete();
  };
  return (
    <button
      onClick={handle}
      className={`text-xs flex-shrink-0 rounded-md transition-colors ${className}`}
      style={{ color: "#5A5A5F", padding: "4px 6px" }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "#D96E6E")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "#5A5A5F")}
      title="Удалить"
    >
      ✕
    </button>
  );
}

function EditableTitle({ value, onSave, className = "", style = {} }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);

  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      ref.current.select();
    }
  }, [editing]);

  useEffect(() => setDraft(value), [value]);

  const save = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) onSave(trimmed);
    else setDraft(value);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={ref}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
        className={`px-1.5 py-0.5 rounded-md w-full ${className}`}
        style={{ background: "#0F0518", border: "1px solid #9146FF", color: "#EDEDEF", ...style }}
      />
    );
  }

  return (
    <span
      onClick={() => setEditing(true)}
      className={`cursor-text rounded-md px-1.5 py-0.5 -mx-1.5 transition-colors ${className}`}
      style={style}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#0F0518")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      title="Нажми, чтобы изменить"
    >
      {value}
    </span>
  );
}

function EmptyState({ icon = "◦", title, hint }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="text-3xl mb-3" style={{ opacity: 0.35 }}>{icon}</div>
      <div className="text-sm mb-1" style={{ color: "#8A8A8F", fontWeight: 500 }}>{title}</div>
      {hint && <div className="text-xs" style={{ color: "#5A5A5F", maxWidth: "260px", lineHeight: 1.5 }}>{hint}</div>}
    </div>
  );
}

/* Индикатор синхронизации — видно, пишутся ли данные в облако */
function SyncIndicator() {
  const { storageStatus, reconnectStorage } = useStore();
  const [retrying, setRetrying] = useState(false);

  const cfg = {
    cloud: { color: "#5FA86E", label: "Синхронизировано", dot: true },
    offline: { color: "#E06B6B", label: "Нет связи с базой", dot: true },
    local: { color: "#D9A03B", label: "Только этот браузер", dot: true },
  }[storageStatus] || { color: "#635a75", label: "…", dot: false };

  const handleRetry = async () => {
    if (storageStatus === "cloud") return;
    setRetrying(true);
    await reconnectStorage();
    setRetrying(false);
  };

  return (
    <button
      onClick={handleRetry}
      className="flex items-center gap-2 px-3 py-2 rounded-lg w-full"
      style={{ background: "transparent" }}
      title={storageStatus !== "cloud" ? "Нажми, чтобы переподключиться" : "Данные сохраняются в облако"}
    >
      <span
        className="rounded-full flex-shrink-0"
        style={{
          width: "7px", height: "7px", background: cfg.color,
          boxShadow: `0 0 8px ${cfg.color}`,
          animation: retrying ? "pulse 0.8s ease-in-out infinite" : "none",
        }}
      />
      <span className="text-xs" style={{ color: "#635a75" }}>
        {retrying ? "Подключаюсь…" : cfg.label}
      </span>
    </button>
  );
}

/* Кнопка связи между модулями — единый стиль для всех переходов */
function LinkAction({ onClick, children, color = "#9146FF" }) {
  const [done, setDone] = useState(false);
  const handle = (e) => {
    e.stopPropagation();
    onClick();
    setDone(true);
    setTimeout(() => setDone(false), 1600);
  };
  return (
    <button
      onClick={handle}
      className="text-xs px-2.5 py-1.5 rounded-lg font-medium w-full"
      style={{
        background: done ? "#5FA86E20" : `${color}18`,
        color: done ? "#5FA86E" : color,
        border: `1px solid ${done ? "#5FA86E" : color}55`,
      }}
    >
      {done ? "✓ Готово" : children}
    </button>
  );
}

function Card({ children, className = "", style = {} }) {
  return (
    <div
      className={`rounded-2xl border card-hover ${className}`}
      style={{
        background: "linear-gradient(160deg, #1D1030 0%, #180C29 100%)",
        borderColor: "#2E1B47",
        boxShadow: "0 1px 3px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.02)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function ProgressBar({ value, max, color = "#9146FF" }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 100;
  return (
    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#2E1B47" }}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}CC)` }}
      />
    </div>
  );
}

function Badge({ children, color = "#9B93AB", bg = "#2E1B47" }) {
  return (
    <span
      className="text-xs px-2 py-0.5 rounded-md"
      style={{ color, background: bg, fontWeight: 500, letterSpacing: "-0.01em" }}
    >
      {children}
    </span>
  );
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function Dashboard() {
  const { content, projects, audience, audienceGoals } = useStore();
  const latestAudience = [...audience].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(-1)[0] || { tt: 0, tg: 0, yt: 0, ig: 0 };
  const published = content.filter((c) => c.status === "Опубликовано").length;
  const daysLeft = daysUntil(CONFIG.brand.deadline);

  const pillarCounts = useMemo(() => {
    const total = content.length || 1;
    return CONFIG.pillars.map((p) => {
      const count = content.filter((c) => c.pillarId === p.id).length;
      return { ...p, actual: Math.round((count / total) * 100), count };
    });
  }, [content]);

  const todayFocus = content
    .filter((c) => c.status !== "Опубликовано")
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-5 pb-24">
      <div className="px-1 flex items-center gap-3">
        <BoneIcon size={34} color="#9146FF" />
        <div>
          <h1 style={{ color: "#F0EEF5" }}>{CONFIG.brand.name}</h1>
          <p className="text-sm mt-0.5" style={{ color: "#9B93AB" }}>
            {CONFIG.brand.seasonGoal} · <span className="num" style={{ color: "#9146FF" }}>{daysLeft} дней</span> до 31 авг
          </p>
        </div>
      </div>

      {/* Метрики роста — живые данные */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-1">
        {[
          { key: "tg", label: "Telegram", color: "#9146FF" },
          { key: "ig", label: "Instagram", color: "#5FA86E" },
          { key: "tt", label: "TikTok", color: "#6E9CD9" },
          { key: "yt", label: "YouTube", color: "#B07FD9" },
        ].map((p) => {
          const val = Number(latestAudience[p.key]) || 0;
          const goal = audienceGoals[p.key];
          return (
            <Card key={p.key} className="p-3">
              <div className="text-sm mb-2" style={{ color: "#9B93AB" }}>{p.label}</div>
              <div className="num text-base mb-2" style={{ color: "#F0EEF5" }}>
                {val.toLocaleString()}{goal ? <span style={{ color: "#635a75" }}> / {goal.toLocaleString()}</span> : ""}
              </div>
              {goal ? (
                <ProgressBar value={val} max={goal} color={p.color} />
              ) : (
                <div className="text-xs" style={{ color: "#635a75" }}>без цели</div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Доход — краткая сводка */}
      {(() => {
        const earned = projects.filter((p) => p.paid).reduce((s, p) => s + (Number(p.payment) || 0), 0);
        const pending = projects.filter((p) => !p.paid && !p.archived).reduce((s, p) => s + (Number(p.payment) || 0), 0);
        if (earned === 0 && pending === 0) return null;
        return (
          <Card className="p-4 mx-1">
            <div className="flex justify-between items-center">
              <div className="flex flex-col">
                <span className="text-[10px] mb-0.5" style={{ color: "#635a75" }}>ЗАРАБОТАНО</span>
                <span className="num text-xl" style={{ color: "#5FA86E" }}>
                  ${earned.toLocaleString()}
                </span>
              </div>
              {pending > 0 && (
                <div className="flex flex-col items-end gap-0.5">
                  <span className="text-[10px]" style={{ color: "#635a75" }}>ЖДЁТ ОПЛАТЫ</span>
                  <span className="num text-sm" style={{ color: "#D9A03B" }}>${pending.toLocaleString()}</span>
                </div>
              )}
            </div>
          </Card>
        );
      })()}

      {/* Content goal */}
      <Card className="p-4 mx-1">
        <div className="flex justify-between items-baseline mb-2">
          <span className="text-sm font-medium" style={{ color: "#EDEDEF" }}>Контент за лето</span>
          <span className="num text-sm" style={{ color: "#8A8A8F" }}>
            {published} / {CONFIG.contentGoal.min}–{CONFIG.contentGoal.max}
          </span>
        </div>
        <ProgressBar value={published} max={CONFIG.contentGoal.max} color="#5FA86E" />
      </Card>

      {/* Pillar timeline-style distribution */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#EDEDEF" }}>Баланс пиларов</div>
        <div className="flex w-full h-3 rounded-full overflow-hidden mb-3" style={{ background: "#3A2459" }}>
          {pillarCounts.map((p) => (
            <div
              key={p.id}
              style={{ width: `${p.actual}%`, background: p.color }}
              title={`${p.name}: ${p.actual}%`}
            />
          ))}
        </div>
        <div className="flex flex-col gap-2">
          {pillarCounts.map((p) => {
            const diff = p.actual - p.target;
            return (
              <div key={p.id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                  <span style={{ color: "#EDEDEF" }}>{p.name}</span>
                </div>
                <span className="num" style={{ color: Math.abs(diff) > 10 ? "#9146FF" : "#8A8A8F" }}>
                  {p.actual}% <span style={{ color: "#5A5A5F" }}>(цель {p.target}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Performance by pillar */}
      {(() => {
        const withViews = content.filter((c) => c.views > 0);
        if (withViews.length === 0) return null;
        const perfByPillar = CONFIG.pillars
          .map((p) => {
            const items = withViews.filter((c) => c.pillarId === p.id);
            if (items.length === 0) return null;
            const avgViews = Math.round(items.reduce((s, c) => s + c.views, 0) / items.length);
            return { ...p, avgViews, count: items.length };
          })
          .filter(Boolean)
          .sort((a, b) => b.avgViews - a.avgViews);
        const maxAvg = Math.max(...perfByPillar.map((p) => p.avgViews), 1);
        return (
          <Card className="p-4 mx-1">
            <div className="text-sm font-medium mb-3" style={{ color: "#EDEDEF" }}>Что работает (ср. просмотры)</div>
            <div className="flex flex-col gap-2.5">
              {perfByPillar.map((p) => (
                <div key={p.id} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: "#EDEDEF" }}>{p.name} <span style={{ color: "#5A5A5F" }}>({p.count})</span></span>
                    <span className="num" style={{ color: p.color }}>{p.avgViews.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "#3A2459" }}>
                    <div className="h-full rounded-full" style={{ width: `${(p.avgViews / maxAvg) * 100}%`, background: p.color }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );
      })()}

      {/* Today / next up */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#EDEDEF" }}>Горит сейчас</div>
        <div className="flex flex-col gap-2">
          {todayFocus.length === 0 && (
            <div className="text-xs" style={{ color: "#8A8A8F" }}>Всё опубликовано — добавь новую идею.</div>
          )}
          {todayFocus.map((c) => {
            const p = pillarById(c.pillarId);
            return (
              <div key={c.id} className="flex items-center justify-between py-1.5 border-b last:border-0" style={{ borderColor: "#3A2459" }}>
                <div className="flex flex-col">
                  <span className="text-sm" style={{ color: "#EDEDEF" }}>{c.title}</span>
                  <span className="text-xs" style={{ color: "#8A8A8F" }}>{c.platform} · {p?.name}</span>
                </div>
                <Badge color={p?.color} bg="#3A2459">{c.status}</Badge>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ============================================================
   CONTENT PLANNER
   ============================================================ */
function startOfWeekDate(d = new Date()) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function fmtDate(d) {
  return d.toISOString().slice(0, 10);
}

function PerformanceInput({ item, updateContent }) {
  const [open, setOpen] = useState(false);
  const [views, setViews] = useState(item.views || "");
  const [likes, setLikes] = useState(item.likes || "");

  const save = () => {
    updateContent(item.id, { views: Number(views) || 0, likes: Number(likes) || 0 });
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs px-2 py-1 rounded-md mt-2 num"
        style={{ color: item.views ? "#5FA86E" : "#5A5A5F", border: "1px dashed #3A2459" }}
      >
        {item.views ? `👁 ${item.views} · ❤ ${item.likes || 0}` : "+ добавить просмотры/лайки"}
      </button>
    );
  }

  return (
    <div className="flex gap-2 mt-2 items-center">
      <input
        type="number"
        placeholder="Просмотры"
        value={views}
        onChange={(e) => setViews(e.target.value)}
        className="px-2 py-1 rounded-md text-xs outline-none flex-1"
        style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
      />
      <input
        type="number"
        placeholder="Лайки"
        value={likes}
        onChange={(e) => setLikes(e.target.value)}
        className="px-2 py-1 rounded-md text-xs outline-none flex-1"
        style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
      />
      <button onClick={save} className="text-xs px-2 py-1 rounded-md" style={{ background: "#5FA86E", color: "#0F0518" }}>✓</button>
    </div>
  );
}

function ShotlistEditor({ item, updateContent }) {
  const [open, setOpen] = useState(false);
  const [newShot, setNewShot] = useState("");
  const shots = item.shotlist || [];

  const addShot = () => {
    if (!newShot.trim()) return;
    updateContent(item.id, { shotlist: [...shots, { text: newShot, done: false }] });
    setNewShot("");
  };

  const toggleShot = (idx) => {
    const updated = shots.map((s, i) => (i === idx ? { ...s, done: !s.done } : s));
    updateContent(item.id, { shotlist: updated });
  };

  const removeShot = (idx) => {
    updateContent(item.id, { shotlist: shots.filter((_, i) => i !== idx) });
  };

  if (!open) {
    const doneCount = shots.filter((s) => s.done).length;
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs px-2 py-1 rounded-md mt-2 num"
        style={{ color: shots.length ? "#9146FF" : "#5A5A5F", border: "1px dashed #3A2459" }}
      >
        {shots.length ? `🎬 шотлист ${doneCount}/${shots.length}` : "+ раскадровка"}
      </button>
    );
  }

  return (
    <div className="mt-2 flex flex-col gap-1.5 p-2 rounded-lg" style={{ background: "#0F0518", border: "1px solid #3A2459" }}>
      {shots.map((s, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <button onClick={() => toggleShot(idx)} className="flex-shrink-0">
            <span
              className="w-4 h-4 rounded flex items-center justify-center"
              style={{ background: s.done ? "#5FA86E" : "transparent", border: `1px solid ${s.done ? "#5FA86E" : "#3A2459"}` }}
            >
              {s.done && <span style={{ color: "#0F0518", fontSize: "10px" }}>✓</span>}
            </span>
          </button>
          <span className="text-xs flex-1" style={{ color: s.done ? "#5A5A5F" : "#EDEDEF", textDecoration: s.done ? "line-through" : "none" }}>
            {s.text}
          </span>
          <button onClick={() => removeShot(idx)} className="text-xs" style={{ color: "#5A5A5F" }}>✕</button>
        </div>
      ))}
      <div className="flex gap-1.5 mt-1">
        <input
          value={newShot}
          onChange={(e) => setNewShot(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addShot()}
          placeholder="Новый план/кадр"
          className="px-2 py-1 rounded-md text-xs outline-none flex-1"
          style={{ background: "#1B0E2E", border: "1px solid #3A2459", color: "#EDEDEF" }}
        />
        <button onClick={addShot} className="text-xs px-2 py-1 rounded-md" style={{ background: "#9146FF", color: "#0F0518" }}>+</button>
      </div>
      <button onClick={() => setOpen(false)} className="text-xs mt-1" style={{ color: "#5A5A5F" }}>Свернуть</button>
    </div>
  );
}

function ContentCard({ c, updateContent, removeContent }) {
  const p = pillarById(c.pillarId);
  return (
    <Card className="p-3">
      <div className="flex justify-between items-start gap-2">
        <div className="flex flex-col gap-1 flex-1">
          <div className="flex items-center gap-1.5">
            {c.parentId && <span title="Часть repurposing-группы" className="text-xs">🔗</span>}
            <EditableTitle
              value={c.title}
              onSave={(v) => updateContent(c.id, { title: v })}
              className="text-sm font-medium flex-1"
              style={{ color: "#EDEDEF" }}
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge>{c.platform}</Badge>
            <Badge color={p?.color}>{p?.name}</Badge>
            <span className="text-xs num" style={{ color: "#5A5A5F" }}>{c.date}</span>
          </div>
        </div>
        <DeleteButton onDelete={() => removeContent(c.id)} itemName="этот контент" />
      </div>
      <div className="flex gap-1.5 mt-2 overflow-x-auto">
        {CONFIG.statuses.map((s) => (
          <button
            key={s}
            onClick={() => updateContent(c.id, { status: s })}
            className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
            style={{
              background: c.status === s ? "#9146FF" : "#0F0518",
              color: c.status === s ? "#0F0518" : "#8A8A8F",
              border: "1px solid #3A2459",
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5 flex-wrap">
        <ShotlistEditor item={c} updateContent={updateContent} />
        {c.status === "Опубликовано" && <PerformanceInput item={c} updateContent={updateContent} />}
      </div>
    </Card>
  );
}

function MonthCalendarView({ content, updateContent, removeContent, addContent }) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(null);
  const base = new Date();
  const viewDate = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  const dayLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const byDay = (date) => content.filter((c) => c.date === fmtDate(date));
  const todayStr = fmtDate(new Date());

  const selectedItems = selectedDay ? byDay(new Date(selectedDay)) : [];

  const monthTotal = content.filter((c) => {
    const d = new Date(c.date);
    return d.getFullYear() === year && d.getMonth() === month;
  }).length;

  const addToDay = () => {
    if (!selectedDay) return;
    addContent({
      title: "Новое видео",
      platform: CONFIG.platforms[0],
      pillarId: CONFIG.pillars[0].id,
      status: CONFIG.statuses[0],
      date: selectedDay,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <button onClick={() => setMonthOffset((m) => m - 1)} className="text-base px-3 py-1.5 rounded-lg" style={{ color: "#9B93AB", background: "#17092A", border: "1px solid #2E1B47" }}>‹</button>
        <div className="flex flex-col items-center">
          <span className="text-sm" style={{ color: "#F0EEF5", fontWeight: 600 }}>{monthNames[month]} {year}</span>
          <span className="num text-[10px]" style={{ color: "#635a75" }}>{monthTotal} видео</span>
        </div>
        <button onClick={() => setMonthOffset((m) => m + 1)} className="text-base px-3 py-1.5 rounded-lg" style={{ color: "#9B93AB", background: "#17092A", border: "1px solid #2E1B47" }}>›</button>
      </div>

      <div className="grid grid-cols-7 gap-1 px-1">
        {dayLabels.map((l) => (
          <div key={l} className="text-center text-[10px] py-1" style={{ color: "#635a75" }}>{l}</div>
        ))}
        {cells.map((d, idx) => {
          if (!d) return <div key={`e${idx}`} />;
          const items = byDay(d);
          const dstr = fmtDate(d);
          const isToday = dstr === todayStr;
          const isSelected = dstr === selectedDay;
          return (
            <button
              key={idx}
              onClick={() => setSelectedDay(isSelected ? null : dstr)}
              className="rounded-lg p-1 flex flex-col gap-0.5 items-stretch"
              style={{
                minHeight: "52px",
                background: isSelected ? "#9146FF" : isToday ? "#9146FF20" : "#17092A",
                border: `1px solid ${isSelected ? "#9146FF" : isToday ? "#9146FF" : "#2E1B47"}`,
              }}
            >
              <span className="num text-[11px] text-left" style={{ color: isSelected ? "#0F0518" : isToday ? "#9146FF" : "#9B93AB", fontWeight: isToday || isSelected ? 600 : 400 }}>
                {d.getDate()}
              </span>
              <div className="flex flex-col gap-0.5">
                {items.slice(0, 2).map((c) => {
                  const p = pillarById(c.pillarId);
                  return (
                    <div key={c.id} className="rounded-sm px-1 truncate" style={{ background: isSelected ? "#0F051840" : `${p?.color || "#635a75"}30`, fontSize: "7px", color: isSelected ? "#0F0518" : "#C9C2D6", lineHeight: 1.4 }}>
                      {c.title}
                    </div>
                  );
                })}
                {items.length > 2 && (
                  <span className="text-[7px] px-1" style={{ color: isSelected ? "#0F0518" : "#635a75" }}>+{items.length - 2}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Легенда пиларов */}
      <div className="flex gap-3 flex-wrap px-1 pt-1">
        {CONFIG.pillars.map((p) => (
          <div key={p.id} className="flex items-center gap-1.5">
            <span className="rounded-full" style={{ width: "6px", height: "6px", background: p.color }} />
            <span className="text-[10px]" style={{ color: "#635a75" }}>{p.name}</span>
          </div>
        ))}
      </div>

      {/* Детали выбранного дня */}
      {selectedDay && (
        <Card className="p-4 mx-1 mt-1" style={{ animation: "slideUp 0.2s ease" }}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium" style={{ color: "#F0EEF5" }}>
              {new Date(selectedDay).getDate()} {monthNames[new Date(selectedDay).getMonth()].toLowerCase()}
            </span>
            <button onClick={addToDay} className="text-xs px-2.5 py-1.5 rounded-lg font-medium" style={{ background: "#9146FF", color: "#0F0518" }}>
              + Видео
            </button>
          </div>
          {selectedItems.length === 0 ? (
            <p className="text-xs" style={{ color: "#635a75" }}>Ничего не запланировано. Нажми «+ Видео».</p>
          ) : (
            <div className="flex flex-col gap-2">
              {selectedItems.map((c) => {
                const p = pillarById(c.pillarId);
                return (
                  <div key={c.id} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: "#0F0518" }}>
                    <span className="rounded-full flex-shrink-0" style={{ width: "8px", height: "8px", background: p?.color || "#635a75" }} />
                    <EditableTitle value={c.title} onSave={(v) => updateContent(c.id, { title: v })} className="text-xs flex-1" style={{ color: "#F0EEF5" }} />
                    <Badge>{c.platform}</Badge>
                    <DeleteButton onDelete={() => removeContent(c.id)} itemName="это видео" />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function CalendarView({ content, updateContent, removeContent }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const weekStart = addDays(startOfWeekDate(), weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const dayLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

  const byDay = (date) => content.filter((c) => c.date === fmtDate(date));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <button onClick={() => setWeekOffset((w) => w - 1)} className="text-sm px-2" style={{ color: "#8A8A8F" }}>‹</button>
        <span className="text-xs num" style={{ color: "#8A8A8F" }}>
          {fmtDate(weekStart).slice(5)} – {fmtDate(addDays(weekStart, 6)).slice(5)}
        </span>
        <button onClick={() => setWeekOffset((w) => w + 1)} className="text-sm px-2" style={{ color: "#8A8A8F" }}>›</button>
      </div>
      <div className="flex flex-col md:grid md:grid-cols-7 gap-2 px-1 items-start">
        {days.map((d, idx) => {
          const items = byDay(d);
          const isToday = fmtDate(d) === fmtDate(new Date());
          return (
            <Card key={idx} className="p-3 w-full" style={isToday ? { borderColor: "#9146FF" } : {}}>
              <div className="flex items-center justify-between mb-2 md:flex-col md:items-start md:gap-0.5">
                <span className="text-xs font-medium" style={{ color: isToday ? "#9146FF" : "#8A8A8F" }}>
                  {dayLabels[idx]} · {d.getDate()}.{d.getMonth() + 1}
                </span>
                <span className="text-xs num" style={{ color: "#5A5A5F" }}>{items.length} шт</span>
              </div>
              {items.length === 0 ? (
                <div className="text-xs" style={{ color: "#3A2459" }}>—</div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {items.map((c) => {
                    const p = pillarById(c.pillarId);
                    return (
                      <div key={c.id} className="flex items-center gap-2 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: p?.color }} />
                        <span style={{ color: "#EDEDEF" }} className="flex-1 truncate">{c.title}</span>
                        <span style={{ color: "#5A5A5F" }}>{c.platform}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function ContentPlanner() {
  const { content, addContent, addContentBatch, updateContent, removeContent } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [showRepurpose, setShowRepurpose] = useState(false);
  const [filterPillar, setFilterPillar] = useState("all");
  const [view, setView] = useState("list");
  const [form, setForm] = useState({
    title: "", platform: CONFIG.platforms[0], pillarId: CONFIG.pillars[0].id, status: CONFIG.statuses[0], date: "",
  });
  const [rpForm, setRpForm] = useState({
    title: "", pillarId: CONFIG.pillars[0].id, date: "", platforms: [],
  });

  const filtered = filterPillar === "all" ? content : content.filter((c) => c.pillarId === filterPillar);
  const sorted = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));

  const submit = () => {
    if (!form.title.trim() || !form.date) return;
    addContent(form);
    setForm({ title: "", platform: CONFIG.platforms[0], pillarId: CONFIG.pillars[0].id, status: CONFIG.statuses[0], date: "" });
    setShowForm(false);
  };

  const togglePlatform = (pl) =>
    setRpForm((f) => ({
      ...f,
      platforms: f.platforms.includes(pl) ? f.platforms.filter((x) => x !== pl) : [...f.platforms, pl],
    }));

  const submitRepurpose = () => {
    if (!rpForm.title.trim() || !rpForm.date || rpForm.platforms.length === 0) return;
    addContentBatch(
      rpForm.platforms.map((pl) => ({
        title: `${rpForm.title} (${pl})`,
        platform: pl,
        pillarId: rpForm.pillarId,
        status: CONFIG.statuses[0],
        date: rpForm.date,
      }))
    );
    setRpForm({ title: "", pillarId: CONFIG.pillars[0].id, date: "", platforms: [] });
    setShowRepurpose(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>
          Планировщик
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => { setShowRepurpose((s) => !s); setShowForm(false); }}
            className="text-sm px-3 py-1.5 rounded-lg font-medium"
            style={{ background: "#1B0E2E", color: "#9146FF", border: "1px solid #9146FF" }}
          >
            🔗 Repurpose
          </button>
          <button
            onClick={() => { setShowForm((s) => !s); setShowRepurpose(false); }}
            className="text-sm px-3 py-1.5 rounded-lg font-medium"
            style={{ background: "#9146FF", color: "#0F0518" }}
          >
            {showForm ? "Закрыть" : "+ Добавить"}
          </button>
        </div>
      </div>

      {showRepurpose && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <p className="text-xs" style={{ color: "#8A8A8F" }}>
            Одна съёмка → карточка под каждую выбранную платформу с общим тегом 🔗
          </p>
          <input
            placeholder="Тема съёмки (общее название)"
            value={rpForm.title}
            onChange={(e) => setRpForm({ ...rpForm, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="flex gap-2 flex-wrap">
            {CONFIG.platforms.map((pl) => (
              <button
                key={pl}
                onClick={() => togglePlatform(pl)}
                className="text-xs px-3 py-1.5 rounded-full"
                style={{
                  background: rpForm.platforms.includes(pl) ? "#9146FF" : "#3A2459",
                  color: rpForm.platforms.includes(pl) ? "#0F0518" : "#8A8A8F",
                }}
              >
                {pl}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={rpForm.pillarId}
              onChange={(e) => setRpForm({ ...rpForm, pillarId: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input
              type="date"
              value={rpForm.date}
              onChange={(e) => setRpForm({ ...rpForm, date: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>
          <button
            onClick={submitRepurpose}
            className="text-sm px-3 py-2 rounded-lg font-medium mt-1"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Создать {rpForm.platforms.length || ""} карточки
          </button>
        </Card>
      )}

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Название"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.platform}
              onChange={(e) => setForm({ ...form, platform: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.platforms.map((p) => <option key={p}>{p}</option>)}
            </select>
            <select
              value={form.pillarId}
              onChange={(e) => setForm({ ...form, pillarId: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.statuses.map((s) => <option key={s}>{s}</option>)}
            </select>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>
          <button
            onClick={submit}
            className="text-sm px-3 py-2 rounded-lg font-medium mt-1"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      {/* View toggle */}
      <div className="flex gap-1 px-1 p-1 rounded-xl" style={{ background: "#1B0E2E", border: "1px solid #3A2459" }}>
        {[
          { id: "list", label: "Список" },
          { id: "calendar", label: "Неделя" },
          { id: "month", label: "Месяц" },
        ].map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className="flex-1 text-sm py-2 rounded-lg"
            style={{
              background: view === v.id ? "#9146FF" : "transparent",
              color: view === v.id ? "#0F0518" : "#8A8A8F",
              fontWeight: view === v.id ? 600 : 500,
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      {view === "month" ? (
        <MonthCalendarView content={content} updateContent={updateContent} removeContent={removeContent} addContent={addContent} />
      ) : view === "calendar" ? (
        <CalendarView content={content} updateContent={updateContent} removeContent={removeContent} />
      ) : (
        <>
          {/* Pillar filter chips */}
          <div className="flex gap-2 px-1 overflow-x-auto pb-1">
            <button
              onClick={() => setFilterPillar("all")}
              className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
              style={{
                background: filterPillar === "all" ? "#9146FF" : "#3A2459",
                color: filterPillar === "all" ? "#0F0518" : "#8A8A8F",
              }}
            >
              Все
            </button>
            {CONFIG.pillars.map((p) => (
              <button
                key={p.id}
                onClick={() => setFilterPillar(p.id)}
                className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
                style={{
                  background: filterPillar === p.id ? p.color : "#3A2459",
                  color: filterPillar === p.id ? "#0F0518" : "#8A8A8F",
                }}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 px-1">
            {sorted.map((c) => (
              <ContentCard key={c.id} c={c} updateContent={updateContent} removeContent={removeContent} />
            ))}
            {sorted.length === 0 && (
              <EmptyState icon="🎬" title="Пока пусто" hint="Добавь первую единицу контента или закинь идею через Repurpose." />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ============================================================
   WEEKLY SYSTEM
   ============================================================ */
function startOfWeek(d = new Date()) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

/* Ключ недели вида "2026-W29" — по нему хранятся отметки в weeks */
function getWeekKey(date = new Date()) {
  const d = new Date(date);
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function WeeklySystem() {
  const { weeks, toggleWeekItem, habits, toggleHabit } = useStore();
  // startOfWeek() создаёт новый Date при каждом рендере — фиксируем,
  // иначе useMemo ниже пересчитывается бесконечно.
  const weekStart = useMemo(() => startOfWeek(), []);
  const weekKey = getWeekKey(weekStart);
  const weekData = weeks[weekKey] || {};

  const streak = useMemo(() => {
    let count = 0;
    const cursor = new Date(weekStart);
    // Жёсткий предел в 260 недель (5 лет) — страховка от бесконечного цикла
    for (let i = 0; i < 260; i++) {
      const key = getWeekKey(cursor);
      const w = weeks[key];
      const allDone = w && CONFIG.weeklySystem.every((item) => w[item.id]);
      if (!allDone) break;
      count += 1;
      cursor.setDate(cursor.getDate() - 7);
    }
    return count;
  }, [weeks, weekStart]);

  const doneCount = CONFIG.weeklySystem.filter((i) => weekData[i.id]).length;
  const weekLabel = `${weekStart.getDate()}.${weekStart.getMonth() + 1}`;

  const habitDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const habitDayLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
  const habitDoneCount = habitDays.filter((d) => habits[fmtDate(d)]).length;

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>
          Неделя
        </h1>
        <p className="text-sm mt-1" style={{ color: "#8A8A8F" }}>
          С {weekLabel} · {doneCount}/{CONFIG.weeklySystem.length} выполнено
        </p>
      </div>

      <Card className="p-4 mx-1 flex items-center justify-between">
        <span className="text-sm" style={{ color: "#EDEDEF" }}>Серия недель подряд</span>
        <span className="num text-lg" style={{ color: "#9146FF" }}>{streak} 🔥</span>
      </Card>

      <Card className="p-4 mx-1 flex flex-col gap-2">
        {CONFIG.weeklySystem.map((item) => {
          const checked = !!weekData[item.id];
          return (
            <button
              key={item.id}
              onClick={() => toggleWeekItem(weekKey, item.id)}
              className="flex items-center gap-3 py-2 text-left"
            >
              <span
                className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
                style={{
                  background: checked ? "#5FA86E" : "transparent",
                  border: `1px solid ${checked ? "#5FA86E" : "#3A2459"}`,
                }}
              >
                {checked && <span style={{ color: "#0F0518", fontSize: "12px" }}>✓</span>}
              </span>
              <span
                className="text-sm"
                style={{ color: checked ? "#5A5A5F" : "#EDEDEF", textDecoration: checked ? "line-through" : "none" }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </Card>

      <Card className="p-4 mx-1">
        <div className="flex justify-between items-baseline mb-3">
          <span className="text-sm font-medium" style={{ color: "#EDEDEF" }}>{CONFIG.habitTarget.label}</span>
          <span className="num text-xs" style={{ color: habitDoneCount >= CONFIG.habitTarget.weeklyTarget ? "#5FA86E" : "#8A8A8F" }}>
            {habitDoneCount} / {CONFIG.habitTarget.weeklyTarget} дней
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {habitDays.map((d, idx) => {
            const key = fmtDate(d);
            const done = !!habits[key];
            const isFuture = d > new Date();
            return (
              <button
                key={key}
                onClick={() => !isFuture && toggleHabit(key)}
                disabled={isFuture}
                className="flex flex-col items-center gap-1 py-2 rounded-lg"
                style={{ background: done ? "#9146FF" : "#0F0518", border: "1px solid #3A2459", opacity: isFuture ? 0.3 : 1 }}
              >
                <span className="text-[10px]" style={{ color: done ? "#0F0518" : "#5A5A5F" }}>{habitDayLabels[idx]}</span>
                <span className="text-xs" style={{ color: done ? "#0F0518" : "#8A8A8F" }}>{done ? "✓" : d.getDate()}</span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ============================================================
   AUDIENCE TRACKER
   ============================================================ */
function AudienceTracker() {
  const { audience, addAudienceEntry, updateAudienceEntry, removeAudienceEntry, audienceGoals, setAudienceGoal } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editGoals, setEditGoals] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ date: today, tt: "", tg: "", yt: "", ig: "" });

  const sorted = [...audience].sort((a, b) => new Date(a.date) - new Date(b.date));
  const latest = sorted[sorted.length - 1] || { tt: 0, tg: 0, yt: 0, ig: 0 };
  const prev = sorted[sorted.length - 2] || latest;

  const platformKeys = [
    { key: "tg", label: "Telegram", color: "#9146FF" },
    { key: "ig", label: "Instagram", color: "#5FA86E" },
    { key: "tt", label: "TikTok", color: "#6E9CD9" },
    { key: "yt", label: "YouTube", color: "#B07FD9" },
  ];

  const submit = () => {
    // Если запись с этой датой уже есть — обновляем её, иначе добавляем
    const existing = audience.find((a) => a.date === form.date);
    const payload = {
      tt: form.tt === "" ? latest.tt : Number(form.tt),
      tg: form.tg === "" ? latest.tg : Number(form.tg),
      yt: form.yt === "" ? latest.yt : Number(form.yt),
      ig: form.ig === "" ? latest.ig : Number(form.ig),
    };
    if (existing) {
      updateAudienceEntry(existing.id, payload);
    } else {
      addAudienceEntry({ date: form.date, ...payload });
    }
    setForm({ date: today, tt: "", tg: "", yt: "", ig: "" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 style={{ color: "#F0EEF5" }}>Рост</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Обновить цифры"}
        </button>
      </div>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <p className="text-xs" style={{ color: "#635a75" }}>
            Впиши текущее число подписчиков. Пустые поля останутся как были.
          </p>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />
          <div className="grid grid-cols-2 gap-2">
            {platformKeys.map((p) => (
              <div key={p.key} className="flex flex-col gap-1">
                <label className="text-[10px] px-1" style={{ color: p.color }}>{p.label}</label>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder={`${latest[p.key] || 0}`}
                  value={form[p.key]}
                  onChange={(e) => setForm({ ...form, [p.key]: e.target.value })}
                  className="px-3 py-2.5 rounded-xl text-sm outline-none num"
                  style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
                />
              </div>
            ))}
          </div>
          <button onClick={submit} className="text-sm px-3 py-2.5 rounded-xl font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Карточки платформ с приростом */}
      <div className="grid grid-cols-2 gap-2 px-1">
        {platformKeys.map((p) => {
          const val = Number(latest[p.key]) || 0;
          const delta = val - (Number(prev[p.key]) || 0);
          const goal = audienceGoals[p.key];
          const pct = goal ? Math.min(100, Math.round((val / goal) * 100)) : null;
          return (
            <Card key={p.key} className="p-4">
              <div className="text-sm mb-1" style={{ color: "#9B93AB" }}>{p.label}</div>
              <div className="flex items-baseline gap-2">
                <span className="num text-2xl" style={{ color: "#F0EEF5" }}>{val.toLocaleString()}</span>
                {delta !== 0 && (
                  <span className="num text-xs" style={{ color: delta > 0 ? "#5FA86E" : "#E06B6B" }}>
                    {delta > 0 ? "+" : ""}{delta}
                  </span>
                )}
              </div>
              {goal ? (
                <>
                  <div className="num text-[11px] mt-1" style={{ color: "#635a75" }}>цель {goal.toLocaleString()} · {pct}%</div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden mt-1.5" style={{ background: "#2E1B47" }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: p.color }} />
                  </div>
                </>
              ) : (
                <div className="text-[11px] mt-1" style={{ color: "#635a75" }}>без цели</div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Настройка целей */}
      <div className="px-1">
        <button
          onClick={() => setEditGoals((s) => !s)}
          className="text-xs px-3 py-2 rounded-lg w-full"
          style={{ background: "#17092A", color: "#9146FF", border: "1px solid #2E1B47" }}
        >
          {editGoals ? "Скрыть цели" : "⚙ Настроить цели подписчиков"}
        </button>
      </div>
      {editGoals && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          {platformKeys.map((p) => (
            <div key={p.key} className="flex items-center justify-between gap-3">
              <span className="text-sm" style={{ color: p.color }}>{p.label}</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="без цели"
                value={audienceGoals[p.key] ?? ""}
                onChange={(e) => setAudienceGoal(p.key, e.target.value)}
                className="px-3 py-2 rounded-lg text-sm outline-none num w-32 text-right"
                style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
              />
            </div>
          ))}
          <p className="text-[10px]" style={{ color: "#635a75" }}>Оставь пустым, чтобы убрать цель для платформы.</p>
        </Card>
      )}

      {/* История записей — редактируемая */}
      {sorted.length > 0 && (
        <div className="px-1">
          <div className="text-sm font-medium mb-2 mt-1" style={{ color: "#F0EEF5" }}>История</div>
          <div className="flex flex-col gap-2">
            {[...sorted].reverse().map((a) => (
              <Card key={a.id} className="p-3">
                <div className="flex justify-between items-center gap-2">
                  <span className="num text-xs" style={{ color: "#9B93AB" }}>{a.date}</span>
                  <DeleteButton onDelete={() => removeAudienceEntry(a.id)} itemName="эту запись" />
                </div>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {platformKeys.map((p) => (
                    <div key={p.key} className="flex flex-col">
                      <span className="text-[9px]" style={{ color: p.color }}>{p.label.slice(0, 2).toUpperCase()}</span>
                      <input
                        type="number"
                        value={a[p.key] ?? 0}
                        onChange={(e) => updateAudienceEntry(a.id, { [p.key]: Number(e.target.value) || 0 })}
                        className="num text-sm bg-transparent outline-none w-full"
                        style={{ color: "#F0EEF5", border: "none", padding: 0 }}
                      />
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {sorted.length === 0 && (
        <EmptyState icon="↗" title="Нет данных" hint="Нажми «Обновить цифры» и впиши текущее число подписчиков." />
      )}
    </div>
  );
}

/* ============================================================
   TELEGRAM HUB
   ============================================================ */
function TelegramHub() {
  const { tgPosts, addTgPost, updateTgPost, removeTgPost } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterTag, setFilterTag] = useState("all");
  const [form, setForm] = useState({ title: "", tagId: CONFIG.tgTags[0].id, status: CONFIG.tgStatuses[0], date: "" });

  const filtered = filterTag === "all" ? tgPosts : tgPosts.filter((p) => p.tagId === filterTag);

  const submit = () => {
    if (!form.title.trim()) return;
    addTgPost(form);
    setForm({ title: "", tagId: CONFIG.tgTags[0].id, status: CONFIG.tgStatuses[0], date: "" });
    setShowForm(false);
  };

  const tagById = (id) => CONFIG.tgTags.find((t) => t.id === id);

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>
          Telegram
        </h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Идея"}
        </button>
      </div>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="О чём пост"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.tagId}
              onChange={(e) => setForm({ ...form, tagId: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.tgTags.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>
          <button
            onClick={submit}
            className="text-sm px-3 py-2 rounded-lg font-medium mt-1"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterTag("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterTag === "all" ? "#9146FF" : "#3A2459", color: filterTag === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все
        </button>
        {CONFIG.tgTags.map((t) => (
          <button
            key={t.id}
            onClick={() => setFilterTag(t.id)}
            className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: filterTag === t.id ? t.color : "#3A2459", color: filterTag === t.id ? "#0F0518" : "#8A8A8F" }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {filtered.map((p) => {
          const tag = tagById(p.tagId);
          return (
            <Card key={p.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1">
                  <EditableTitle
                    value={p.title}
                    onSave={(v) => updateTgPost(p.id, { title: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge color={tag?.color}>{tag?.label}</Badge>
                    {p.date && <span className="text-xs num" style={{ color: "#5A5A5F" }}>{p.date}</span>}
                  </div>
                </div>
                <DeleteButton onDelete={() => removeTgPost(p.id)} itemName="этот пост" />
              </div>
              <div className="flex gap-1.5 mt-2">
                {CONFIG.tgStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateTgPost(p.id, { status: s })}
                    className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                    style={{
                      background: p.status === s ? "#9146FF" : "#0F0518",
                      color: p.status === s ? "#0F0518" : "#8A8A8F",
                      border: "1px solid #3A2459",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Card>
          );
        })}
        {filtered.length === 0 && (
          <EmptyState icon="✈️" title="Нет постов" hint="Telegram — твой главный актив. Накидай инсайтов и кейсов." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   PROJECTS / CLIENTS
   ============================================================ */
function ProjectsTab() {
  const { projects, addProject, updateProject, removeProject } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [showRateCard, setShowRateCard] = useState(false);
  const [view, setView] = useState("current");
  const [form, setForm] = useState({
    client: "", videoTitle: "", contact: "", region: CONFIG.clientRegions[0],
    status: CONFIG.clientStatuses[0], deadline: "", payment: "",
    currency: CONFIG.clientCurrencies[0], footageLink: "",
  });

  const VIEWS = [
    { id: "current", label: "Активные" },
    { id: "unpaid", label: "К оплате" },
    { id: "archive", label: "Архив" },
    { id: "all", label: "Все" },
  ];

  const filtered = projects.filter((p) => {
    if (view === "current") return !p.archived;
    if (view === "unpaid") return !p.paid && !p.archived;
    if (view === "archive") return p.archived;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  // Суммы (как SUM в Notion)
  const totalEarned = projects.filter((p) => p.paid).reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const totalPending = projects.filter((p) => !p.paid && !p.archived).reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const viewSum = sorted.reduce((s, p) => s + (Number(p.payment) || 0), 0);

  const submit = () => {
    if (!form.client.trim()) return;
    addProject({ ...form, payment: Number(form.payment) || 0, paid: false, archived: false, service: form.videoTitle });
    setForm({ client: "", videoTitle: "", contact: "", region: CONFIG.clientRegions[0], status: CONFIG.clientStatuses[0], deadline: "", payment: "", currency: CONFIG.clientCurrencies[0], footageLink: "" });
    setShowForm(false);
  };

  // Сколько дней до дедлайна (Due In в Notion)
  const dueIn = (deadline) => {
    if (!deadline) return null;
    const days = Math.ceil((new Date(deadline) - new Date()) / 86400000);
    return days;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end gap-2 px-1">
        <button
          onClick={() => setShowRateCard((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#1B0E2E", color: "#9146FF", border: "1px solid #9146FF" }}
        >
          💰 Rate Card
        </button>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Проект"}
        </button>
      </div>

      {/* Итоги */}
      <div className="grid grid-cols-2 gap-2 px-1">
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#5A5A5F" }}>ЗАРАБОТАНО</div>
          <div className="num text-lg" style={{ color: "#5FA86E" }}>${totalEarned.toLocaleString()}</div>
        </Card>
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#5A5A5F" }}>ЖДЁТ ОПЛАТЫ</div>
          <div className="num text-lg" style={{ color: totalPending > 0 ? "#D9843B" : "#5A5A5F" }}>${totalPending.toLocaleString()}</div>
        </Card>
      </div>

      {showRateCard && (
        <Card className="p-4 mx-1 flex flex-col gap-2">
          <div className="text-sm font-medium mb-1" style={{ color: "#EDEDEF" }}>Твои расценки</div>
          {CONFIG.rateCard.map((r) => (
            <div key={r.id} className="flex justify-between items-center py-1.5 border-b last:border-0" style={{ borderColor: "#3A2459" }}>
              <span className="text-sm" style={{ color: "#EDEDEF" }}>{r.service}</span>
              <span className="text-sm num" style={{ color: "#9146FF" }}>{r.price} {r.currency}</span>
            </div>
          ))}
        </Card>
      )}

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Клиент"
            value={form.client}
            onChange={(e) => setForm({ ...form, client: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Название видео"
            value={form.videoTitle}
            onChange={(e) => setForm({ ...form, videoTitle: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Ссылка на футаж"
            value={form.footageLink}
            onChange={(e) => setForm({ ...form, footageLink: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Контакт"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
            <select
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.clientRegions.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
            <input
              type="number"
              placeholder="Оплата"
              value={form.payment}
              onChange={(e) => setForm({ ...form, payment: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.clientCurrencies.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Views */}
      <div className="flex gap-1 p-1 rounded-xl mx-1" style={{ background: "#1B0E2E", border: "1px solid #3A2459" }}>
        {VIEWS.map((v) => (
          <button
            key={v.id}
            onClick={() => setView(v.id)}
            className="flex-1 text-xs py-1.5 rounded-lg"
            style={{
              background: view === v.id ? "#9146FF" : "transparent",
              color: view === v.id ? "#0F0518" : "#8A8A8F",
              fontWeight: view === v.id ? 600 : 500,
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {sorted.map((p) => {
          const days = dueIn(p.deadline);
          const overdue = days !== null && days < 0 && !p.paid;
          return (
            <Card key={p.id} className="p-3" style={p.paid ? { opacity: 0.65 } : {}}>
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <EditableTitle
                    value={p.client}
                    onSave={(v) => updateProject(p.id, { client: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  <EditableTitle
                    value={p.videoTitle || p.service || "—"}
                    onSave={(v) => updateProject(p.id, { videoTitle: v })}
                    className="text-xs"
                    style={{ color: "#8A8A8F" }}
                  />
                  <div className="flex items-center gap-2 flex-wrap mt-1">
                    <span className="num text-sm" style={{ color: p.paid ? "#5FA86E" : "#EDEDEF" }}>
                      ${Number(p.payment).toLocaleString()}
                    </span>
                    <Badge color={p.region === "US" ? "#6E9CD9" : "#9146FF"}>{p.region}</Badge>
                    {p.deadline && (
                      <span className="num text-xs" style={{ color: overdue ? "#D96E6E" : "#5A5A5F" }}>
                        {overdue ? `просрочен ${Math.abs(days)}д` : days === 0 ? "сегодня" : `через ${days}д`}
                      </span>
                    )}
                  </div>
                  {p.footageLink && (
                    <a href={p.footageLink} target="_blank" rel="noreferrer" className="text-xs truncate mt-0.5" style={{ color: "#9146FF" }}>
                      🔗 футаж
                    </a>
                  )}
                </div>
                <DeleteButton onDelete={() => removeProject(p.id)} itemName="этот проект" />
              </div>

              <div className="flex gap-1.5 mt-2 overflow-x-auto">
                {CONFIG.clientStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateProject(p.id, { status: s })}
                    className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                    style={{
                      background: p.status === s ? "#9146FF" : "#0F0518",
                      color: p.status === s ? "#0F0518" : "#8A8A8F",
                      border: "1px solid #3A2459",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => updateProject(p.id, { paid: !p.paid })}
                  className="flex-1 text-xs py-1.5 rounded-md font-medium flex items-center justify-center gap-1.5"
                  style={{
                    background: p.paid ? "#5FA86E" : "#0F0518",
                    color: p.paid ? "#0F0518" : "#8A8A8F",
                    border: `1px solid ${p.paid ? "#5FA86E" : "#3A2459"}`,
                  }}
                >
                  {p.paid ? "✓ Оплачено" : "Отметить оплату"}
                </button>
                <button
                  onClick={() => updateProject(p.id, { archived: !p.archived })}
                  className="text-xs px-3 py-1.5 rounded-md"
                  style={{ background: "#0F0518", color: "#5A5A5F", border: "1px solid #3A2459" }}
                >
                  {p.archived ? "↩" : "📦"}
                </button>
              </div>
            </Card>
          );
        })}

        {sorted.length > 0 && (
          <div className="flex justify-between items-center px-2 py-3 mt-1">
            <span className="text-xs" style={{ color: "#5A5A5F" }}>SUM ({sorted.length})</span>
            <span className="num text-sm" style={{ color: "#EDEDEF" }}>${viewSum.toLocaleString()}</span>
          </div>
        )}

        {sorted.length === 0 && (
          <EmptyState icon="💼" title="Пусто" hint="Добавь проект — сумма и дедлайн посчитаются сами." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   OUTREACH — холодные лиды (имя / канал / ниша / email / статус)
   ============================================================ */
function OutreachTab() {
  const { outreach, addOutreach, updateOutreach, removeOutreach, convertToProject } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [form, setForm] = useState({ name: "", channel: "", niche: CONFIG.niches[0], email: "", note: "" });

  const filtered = filterStatus === "all" ? outreach : outreach.filter((o) => o.status === filterStatus);

  const stats = CONFIG.outreachStatuses.map((s) => ({
    ...s,
    count: outreach.filter((o) => o.status === s.id).length,
  }));
  const sentCount = outreach.filter((o) => o.status !== "new").length;
  const repliedCount = outreach.filter((o) => o.status === "replied").length;
  const replyRate = sentCount > 0 ? Math.round((repliedCount / sentCount) * 100) : 0;

  const submit = () => {
    if (!form.name.trim()) return;
    addOutreach(form);
    setForm({ name: "", channel: "", niche: CONFIG.niches[0], email: "", note: "" });
    setShowForm(false);
  };

  const setStatus = (id, statusId) => {
    const patch = { status: statusId };
    // Дата проставляется при первой отправке
    if (statusId === "sent") patch.date = new Date().toISOString().slice(0, 10);
    updateOutreach(id, patch);
  };

  const statusById = (id) => CONFIG.outreachStatuses.find((s) => s.id === id);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end px-1">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Лид"}
        </button>
      </div>

      {/* Воронка */}
      <div className="grid grid-cols-4 gap-2 px-1">
        {stats.map((s) => (
          <Card key={s.id} className="p-3 text-center">
            <div className="num text-lg" style={{ color: s.color }}>{s.count}</div>
            <div className="text-[10px] mt-0.5" style={{ color: "#5A5A5F" }}>{s.label}</div>
          </Card>
        ))}
      </div>

      {sentCount > 0 && (
        <Card className="p-3 mx-1 flex items-center justify-between">
          <span className="text-xs" style={{ color: "#8A8A8F" }}>Конверсия в ответ</span>
          <span className="num text-sm" style={{ color: replyRate >= 10 ? "#5FA86E" : "#8A8A8F" }}>
            {replyRate}% <span style={{ color: "#5A5A5F" }}>({repliedCount}/{sentCount})</span>
          </span>
        </Card>
      )}

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Имя / название канала"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Ссылка на канал"
            value={form.channel}
            onChange={(e) => setForm({ ...form, channel: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.niche}
              onChange={(e) => setForm({ ...form, niche: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.niches.map((n) => <option key={n}>{n}</option>)}
            </select>
            <input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>
          <input
            placeholder="Заметка (что писал / зацепка)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Фильтр по статусу */}
      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterStatus("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterStatus === "all" ? "#9146FF" : "#3A2459", color: filterStatus === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все ({outreach.length})
        </button>
        {CONFIG.outreachStatuses.map((s) => (
          <button
            key={s.id}
            onClick={() => setFilterStatus(s.id)}
            className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: filterStatus === s.id ? s.color : "#3A2459", color: filterStatus === s.id ? "#0F0518" : "#8A8A8F" }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {filtered.map((o) => {
          const st = statusById(o.status);
          return (
            <Card key={o.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <EditableTitle
                    value={o.name}
                    onSave={(v) => updateOutreach(o.id, { name: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge color={st?.color}>{st?.label}</Badge>
                    <Badge>{o.niche}</Badge>
                    {o.date && <span className="num text-xs" style={{ color: "#5A5A5F" }}>{o.date}</span>}
                  </div>
                  {o.channel && (
                    <a
                      href={o.channel}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs truncate"
                      style={{ color: "#9146FF" }}
                    >
                      {o.channel.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                  {o.email && <span className="text-xs num" style={{ color: "#8A8A8F" }}>{o.email}</span>}
                  {o.note && <span className="text-xs" style={{ color: "#8A8A8F" }}>{o.note}</span>}
                </div>
                <DeleteButton onDelete={() => removeOutreach(o.id)} itemName="этот лид" />
              </div>

              <div className="flex gap-1.5 mt-2 overflow-x-auto">
                {CONFIG.outreachStatuses.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setStatus(o.id, s.id)}
                    className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                    style={{
                      background: o.status === s.id ? s.color : "#0F0518",
                      color: o.status === s.id ? "#0F0518" : "#8A8A8F",
                      border: "1px solid #3A2459",
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {o.status === "replied" && (
                <button
                  onClick={() => convertToProject(o)}
                  className="text-xs px-2 py-1.5 rounded-md mt-2 font-medium w-full"
                  style={{ background: "#5FA86E20", color: "#5FA86E", border: "1px solid #5FA86E" }}
                >
                  ✓ Согласились → в Проекты
                </button>
              )}
            </Card>
          );
        })}
        {filtered.length === 0 && (
          <EmptyState icon="📮" title="Нет лидов" hint="Заноси каналы, которым пишешь. Статус, ниша, конверсия — всё тут." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   CLIENTS — обёртка: Аутрич + Проекты
   ============================================================ */
function ProjectsClients() {
  const [subTab, setSubTab] = useState("outreach");

  return (
    <div className="flex flex-col gap-4 pb-24">
      <h1 className="text-xl font-semibold px-1" style={{ color: "#EDEDEF" }}>Клиенты</h1>

      <div className="flex gap-1 p-1 rounded-xl mx-1" style={{ background: "#1B0E2E", border: "1px solid #3A2459" }}>
        {[
          { id: "outreach", label: "Аутрич" },
          { id: "projects", label: "Проекты" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className="flex-1 text-sm py-2 rounded-lg"
            style={{
              background: subTab === t.id ? "#9146FF" : "transparent",
              color: subTab === t.id ? "#0F0518" : "#8A8A8F",
              fontWeight: subTab === t.id ? 600 : 500,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "outreach" ? <OutreachTab /> : <ProjectsTab />}
    </div>
  );
}

/* ============================================================
   IDEAS VAULT
   ============================================================ */
function IdeasVault() {
  const { ideas, addIdea, updateIdea, removeIdea, promoteIdea } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterPillar, setFilterPillar] = useState("all");
  const [form, setForm] = useState({ title: "", hook: "", pillarId: CONFIG.pillars[0].id });

  const filtered = filterPillar === "all" ? ideas : ideas.filter((i) => i.pillarId === filterPillar);

  const submit = () => {
    if (!form.title.trim()) return;
    addIdea(form);
    setForm({ title: "", hook: "", pillarId: CONFIG.pillars[0].id });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>
          Банк идей
        </h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Идея"}
        </button>
      </div>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="О чём видео"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Хук / первая фраза"
            value={form.hook}
            onChange={(e) => setForm({ ...form, hook: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <select
            value={form.pillarId}
            onChange={(e) => setForm({ ...form, pillarId: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          >
            {CONFIG.pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button
            onClick={submit}
            className="text-sm px-3 py-2 rounded-lg font-medium mt-1"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterPillar("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterPillar === "all" ? "#9146FF" : "#3A2459", color: filterPillar === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все
        </button>
        {CONFIG.pillars.map((p) => (
          <button
            key={p.id}
            onClick={() => setFilterPillar(p.id)}
            className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: filterPillar === p.id ? p.color : "#3A2459", color: filterPillar === p.id ? "#0F0518" : "#8A8A8F" }}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {filtered.map((idea) => {
          const p = pillarById(idea.pillarId);
          return (
            <Card key={idea.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1">
                  <EditableTitle
                    value={idea.title}
                    onSave={(v) => updateIdea(idea.id, { title: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  {idea.hook && <span className="text-xs italic" style={{ color: "#8A8A8F" }}>"{idea.hook}"</span>}
                  <Badge color={p?.color}>{p?.name}</Badge>
                </div>
                <DeleteButton onDelete={() => removeIdea(idea.id)} itemName="эту идею" />
              </div>
              <button
                onClick={() => promoteIdea(idea)}
                className="text-xs px-2 py-1.5 rounded-md mt-2 font-medium"
                style={{ background: "#9146FF20", color: "#9146FF", border: "1px solid #9146FF" }}
              >
                → В планер
              </button>
            </Card>
          );
        })}
        {filtered.length === 0 && (
          <EmptyState icon="💡" title="Банк идей пуст" hint="Записывай идеи с хуками — потом одним тапом отправишь в планер." />
        )}
      </div>
    </div>
  );
}

/* ============================================================
   TREND RADAR
   ============================================================ */
function TrendRadar() {
  const { trends, addTrend, updateTrend, removeTrend, trendToIdea } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", platform: "", note: "" });

  const submit = () => {
    if (!form.title.trim()) return;
    addTrend(form);
    setForm({ title: "", platform: "", note: "" });
    setShowForm(false);
  };

  const grouped = CONFIG.trendStatuses.map((s) => ({
    status: s,
    items: trends.filter((t) => t.status === s),
  }));

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>
          Trend Radar
        </h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Тренд"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#5A5A5F" }}>
        Замеченные форматы/звуки/тренды — заноси сюда, потом адаптируй под свой пилар.
      </p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Что заметил"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Платформа (TikTok / YouTube / ...)"
            value={form.platform}
            onChange={(e) => setForm({ ...form, platform: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <textarea
            placeholder="Как адаптировать под себя"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            rows={2}
            className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button
            onClick={submit}
            className="text-sm px-3 py-2 rounded-lg font-medium mt-1"
            style={{ background: "#5FA86E", color: "#0F0518" }}
          >
            Сохранить
          </button>
        </Card>
      )}

      {grouped.map((g) => (
        <div key={g.status} className="flex flex-col gap-2 px-1">
          <div className="text-xs font-medium" style={{ color: "#8A8A8F" }}>{g.status} ({g.items.length})</div>
          {g.items.map((t) => (
            <Card key={t.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1">
                  <EditableTitle
                    value={t.title}
                    onSave={(v) => updateTrend(t.id, { title: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  {t.platform && <Badge>{t.platform}</Badge>}
                  {t.note && <span className="text-xs mt-1" style={{ color: "#8A8A8F" }}>{t.note}</span>}
                </div>
                <DeleteButton onDelete={() => removeTrend(t.id)} itemName="этот тренд" />
              </div>
              <div className="flex gap-1.5 mt-2">
                {CONFIG.trendStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateTrend(t.id, { status: s })}
                    className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                    style={{
                      background: t.status === s ? "#9146FF" : "#0F0518",
                      color: t.status === s ? "#0F0518" : "#8A8A8F",
                      border: "1px solid #3A2459",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {t.status !== "Использовано" && (
                <div className="mt-2">
                  <LinkAction onClick={() => trendToIdea(t)}>✦ Снять на эту тему → в Идеи</LinkAction>
                </div>
              )}
            </Card>
          ))}
          {g.items.length === 0 && <div className="text-xs px-1" style={{ color: "#3A2459" }}>—</div>}
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   FOOTAGE LIBRARY
   ============================================================ */
function FootageLibrary() {
  const { footage, addFootage, updateFootage, removeFootage, footageToContent } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterTag, setFilterTag] = useState("all");
  const [form, setForm] = useState({ title: "", tag: CONFIG.footageTags[0], date: "", note: "" });

  const filtered = filterTag === "all" ? footage : footage.filter((f) => f.tag === filterTag);

  const submit = () => {
    if (!form.title.trim()) return;
    addFootage(form);
    setForm({ title: "", tag: CONFIG.footageTags[0], date: "", note: "" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>Footage Library</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Материал"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#5A5A5F" }}>Отснятое, но ещё не смонтированное — чтобы не забыть, что у тебя уже есть.</p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Что отснял"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.tag}
              onChange={(e) => setForm({ ...form, tag: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.footageTags.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>
          <input
            placeholder="Заметка (куда пойдёт)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium mt-1" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterTag("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterTag === "all" ? "#9146FF" : "#3A2459", color: filterTag === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все
        </button>
        {CONFIG.footageTags.map((t) => (
          <button
            key={t}
            onClick={() => setFilterTag(t)}
            className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: filterTag === t ? "#9146FF" : "#3A2459", color: filterTag === t ? "#0F0518" : "#8A8A8F" }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {filtered.map((f) => (
          <Card key={f.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1 flex-1">
                <EditableTitle
                  value={f.title}
                  onSave={(v) => updateFootage(f.id, { title: v })}
                  className="text-sm font-medium"
                  style={{ color: "#EDEDEF" }}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge>{f.tag}</Badge>
                  {f.date && <span className="text-xs num" style={{ color: "#5A5A5F" }}>{f.date}</span>}
                </div>
                {f.note && <span className="text-xs" style={{ color: "#8A8A8F" }}>{f.note}</span>}
              </div>
              <DeleteButton onDelete={() => removeFootage(f.id)} itemName="этот материал" />
            </div>
            <div className="flex gap-1.5 mt-2 overflow-x-auto">
              {CONFIG.footageStatuses.map((s) => (
                <button
                  key={s}
                  onClick={() => updateFootage(f.id, { status: s })}
                  className="text-xs px-2 py-1 rounded-md whitespace-nowrap"
                  style={{
                    background: f.status === s ? "#9146FF" : "#0F0518",
                    color: f.status === s ? "#0F0518" : "#8A8A8F",
                    border: "1px solid #3A2459",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            {f.status === "Не разобрано" && (
              <div className="mt-2">
                <LinkAction onClick={() => footageToContent(f)}>▦ Пора монтировать → в Планер</LinkAction>
              </div>
            )}
          </Card>
        ))}
        {filtered.length === 0 && <EmptyState icon="📼" title="Нет материала" hint="Заноси всё отснятое, чтобы не забыть, что уже лежит на диске." />}
      </div>
    </div>
  );
}

/* ============================================================
   COMMENT / DM INSIGHTS
   ============================================================ */
function CommentInsights() {
  const { insights, addInsight, removeInsight, promoteInsight } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ text: "", tag: CONFIG.insightTags[0], source: "" });

  const submit = () => {
    if (!form.text.trim()) return;
    addInsight(form);
    setForm({ text: "", tag: CONFIG.insightTags[0], source: "" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>Инсайты аудитории</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Запись"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#5A5A5F" }}>Вопросы и комментарии из DM/комментов — источник идей для контента.</p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <textarea
            placeholder="Что написали/спросили"
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
            rows={2}
            className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.tag}
              onChange={(e) => setForm({ ...form, tag: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.insightTags.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input
              placeholder="Платформа"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium mt-1" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex flex-col gap-2 px-1">
        {insights.map((i) => (
          <Card key={i.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1 flex-1">
                <p className="text-sm" style={{ color: "#EDEDEF" }}>{i.text}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge>{i.tag}</Badge>
                  {i.source && <Badge>{i.source}</Badge>}
                  <span className="text-xs num" style={{ color: "#5A5A5F" }}>{i.date}</span>
                </div>
              </div>
              <DeleteButton onDelete={() => removeInsight(i.id)} itemName="этот инсайт" />
            </div>
            {i.tag === "Идея для видео" && (
              <button
                onClick={() => promoteInsight(i)}
                className="text-xs px-2 py-1.5 rounded-md mt-2 font-medium"
                style={{ background: "#9146FF20", color: "#9146FF", border: "1px solid #9146FF" }}
              >
                → В банк идей
              </button>
            )}
          </Card>
        ))}
        {insights.length === 0 && <EmptyState icon="💬" title="Нет инсайтов" hint="Вопросы из комментов и DM — лучший источник идей для контента." />}
      </div>
    </div>
  );
}

/* ============================================================
   GOALS & REFLECTION
   ============================================================ */
function GoalsReflection() {
  const { reflections, addReflection, removeReflection, content, audience, audienceGoals, retention, addRetention, removeRetention } = useStore();
  const [note, setNote] = useState("");
  const [showRetentionForm, setShowRetentionForm] = useState(false);
  const [retForm, setRetForm] = useState({ contentTitle: "", reason: "" });

  const published = content.filter((c) => c.status === "Опубликовано").length;
  const latest = audience[audience.length - 1] || { tt: 0, tg: 0, yt: 0, ig: 0 };
  const daysLeft = daysUntil(CONFIG.brand.deadline);

  const submit = () => {
    if (!note.trim()) return;
    addReflection(note);
    setNote("");
  };

  const submitRetention = () => {
    if (!retForm.contentTitle.trim() || !retForm.reason.trim()) return;
    addRetention(retForm);
    setRetForm({ contentTitle: "", reason: "" });
    setShowRetentionForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>
          Цели и рефлексия
        </h1>
        <p className="text-sm mt-1" style={{ color: "#8A8A8F" }}>{daysLeft} дней до 31 авг</p>
      </div>

      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#EDEDEF" }}>KPI лета</div>
        <div className="flex flex-col gap-2 text-xs">
          <div className="flex justify-between"><span style={{ color: "#8A8A8F" }}>Telegram</span><span className="num" style={{ color: "#EDEDEF" }}>{latest.tg}{audienceGoals.tg ? ` / ${audienceGoals.tg}` : ""}</span></div>
          <div className="flex justify-between"><span style={{ color: "#8A8A8F" }}>Instagram</span><span className="num" style={{ color: "#EDEDEF" }}>{latest.ig}{audienceGoals.ig ? ` / ${audienceGoals.ig}` : ""}</span></div>
          <div className="flex justify-between"><span style={{ color: "#8A8A8F" }}>Контент</span><span className="num" style={{ color: "#EDEDEF" }}>{published} / {CONFIG.contentGoal.min}–{CONFIG.contentGoal.max}</span></div>
        </div>
      </Card>

      <Card className="p-4 mx-1 flex flex-col gap-3">
        <div className="text-sm font-medium" style={{ color: "#EDEDEF" }}>Новая заметка</div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Что получилось, что нет, какие выводы..."
          rows={3}
          className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
          style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
        />
        <button
          onClick={submit}
          className="text-sm px-3 py-2 rounded-lg font-medium"
          style={{ background: "#5FA86E", color: "#0F0518" }}
        >
          Сохранить
        </button>
      </Card>

      <div className="flex flex-col gap-2 px-1">
        {reflections.map((r) => (
          <Card key={r.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <p className="text-sm flex-1" style={{ color: "#EDEDEF" }}>{r.note}</p>
              <DeleteButton onDelete={() => removeReflection(r.id)} itemName="эту заметку" />
            </div>
            <span className="text-xs num mt-1 block" style={{ color: "#5A5A5F" }}>{r.date}</span>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between px-1 mt-2">
        <h2 className="text-lg font-semibold" style={{ color: "#EDEDEF" }}>Retention notes</h2>
        <button
          onClick={() => setShowRetentionForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showRetentionForm ? "Закрыть" : "+ Заметка"}
        </button>
      </div>
      <p className="text-xs px-1 -mt-2" style={{ color: "#5A5A5F" }}>Почему видео не сработало — без цифр, просто вывод для следующего раза.</p>

      {showRetentionForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Какое видео"
            value={retForm.contentTitle}
            onChange={(e) => setRetForm({ ...retForm, contentTitle: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <textarea
            placeholder="Почему не сработало (твой вывод)"
            value={retForm.reason}
            onChange={(e) => setRetForm({ ...retForm, reason: e.target.value })}
            rows={2}
            className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button onClick={submitRetention} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex flex-col gap-2 px-1">
        {retention.map((r) => (
          <Card key={r.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1 flex-1">
                <span className="text-sm font-medium" style={{ color: "#EDEDEF" }}>{r.contentTitle}</span>
                <span className="text-xs" style={{ color: "#8A8A8F" }}>{r.reason}</span>
                <span className="text-xs num" style={{ color: "#5A5A5F" }}>{r.date}</span>
              </div>
              <DeleteButton onDelete={() => removeRetention(r.id)} itemName="эту заметку" />
            </div>
          </Card>
        ))}
        {retention.length === 0 && <EmptyState icon="📉" title="Нет заметок" hint="Когда видео не зайдёт — запиши почему. Это твоя база обучения." />}
      </div>
    </div>
  );
}

/* ============================================================
   FINANCES — доходы (из проектов) + расходы + прибыль
   ============================================================ */
/* ============================================================
   ДОХОДЫ — заработок по проектам, разбивка, динамика
   ============================================================ */
function Finances() {
  const { projects } = useStore();

  const paid = projects.filter((p) => p.paid);
  const earned = paid.reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const pending = projects.filter((p) => !p.paid && !p.archived).reduce((s, p) => s + (Number(p.payment) || 0), 0);
  const avgCheck = paid.length ? Math.round(earned / paid.length) : 0;

  // Разбивка по клиентам
  const byClient = useMemo(() => {
    const map = {};
    paid.forEach((p) => {
      const key = p.client || "—";
      map[key] = (map[key] || 0) + (Number(p.payment) || 0);
    });
    return Object.entries(map)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);
  }, [projects]);

  const maxClient = byClient.length ? byClient[0].total : 1;
  const topClient = byClient[0];

  return (
    <div className="flex flex-col gap-4 pb-24">
      <h1 style={{ color: "#F0EEF5" }}>Доходы</h1>

      {/* Главная цифра */}
      <Card className="p-5 mx-1 text-center">
        <div className="text-[10px] mb-1.5" style={{ color: "#635a75", letterSpacing: "0.1em" }}>ЗАРАБОТАНО ВСЕГО</div>
        <div className="num" style={{ fontSize: "38px", color: "#5FA86E", lineHeight: 1 }}>
          ${earned.toLocaleString()}
        </div>
        {pending > 0 && (
          <div className="text-xs mt-2.5" style={{ color: "#D9A03B" }}>
            + ${pending.toLocaleString()} ждёт оплаты
          </div>
        )}
      </Card>

      <div className="grid grid-cols-3 gap-2 px-1">
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#635a75" }}>ПРОЕКТОВ</div>
          <div className="num text-base" style={{ color: "#F0EEF5" }}>{paid.length}</div>
        </Card>
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#635a75" }}>СРЕДНИЙ ЧЕК</div>
          <div className="num text-base" style={{ color: "#F0EEF5" }}>${avgCheck.toLocaleString()}</div>
        </Card>
        <Card className="p-3">
          <div className="text-[10px] mb-1" style={{ color: "#635a75" }}>КЛИЕНТОВ</div>
          <div className="num text-base" style={{ color: "#F0EEF5" }}>{byClient.length}</div>
        </Card>
      </div>

      {topClient && (
        <Card className="p-3 mx-1 flex items-center justify-between">
          <span className="text-xs" style={{ color: "#9B93AB" }}>Топ-клиент — {topClient.name}</span>
          <span className="num text-sm" style={{ color: "#9146FF" }}>${topClient.total.toLocaleString()}</span>
        </Card>
      )}

      {/* Разбивка по клиентам */}
      {byClient.length > 0 && (
        <Card className="p-4 mx-1">
          <div className="text-sm font-medium mb-3" style={{ color: "#F0EEF5" }}>Кто сколько принёс</div>
          <div className="flex flex-col gap-2.5">
            {byClient.map((c) => (
              <div key={c.name} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span style={{ color: "#F0EEF5" }}>{c.name}</span>
                  <span className="num" style={{ color: "#9B93AB" }}>${c.total.toLocaleString()}</span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: "#2E1B47" }}>
                  <div className="h-full rounded-full" style={{ width: `${(c.total / maxClient) * 100}%`, background: "linear-gradient(90deg, #9146FF, #9146FFCC)" }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {byClient.length === 0 && (
        <EmptyState icon="💰" title="Пока нет доходов" hint="Отметь проекты как оплаченные во вкладке Клиенты — они появятся здесь." />
      )}
    </div>
  );
}

/* ============================================================
   INSPIRATION BANK — референсы с тегами приёмов
   ============================================================ */
function InspirationBank() {
  const { inspiration, addInspiration, updateInspiration, removeInspiration, inspirationToIdea } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterTag, setFilterTag] = useState("all");
  const [form, setForm] = useState({ title: "", link: "", tags: [], note: "" });

  const filtered = filterTag === "all"
    ? inspiration
    : inspiration.filter((i) => (i.tags || []).includes(filterTag));

  const toggleFormTag = (tagId) =>
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tagId) ? f.tags.filter((t) => t !== tagId) : [...f.tags, tagId],
    }));

  const submit = () => {
    if (!form.title.trim()) return;
    addInspiration(form);
    setForm({ title: "", link: "", tags: [], note: "" });
    setShowForm(false);
  };

  const tagById = (id) => CONFIG.inspirationTags.find((t) => t.id === id);

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>Банк вдохновения</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Референс"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#5A5A5F" }}>
        Приёмы, которые хочешь повторить. Ссылку кидай с таймкодом — потом не придётся искать момент.
      </p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Что за приём"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Ссылка (youtu.be/...?t=463)"
            value={form.link}
            onChange={(e) => setForm({ ...form, link: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="flex gap-1.5 flex-wrap">
            {CONFIG.inspirationTags.map((t) => (
              <button
                key={t.id}
                onClick={() => toggleFormTag(t.id)}
                className="text-xs px-2.5 py-1 rounded-full"
                style={{
                  background: form.tags.includes(t.id) ? t.color : "#3A2459",
                  color: form.tags.includes(t.id) ? "#0F0518" : "#8A8A8F",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <input
            placeholder="Заметка (как это сделано)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterTag("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterTag === "all" ? "#9146FF" : "#3A2459", color: filterTag === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все ({inspiration.length})
        </button>
        {CONFIG.inspirationTags.map((t) => {
          const count = inspiration.filter((i) => (i.tags || []).includes(t.id)).length;
          if (count === 0) return null;
          return (
            <button
              key={t.id}
              onClick={() => setFilterTag(t.id)}
              className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
              style={{ background: filterTag === t.id ? t.color : "#3A2459", color: filterTag === t.id ? "#0F0518" : "#8A8A8F" }}
            >
              {t.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 px-1">
        {filtered.map((i) => (
          <Card key={i.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <EditableTitle
                  value={i.title}
                  onSave={(v) => updateInspiration(i.id, { title: v })}
                  className="text-sm font-medium"
                  style={{ color: "#EDEDEF" }}
                />
                <div className="flex gap-1.5 flex-wrap">
                  {(i.tags || []).map((tid) => {
                    const t = tagById(tid);
                    return t ? <Badge key={tid} color={t.color}>{t.label}</Badge> : null;
                  })}
                </div>
                {i.note && <span className="text-xs" style={{ color: "#8A8A8F" }}>{i.note}</span>}
                {i.link && (
                  <a href={i.link} target="_blank" rel="noreferrer" className="text-xs truncate" style={{ color: "#9146FF" }}>
                    {i.link.replace(/^https?:\/\//, "")}
                  </a>
                )}
              </div>
              <DeleteButton onDelete={() => removeInspiration(i.id)} itemName="этот референс" />
            </div>
            <div className="mt-2.5">
              <LinkAction onClick={() => inspirationToIdea(i)}>✦ Хочу применить → в Идеи</LinkAction>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState icon="✨" title="Пусто" hint="Увидел крутой приём — закинь сюда с таймкодом и тегом." />
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   NOTES — учебные заметки, конспекты
   ============================================================ */
function StudyNotes() {
  const { notes, addNote, updateNote, removeNote, noteToIdea } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [form, setForm] = useState({ title: "", source: "", body: "" });

  const submit = () => {
    if (!form.title.trim()) return;
    addNote(form);
    setForm({ title: "", source: "", body: "" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>Заметки</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Заметка"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#5A5A5F" }}>
        Конспекты книг, видео, курсов — то, к чему возвращаешься.
      </p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Заголовок"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <input
            placeholder="Источник (книга / видео / автор)"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <textarea
            placeholder="Конспект"
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            rows={5}
            className="px-3 py-2 rounded-lg text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF", lineHeight: 1.6 }}
          />
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 px-1">
        {notes.map((n) => {
          const isOpen = expanded === n.id;
          return (
            <Card key={n.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <EditableTitle
                    value={n.title}
                    onSave={(v) => updateNote(n.id, { title: v })}
                    className="text-sm font-medium"
                    style={{ color: "#EDEDEF" }}
                  />
                  {n.source && <span className="text-xs" style={{ color: "#5A5A5F" }}>{n.source}</span>}
                </div>
                <DeleteButton onDelete={() => removeNote(n.id)} itemName="эту заметку" />
              </div>

              <p
                onClick={() => setExpanded(isOpen ? null : n.id)}
                className="text-xs mt-2 cursor-pointer whitespace-pre-wrap"
                style={{
                  color: "#8A8A8F",
                  lineHeight: 1.6,
                  display: isOpen ? "block" : "-webkit-box",
                  WebkitLineClamp: isOpen ? "none" : 3,
                  WebkitBoxOrient: "vertical",
                  overflow: isOpen ? "visible" : "hidden",
                }}
              >
                {n.body}
              </p>
              {n.body && n.body.length > 100 && (
                <button
                  onClick={() => setExpanded(isOpen ? null : n.id)}
                  className="text-xs mt-1.5"
                  style={{ color: "#9146FF" }}
                >
                  {isOpen ? "Свернуть" : "Читать"}
                </button>
              )}
              <div className="mt-2.5">
                <LinkAction onClick={() => noteToIdea(n)}>✦ Сделать видео → в Идеи</LinkAction>
              </div>
            </Card>
          );
        })}
        {notes.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState icon="🧠" title="Нет заметок" hint="Посмотрел видео, прочитал главу — законспектируй сюда." />
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   RESOURCES — софт, плагины, книги, footage
   ============================================================ */
function Resources() {
  const { resources, addResource, updateResource, removeResource } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState("all");
  const [form, setForm] = useState({ name: "", type: CONFIG.resourceTypes[0], link: "", note: "" });

  const filtered = filterType === "all" ? resources : resources.filter((r) => r.type === filterType);

  const submit = () => {
    if (!form.name.trim()) return;
    addResource(form);
    setForm({ name: "", type: CONFIG.resourceTypes[0], link: "", note: "" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 className="text-xl font-semibold" style={{ color: "#EDEDEF" }}>Ресурсы</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Ресурс"}
        </button>
      </div>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Название"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            >
              {CONFIG.resourceTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
            <input
              placeholder="Ссылка"
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              className="px-3 py-2 rounded-lg text-sm outline-none"
              style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
            />
          </div>
          <input
            placeholder="Заметка"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="px-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #3A2459", color: "#EDEDEF" }}
          />
          <button onClick={submit} className="text-sm px-3 py-2 rounded-lg font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      <div className="flex gap-2 px-1 overflow-x-auto pb-1">
        <button
          onClick={() => setFilterType("all")}
          className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
          style={{ background: filterType === "all" ? "#9146FF" : "#3A2459", color: filterType === "all" ? "#0F0518" : "#8A8A8F" }}
        >
          Все
        </button>
        {CONFIG.resourceTypes.map((t) => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap"
            style={{ background: filterType === t ? "#9146FF" : "#3A2459", color: filterType === t ? "#0F0518" : "#8A8A8F" }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 px-1">
        {filtered.map((r) => (
          <Card key={r.id} className="p-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex flex-col gap-1 flex-1 min-w-0">
                <EditableTitle
                  value={r.name}
                  onSave={(v) => updateResource(r.id, { name: v })}
                  className="text-sm font-medium"
                  style={{ color: "#EDEDEF" }}
                />
                <Badge>{r.type}</Badge>
                {r.note && <span className="text-xs mt-0.5" style={{ color: "#8A8A8F" }}>{r.note}</span>}
                {r.link && (
                  <a href={r.link} target="_blank" rel="noreferrer" className="text-xs truncate" style={{ color: "#9146FF" }}>
                    {r.link.replace(/^https?:\/\//, "")}
                  </a>
                )}
              </div>
              <DeleteButton onDelete={() => removeResource(r.id)} itemName="этот ресурс" />
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState icon="🧰" title="Пусто" hint="Софт, плагины, книги, practice footage — всё в одном месте." />
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   BRAND BANK
   ============================================================ */
function ColorSwatch({ color }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(color.hex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button onClick={copy} className="flex items-center gap-3 p-3 rounded-xl w-full text-left" style={{ background: "#0F0518", border: "1px solid #3A2459" }}>
      <div className="w-10 h-10 rounded-lg flex-shrink-0" style={{ background: color.hex, border: "1px solid #3A2459" }} />
      <div className="flex flex-col flex-1">
        <span className="text-sm font-medium" style={{ color: "#EDEDEF" }}>{color.name}</span>
        <span className="text-xs num" style={{ color: "#8A8A8F" }}>{color.hex} · {color.pantone}</span>
      </div>
      <span className="text-xs" style={{ color: copied ? "#5FA86E" : "#5A5A5F" }}>{copied ? "✓" : "copy"}</span>
    </button>
  );
}

/* ============================================================
   АПГРЕЙДЫ — идеи по улучшению самого приложения
   ============================================================ */
/* ============================================================
   ГАЙД — как пользоваться приложением
   ============================================================ */
const GUIDE_SECTIONS = [
  {
    id: "flow",
    icon: "🔄",
    title: "Как всё связано",
    body: "Приложение — это конвейер. Идея проходит путь от мысли до опубликованного видео, и на каждом шаге есть кнопка, которая передаёт её дальше.",
    steps: [
      "Увидел приём у другого монтажёра → записал во Вдохновение",
      "Нажал «Хочу применить» → тема улетела в Идеи",
      "В Идеях придумал хук → нажал «В планер»",
      "В Планере поставил дату и статус → снимаешь и монтируешь",
      "Опубликовал → вписал просмотры прямо в карточку",
      "Если не зашло → записал вывод в Retention (вкладка Цели)",
    ],
  },
  {
    id: "daily",
    icon: "◉",
    title: "Что делать каждый день",
    body: "Открывай «Сегодня» — там видно, сколько дней до дедлайна, что в работе прямо сейчас и сколько заработано.",
    steps: [
      "Утром: глянул «Сегодня» — что горит",
      "Появилась идея → сразу в «Идеи», не держи в голове",
      "Отснял материал → занеси в Footage, чтобы не забыть, что уже лежит на диске",
      "Вечером: отметь галочки в «Неделя»",
    ],
  },
  {
    id: "content",
    icon: "▦",
    title: "Планер — куда вписывать видео",
    body: "Это главная вкладка для контента. Каждая карточка — одна единица контента: ролик, пост, сторис.",
    steps: [
      "«+ Контент» — создаёшь карточку: название, площадка, пилар, дата",
      "Статусы: Идея → Сценарий → Съёмка → Монтаж → Опубликовано",
      "Когда статус «Опубликовано» — появляются поля для просмотров и лайков, вписывай их туда",
      "Три вида: Список (всё подряд), Неделя (по дням), Месяц (сетка с точками по пиларам)",
      "Кнопка 🔗 Repurpose — одно видео размножается на несколько площадок сразу",
    ],
  },
  {
    id: "clients",
    icon: "◆",
    title: "Клиенты и деньги",
    body: "Две вкладки внутри: Аутрич — кому пишешь, Проекты — с кем уже работаешь.",
    steps: [
      "Аутрич: заносишь канал, которому написал, ставишь статус «Отправил»",
      "Ответили → кнопка «Согласились» переносит его в Проекты",
      "В Проектах: название видео, сумма, дедлайн, ссылка на футаж",
      "Оплатили → жми «Отметить оплату», сумма попадёт в Доходы",
      "Вкладка Доходы показывает, сколько заработал и кто из клиентов принёс больше всех",
    ],
  },
  {
    id: "notes",
    icon: "🧠",
    title: "База знаний",
    body: "Всё, что учишь и собираешь.",
    steps: [
      "Вдохновение — чужие приёмы со ссылкой на таймкод",
      "Заметки — конспекты книг и видео, из них можно сделать тему для контента",
      "Ресурсы — софт, плагины, книги",
      "Апгрейды — что доработать в самом этом приложении",
    ],
  },
  {
    id: "data",
    icon: "🔒",
    title: "Данные и сохранность",
    body: "Всё сохраняется автоматически через 1 секунду после изменения.",
    steps: [
      "Точка внизу меню: зелёная — всё в облаке, жёлтая или красная — есть проблема",
      "Красная? Кликни по ней — приложение попробует переподключиться",
      "Раз в неделю заходи в Brand Bank → «Скачать бэкап» — файл на компьютере это гарантия",
      "Если данные пропали — Brand Bank → «Загрузить» и выбери файл бэкапа",
    ],
  },
];

function Guide() {
  const [open, setOpen] = useState("flow");

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="px-1">
        <h1 style={{ color: "#F0EEF5" }}>Как пользоваться</h1>
        <p className="text-sm mt-1" style={{ color: "#9B93AB" }}>
          Короткая инструкция по каждой части приложения
        </p>
      </div>

      <div className="flex flex-col gap-2 px-1">
        {GUIDE_SECTIONS.map((sec) => {
          const isOpen = open === sec.id;
          return (
            <Card key={sec.id} className="overflow-hidden">
              <button
                onClick={() => setOpen(isOpen ? null : sec.id)}
                className="w-full flex items-center gap-3 p-4 text-left"
                style={{ background: "transparent" }}
              >
                <span style={{ fontSize: "18px" }}>{sec.icon}</span>
                <span className="flex-1 text-sm font-medium" style={{ color: "#F0EEF5" }}>{sec.title}</span>
                <span
                  className="text-xs flex-shrink-0"
                  style={{ color: "#635a75", transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}
                >
                  ▾
                </span>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 flex flex-col gap-3" style={{ animation: "slideUp 0.2s ease" }}>
                  <p className="text-xs" style={{ color: "#9B93AB", lineHeight: 1.6 }}>{sec.body}</p>
                  <div className="flex flex-col gap-2">
                    {sec.steps.map((step, i) => (
                      <div key={i} className="flex gap-2.5 items-start">
                        <span
                          className="num text-[10px] flex-shrink-0 rounded-md flex items-center justify-center"
                          style={{ color: "#9146FF", background: "#9146FF18", width: "18px", height: "18px", marginTop: "1px" }}
                        >
                          {i + 1}
                        </span>
                        <span className="text-xs flex-1" style={{ color: "#C9C2D6", lineHeight: 1.55 }}>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="p-4 mx-1" style={{ borderColor: "#9146FF55" }}>
        <div className="text-sm font-medium mb-1.5" style={{ color: "#F0EEF5" }}>Главное правило</div>
        <p className="text-xs" style={{ color: "#9B93AB", lineHeight: 1.6 }}>
          Не держи ничего в голове. Пришла мысль — записал в Идеи. Отснял — занёс в Footage.
          Увидел крутой приём — во Вдохновение. Приложение само проведёт это дальше по цепочке.
        </p>
      </Card>
    </div>
  );
}

function Upgrades() {
  const { upgrades, addUpgrade, updateUpgrade, removeUpgrade } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState("open");
  const [form, setForm] = useState({ title: "", note: "", priority: "want" });

  const prioById = (id) => CONFIG.upgradePriorities.find((p) => p.id === id);

  const filtered = upgrades.filter((u) => {
    if (filter === "open") return u.status !== "Готово";
    if (filter === "done") return u.status === "Готово";
    return true;
  });

  // Сортировка: сначала по важности, потом новые
  const order = { must: 0, want: 1, maybe: 2 };
  const sorted = [...filtered].sort((a, b) => {
    const d = (order[a.priority] ?? 9) - (order[b.priority] ?? 9);
    return d !== 0 ? d : new Date(b.date) - new Date(a.date);
  });

  const openCount = upgrades.filter((u) => u.status !== "Готово").length;
  const doneCount = upgrades.filter((u) => u.status === "Готово").length;

  const submit = () => {
    if (!form.title.trim()) return;
    addUpgrade(form);
    setForm({ title: "", note: "", priority: "want" });
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex items-center justify-between px-1">
        <h1 style={{ color: "#F0EEF5" }}>Апгрейды</h1>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="text-sm px-3 py-1.5 rounded-lg font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          {showForm ? "Закрыть" : "+ Идея"}
        </button>
      </div>
      <p className="text-xs px-1" style={{ color: "#635a75" }}>
        Что доработать в самом приложении. Записывай сразу, как заметил — потом соберём в задачу.
      </p>

      {showForm && (
        <Card className="p-4 mx-1 flex flex-col gap-3">
          <input
            placeholder="Что улучшить"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5" }}
          />
          <textarea
            placeholder="Зачем это нужно / как должно работать"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            rows={2}
            className="px-3 py-2.5 rounded-xl text-sm outline-none resize-none"
            style={{ background: "#0F0518", border: "1px solid #2E1B47", color: "#F0EEF5", lineHeight: 1.5 }}
          />
          <div className="flex gap-1.5">
            {CONFIG.upgradePriorities.map((p) => (
              <button
                key={p.id}
                onClick={() => setForm({ ...form, priority: p.id })}
                className="flex-1 text-xs py-2 rounded-lg font-medium"
                style={{
                  background: form.priority === p.id ? p.color : "#0F0518",
                  color: form.priority === p.id ? "#0F0518" : "#9B93AB",
                  border: `1px solid ${form.priority === p.id ? p.color : "#2E1B47"}`,
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button onClick={submit} className="text-sm px-3 py-2.5 rounded-xl font-medium" style={{ background: "#5FA86E", color: "#0F0518" }}>
            Сохранить
          </button>
        </Card>
      )}

      {/* Фильтр */}
      <div className="flex gap-1 p-1 rounded-xl mx-1" style={{ background: "#17092A", border: "1px solid #2E1B47" }}>
        {[
          { id: "open", label: `Активные (${openCount})` },
          { id: "done", label: `Готово (${doneCount})` },
          { id: "all", label: "Все" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className="flex-1 text-xs py-2 rounded-lg"
            style={{
              background: filter === f.id ? "#9146FF" : "transparent",
              color: filter === f.id ? "#0F0518" : "#9B93AB",
              fontWeight: filter === f.id ? 600 : 500,
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 px-1">
        {sorted.map((u) => {
          const prio = prioById(u.priority);
          const done = u.status === "Готово";
          return (
            <Card key={u.id} className="p-3" style={done ? { opacity: 0.55 } : {}}>
              <div className="flex justify-between items-start gap-2">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <EditableTitle
                    value={u.title}
                    onSave={(v) => updateUpgrade(u.id, { title: v })}
                    className="text-sm font-medium"
                    style={{ color: "#F0EEF5", textDecoration: done ? "line-through" : "none" }}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    {prio && <Badge color={prio.color} bg={`${prio.color}22`}>{prio.label}</Badge>}
                    <span className="num text-xs" style={{ color: "#635a75" }}>{u.date}</span>
                  </div>
                  {u.note && <span className="text-xs mt-0.5" style={{ color: "#9B93AB", lineHeight: 1.5 }}>{u.note}</span>}
                </div>
                <DeleteButton onDelete={() => removeUpgrade(u.id)} itemName="эту идею" />
              </div>

              <div className="flex gap-1.5 mt-2.5">
                {CONFIG.upgradeStatuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateUpgrade(u.id, { status: s })}
                    className="flex-1 text-xs py-1.5 rounded-lg"
                    style={{
                      background: u.status === s ? (s === "Готово" ? "#5FA86E" : "#9146FF") : "#0F0518",
                      color: u.status === s ? "#0F0518" : "#9B93AB",
                      border: "1px solid #2E1B47",
                      fontWeight: u.status === s ? 600 : 450,
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Card>
          );
        })}
        {sorted.length === 0 && (
          <EmptyState icon="🛠" title="Пока пусто" hint="Заметил, чего не хватает в приложении — запиши сюда, пока не забыл." />
        )}
      </div>
    </div>
  );
}

function BrandBank() {
  return (
    <div className="flex flex-col gap-5 pb-24">
      <div className="px-1">
        <h1 style={{ color: "#F0EEF5" }}>Brand Bank</h1>
        <p className="text-sm mt-1" style={{ color: "#9B93AB" }}>Все активы bone.aep в одном месте</p>
      </div>

      {/* Logo */}
      <Card className="p-8 mx-1 flex flex-col items-center gap-4">
        <BoneLogo height={40} showTagline />
        <a href={`https://${CONFIG.website}`} target="_blank" rel="noreferrer" className="text-xs num mt-1" style={{ color: "#9146FF" }}>
          {CONFIG.website}
        </a>
      </Card>

      {/* Правила логотипа */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#F0EEF5" }}>Правила логотипа</div>
        <div className="flex flex-col gap-2">
          {CONFIG.logoRules.map((rule, i) => (
            <div key={i} className="flex gap-2.5 items-start">
              <span className="num text-xs flex-shrink-0 mt-0.5" style={{ color: "#9146FF" }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="text-xs" style={{ color: "#9B93AB", lineHeight: 1.55 }}>{rule}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Social links */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#EDEDEF" }}>Соцсети</div>
        <div className="flex flex-col gap-2">
          {CONFIG.social.map((s) => (
            <a
              key={s.id}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between py-2 px-1 border-b last:border-0"
              style={{ borderColor: "#3A2459" }}
            >
              <span className="text-sm" style={{ color: "#EDEDEF" }}>{s.label}</span>
              <span className="text-xs num" style={{ color: "#9146FF" }}>{s.handle}</span>
            </a>
          ))}
        </div>
      </Card>

      {/* Primary colors */}
      <div className="px-1">
        <div className="text-sm font-medium mb-2" style={{ color: "#EDEDEF" }}>Основные цвета</div>
        <div className="flex flex-col gap-2">
          {CONFIG.brandColors.primary.map((c) => <ColorSwatch key={c.hex} color={c} />)}
        </div>
      </div>

      {/* Secondary colors */}
      <div className="px-1">
        <div className="text-sm font-medium mb-2" style={{ color: "#EDEDEF" }}>Дополняющие цвета</div>
        <div className="flex flex-col gap-2">
          {CONFIG.brandColors.secondary.map((c) => <ColorSwatch key={c.hex} color={c} />)}
        </div>
      </div>

      {/* Typography */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-3" style={{ color: "#F0EEF5" }}>Типографика</div>
        <div className="flex flex-col gap-3">
          {[
            { label: "Дисплей", value: CONFIG.typography.display, sample: "bone.aep", style: { fontSize: "20px", fontWeight: 700, letterSpacing: "-0.03em" } },
            { label: "Текст", value: CONFIG.typography.body, sample: "Основной текст интерфейса", style: { fontSize: "14px", fontWeight: 450 } },
            { label: "Цифры", value: CONFIG.typography.numbers, sample: "$8,094 · 1,100", style: { fontSize: "16px" }, cls: "num" },
            { label: "Акцент", value: CONFIG.typography.accent, sample: CONFIG.tagline, style: { fontFamily: "Playfair Display, serif", fontStyle: "italic", fontSize: "15px" } },
          ].map((t) => (
            <div key={t.label} className="flex flex-col gap-1 pb-3 border-b last:border-0 last:pb-0" style={{ borderColor: "#2E1B47" }}>
              <div className="flex justify-between items-baseline gap-3">
                <span className="text-[10px] uppercase flex-shrink-0" style={{ color: "#635a75", letterSpacing: "0.08em" }}>{t.label}</span>
                <span className="text-[11px] text-right" style={{ color: "#9B93AB" }}>{t.value}</span>
              </div>
              <span className={t.cls || ""} style={{ color: "#F0EEF5", ...t.style }}>{t.sample}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Brand voice / vision */}
      <Card className="p-4 mx-1">
        <div className="text-sm font-medium mb-2" style={{ color: "#EDEDEF" }}>Видение</div>
        <p className="text-sm" style={{ color: "#8A8A8F" }}>{CONFIG.brand.vision}</p>
      </Card>

      <DataBackup />
    </div>
  );
}

/* Бэкап данных — скачать/загрузить всё в файл. Страховка от потери. */
function DataBackup() {
  const { exportData, importData } = useStore();
  const confirm = useConfirm();
  const fileRef = useRef(null);

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await confirm({
      title: "Загрузить из файла?",
      message: "Текущие данные будут заменены содержимым файла. Сделай бэкап заранее, если нужно.",
      confirmLabel: "Загрузить",
    });
    if (!ok) { e.target.value = ""; return; }
    const text = await file.text();
    const success = importData(text);
    if (!success) {
      await confirm({ title: "Не получилось", message: "Файл повреждён или неверного формата.", confirmLabel: "Ок" });
    }
    e.target.value = "";
  };

  return (
    <Card className="p-4 mx-1">
      <div className="text-sm font-medium mb-1" style={{ color: "#F0EEF5" }}>Бэкап данных</div>
      <p className="text-xs mb-3" style={{ color: "#635a75", lineHeight: 1.5 }}>
        Скачай всё в файл на всякий случай. Если что-то случится с базой — восстановишь одним кликом.
      </p>
      <div className="flex gap-2">
        <button
          onClick={exportData}
          className="flex-1 text-sm py-2.5 rounded-xl font-medium"
          style={{ background: "#9146FF", color: "#0F0518" }}
        >
          ↓ Скачать бэкап
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex-1 text-sm py-2.5 rounded-xl font-medium"
          style={{ background: "#1E0E33", color: "#9146FF", border: "1px solid #9146FF" }}
        >
          ↑ Загрузить
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImport} style={{ display: "none" }} />
      </div>
    </Card>
  );
}

/* ============================================================
   NAV + APP SHELL
   ============================================================ */
const TABS = [
  { id: "dashboard", label: "Сегодня", icon: "◉", group: "Обзор" },
  { id: "weekly", label: "Неделя", icon: "✓", group: "Обзор" },
  { id: "goals", label: "Цели", icon: "◎", group: "Обзор" },

  { id: "planner", label: "Планер", icon: "▦", group: "Контент" },
  { id: "ideas", label: "Идеи", icon: "✦", group: "Контент" },
  { id: "inspiration", label: "Вдохновение", icon: "✨", group: "Контент" },
  { id: "footage", label: "Footage", icon: "▶", group: "Контент" },
  { id: "trends", label: "Trend Radar", icon: "◈", group: "Контент" },

  { id: "audience", label: "Рост", icon: "↗", group: "Аудитория" },
  { id: "telegram", label: "Telegram", icon: "✈", group: "Аудитория" },
  { id: "insights", label: "Инсайты", icon: "💬", group: "Аудитория" },

  { id: "projects", label: "Клиенты", icon: "◆", group: "Бизнес" },
  { id: "finances", label: "Доходы", icon: "$", group: "Бизнес" },
  { id: "brand", label: "Brand Bank", icon: "🦴", group: "Бизнес" },

  { id: "notes", label: "Заметки", icon: "🧠", group: "База знаний" },
  { id: "resources", label: "Ресурсы", icon: "🧰", group: "База знаний" },
  { id: "upgrades", label: "Апгрейды", icon: "🛠", group: "База знаний" },
  { id: "guide", label: "Как пользоваться", icon: "?", group: "База знаний" },
];

const TAB_GROUPS = ["Обзор", "Контент", "Аудитория", "Бизнес", "База знаний"];

/* Главные вкладки в нижнем меню на телефоне — остальные под кнопкой "Ещё" */
const MOBILE_MAIN = ["dashboard", "planner", "weekly", "ideas"];

function BoneOSInner() {
  const [tab, setTab] = useState("dashboard");
  const [moreOpen, setMoreOpen] = useState(false);
  const { isLoaded } = useStore();

  if (!isLoaded) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "#0F0518" }}>
        <div className="flex flex-col items-center gap-4" style={{ animation: "pulse 1.6s ease-in-out infinite" }}>
          <BoneLogo height={34} showTagline />
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full md:flex"
      style={{ background: "radial-gradient(120% 80% at 15% 0%, #150A24 0%, #0F0518 55%)" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Playfair+Display:ital@1&display=swap');
        :root {
          --font-display: 'Geist', -apple-system, 'SF Pro Display', system-ui, sans-serif;
          --accent: #9146FF;
        }
        * { font-family: var(--font-display); box-sizing: border-box; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
        body { margin: 0; }
        span, div, p, button, a, label, li { font-weight: 450; }
        h1, h2, h3 { letter-spacing: -0.025em; }

        /* Цифры — табличные, плотный трекинг (Linear/Stripe стиль) */
        .num {
          font-feature-settings: 'tnum' 1, 'cv01' 1;
          font-variant-numeric: tabular-nums;
          letter-spacing: -0.02em;
          font-weight: 560;
        }

        select, input, textarea { -webkit-appearance: none; appearance: none; }
        .tabs-scroll::-webkit-scrollbar { display: none; }
        ::-webkit-scrollbar { width: 7px; height: 7px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2E1B47; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #432B63; }
        .desktop-nav { display: none; }
        .mobile-nav { display: flex; }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.96) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.55; } }

        .content-area > * { animation: slideUp 0.35s cubic-bezier(0.22, 1, 0.36, 1); }

        button { transition: opacity 0.15s ease, background 0.18s ease, color 0.15s ease, transform 0.1s ease; cursor: pointer; }
        button:active { transform: scale(0.975); }
        button:disabled { cursor: not-allowed; }

        input, textarea, select {
          transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
        }
        input:focus, textarea:focus, select:focus {
          border-color: #9146FF !important;
          outline: none;
          box-shadow: 0 0 0 3px rgba(145,70,255,0.12);
        }
        input::placeholder, textarea::placeholder { color: #635a75; }
        input:hover, textarea:hover, select:hover { border-color: #432B63 !important; }

        /* iOS: шрифт < 16px в полях вызывает автозум при фокусе — не даём */
        @media (max-width: 767px) {
          input, textarea, select { font-size: 16px !important; }
          button { min-height: 38px; }
          .content-area { padding-bottom: 110px; }
        }
        /* Убираем подсветку тапа на iOS */
        * { -webkit-tap-highlight-color: transparent; }
        /* Плавный скролл с инерцией */
        .content-area { -webkit-overflow-scrolling: touch; }

        .card-hover { transition: border-color 0.18s ease, transform 0.18s ease; }
        .card-hover:hover { border-color: #432B63 !important; }

        /* Мягкое свечение активного элемента */
        .glow { box-shadow: 0 0 0 1px rgba(145,70,255,0.25), 0 6px 20px rgba(145,70,255,0.18); }

        h1 { font-size: 24px; font-weight: 600; letter-spacing: -0.03em; }
        @media (min-width: 768px) { h1 { font-size: 28px; } }

        @media (min-width: 768px) {
          .desktop-nav { display: flex; }
          .mobile-nav { display: none; }
          .content-area { max-width: 760px; margin: 0 auto; padding: 44px 36px; }
        }
        @media (min-width: 1200px) {
          .content-area { max-width: 900px; }
        }
      `}</style>

      {/* Desktop sidebar */}
      <div
        className="desktop-nav tabs-scroll"
        style={{
          width: "232px",
          flexShrink: 0,
          flexDirection: "column",
          gap: "1px",
          padding: "28px 12px",
          borderRight: "1px solid #3A2459",
          position: "sticky",
          top: 0,
          height: "100vh",
          overflowY: "auto",
        }}
      >
        <div className="px-3 mb-7">
          <BoneLogo height={24} />
        </div>
        {TAB_GROUPS.map((group) => (
          <div key={group} className="mb-4">
            <div className="text-[10px] uppercase px-3 mb-1.5" style={{ color: "#5A5A5F", letterSpacing: "0.08em", fontWeight: 600 }}>
              {group}
            </div>
            {TABS.filter((t) => t.group === group).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`text-sm px-3 py-2 rounded-lg text-left w-full flex items-center gap-2.5 ${tab === t.id ? "glow" : ""}`}
                style={{
                  background: tab === t.id ? "#9146FF" : "transparent",
                  color: tab === t.id ? "#0F0518" : "#8A8A8F",
                  fontWeight: tab === t.id ? 600 : 500,
                }}
                onMouseEnter={(e) => { if (tab !== t.id) e.currentTarget.style.background = "#1B0E2E"; }}
                onMouseLeave={(e) => { if (tab !== t.id) e.currentTarget.style.background = "transparent"; }}
              >
                <span style={{ fontSize: "12px", width: "14px", opacity: tab === t.id ? 1 : 0.6 }}>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        ))}
        <div className="mt-auto pt-3" style={{ borderTop: "1px solid #2E1B47" }}>
          <SyncIndicator />
        </div>
      </div>

      {/* Main content */}
      <div
        className="content-area flex-1 overflow-y-auto px-3 pt-5 max-w-md mx-auto w-full md:max-w-none md:mx-0"
        style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}
      >
        {tab === "dashboard" && <Dashboard />}
        {tab === "planner" && <ContentPlanner />}
        {tab === "weekly" && <WeeklySystem />}
        {tab === "audience" && <AudienceTracker />}
        {tab === "telegram" && <TelegramHub />}
        {tab === "projects" && <ProjectsClients />}
        {tab === "ideas" && <IdeasVault />}
        {tab === "footage" && <FootageLibrary />}
        {tab === "insights" && <CommentInsights />}
        {tab === "trends" && <TrendRadar />}
        {tab === "goals" && <GoalsReflection />}
        {tab === "inspiration" && <InspirationBank />}
        {tab === "finances" && <Finances />}
        {tab === "notes" && <StudyNotes />}
        {tab === "resources" && <Resources />}
        {tab === "upgrades" && <Upgrades />}
        {tab === "guide" && <Guide />}
        {tab === "brand" && <BrandBank />}
      </div>

      {/* Mobile "more" sheet */}
      {moreOpen && (
        <div
          className="mobile-nav"
          onClick={() => setMoreOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 3, 20, 0.7)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            zIndex: 90,
            alignItems: "flex-end",
            animation: "fadeIn 0.15s ease",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl"
            style={{
              background: "#1B0E2E",
              borderTop: "1px solid #3A2459",
              padding: "20px 16px",
              paddingBottom: "calc(20px + env(safe-area-inset-bottom))",
              animation: "scaleIn 0.2s ease",
            }}
          >
            <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: "#3A2459" }} />
            {TAB_GROUPS.map((group) => {
              const items = TABS.filter((t) => t.group === group && !MOBILE_MAIN.includes(t.id));
              if (items.length === 0) return null;
              return (
                <div key={group} className="mb-4">
                  <div className="text-[10px] uppercase px-1 mb-2" style={{ color: "#5A5A5F", letterSpacing: "0.08em", fontWeight: 600 }}>
                    {group}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {items.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => { setTab(t.id); setMoreOpen(false); }}
                        className="flex flex-col items-center gap-1.5 py-3 rounded-xl"
                        style={{
                          background: tab === t.id ? "#9146FF" : "#0F0518",
                          color: tab === t.id ? "#0F0518" : "#8A8A8F",
                          border: "1px solid #3A2459",
                        }}
                      >
                        <span style={{ fontSize: "16px" }}>{t.icon}</span>
                        <span className="text-xs" style={{ fontWeight: 500 }}>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile bottom nav */}
      <div
        className="mobile-nav fixed bottom-0 left-0 right-0 justify-center"
        style={{ paddingBottom: "env(safe-area-inset-bottom)", zIndex: 80 }}
      >
        <div
          className="flex gap-1 p-1.5 rounded-2xl mb-3 mx-3 w-full max-w-md"
          style={{ background: "#1B0E2ECC", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid #3A2459" }}
        >
          {TABS.filter((t) => MOBILE_MAIN.includes(t.id)).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl"
              style={{
                background: tab === t.id ? "#9146FF" : "transparent",
                color: tab === t.id ? "#0F0518" : "#8A8A8F",
              }}
            >
              <span style={{ fontSize: "14px" }}>{t.icon}</span>
              <span className="text-[10px]" style={{ fontWeight: tab === t.id ? 600 : 500 }}>{t.label}</span>
            </button>
          ))}
          <button
            onClick={() => setMoreOpen(true)}
            className="flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl"
            style={{
              background: moreOpen ? "#9146FF" : "transparent",
              color: !MOBILE_MAIN.includes(tab) ? "#9146FF" : "#8A8A8F",
            }}
          >
            <span style={{ fontSize: "14px" }}>⋯</span>
            <span className="text-[10px]" style={{ fontWeight: 500 }}>Ещё</span>
          </button>
        </div>
      </div>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("Bone OS поймал ошибку:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center px-6" style={{ background: "#0F0518" }}>
          <div className="flex flex-col items-center gap-4 text-center" style={{ maxWidth: "360px" }}>
            <BoneLogo height={30} />
            <div className="text-sm" style={{ color: "#9B93AB", lineHeight: 1.6 }}>
              Что-то пошло не так на этом экране. Данные в безопасности — они сохранены.
            </div>
            <button
              onClick={() => window.location.reload()}
              className="text-sm px-4 py-2.5 rounded-xl font-medium"
              style={{ background: "#9146FF", color: "#0F0518" }}
            >
              Перезагрузить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function BoneOS() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <ConfirmProvider>
          <BoneOSInner />
        </ConfirmProvider>
      </StoreProvider>
    </ErrorBoundary>
  );
}
