/* Контент: от идеи до публикации. Без ручного ввода просмотров. */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore } from "../store";
import { Card, PageHeader, Chip, Badge, Segmented, Empty, EditableText, DeleteButton, Button, Label, field } from "../ui";
import { ScriptButton } from "./Script";
import { today, toDay, parseDay, daysFromToday, dueLabel, fmtDay, MONTHS, WEEKDAYS } from "../lib/dates";
import { platformsOf, isPublished, pubDate, nextStatus, stepFor, statusPatch, pillarsWith, newContent, statusIndex } from "../lib/domain";

export default function Content() {
  const { data, content: api } = useStore();
  const { content, pillarOverrides } = data;
  const pillars = pillarsWith(pillarOverrides);
  const [view, setView] = useState("list");
  const [filter, setFilter] = useState("active");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState(null);

  const counts = {
    active: content.filter((c) => !isPublished(c)).length,
    all: content.length,
    ...Object.fromEntries(CONFIG.statuses.map((s) => [s.id, content.filter((c) => c.status === s.id).length])),
  };

  const filtered = content.filter((c) => {
    if (filter === "active") return !isPublished(c);
    if (filter === "all") return true;
    return c.status === filter;
  });

  // В работе — по дате (без даты в конце, дальше по стадии); опубликованное — свежее сверху
  const sorted = [...filtered].sort((a, b) => {
    const pa = isPublished(a), pb = isPublished(b);
    if (pa !== pb) return pa ? 1 : -1;
    if (pa) return pubDate(b).localeCompare(pubDate(a));
    if (a.date && b.date) return a.date.localeCompare(b.date);
    if (a.date || b.date) return a.date ? -1 : 1;
    return statusIndex(b.status) - statusIndex(a.status);
  });

  const add = (item) => {
    const id = api.add(item);
    setAdding(false);
    setOpenId(id);
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Контент"
        subtitle={`${counts.active} в работе · ${counts["Опубликовано"]} вышло`}
        action={<Button onClick={() => setAdding((s) => !s)}>{adding ? "Закрыть" : "+ Ролик"}</Button>}
      />

      {adding && <AddForm pillars={pillars} onAdd={add} />}

      <Segmented
        items={[{ id: "list", label: "Список" }, { id: "month", label: "Календарь" }]}
        value={view}
        onChange={setView}
      />

      {view === "month" ? (
        <MonthView content={content} pillars={pillars} onAdd={(date) => add(newContent({ title: "Новый ролик", date, status: "Сценарий" }))} onOpen={(id) => { setView("list"); setFilter("all"); setOpenId(id); }} />
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
            <Chip active={filter === "active"} onClick={() => setFilter("active")}>В работе {counts.active}</Chip>
            {CONFIG.statuses.map((s) => (
              <Chip key={s.id} active={filter === s.id} onClick={() => setFilter(s.id)}>
                {s.id} {counts[s.id]}
              </Chip>
            ))}
            <Chip active={filter === "all"} onClick={() => setFilter("all")}>Все {counts.all}</Chip>
          </div>

          <div className="flex flex-col gap-2">
            {sorted.map((c) => (
              <ContentCard
                key={c.id}
                c={c}
                pillars={pillars}
                open={openId === c.id}
                onToggle={() => setOpenId(openId === c.id ? null : c.id)}
              />
            ))}
            {sorted.length === 0 && (
              <Empty icon="🎬" title="Пусто" hint="Нажми «+ Ролик» или запиши идею на экране «Сегодня»." />
            )}
          </div>
        </>
      )}
    </div>
  );
}

function AddForm({ pillars, onAdd }) {
  const [f, setF] = useState(newContent());
  const submit = () => {
    if (!f.title.trim()) return;
    onAdd({ ...f, title: f.title.trim(), status: f.date && f.status === "Идея" ? "Сценарий" : f.status });
  };
  return (
    <Card className="p-4 flex flex-col gap-3 animate-rise">
      <input autoFocus placeholder="О чём ролик" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })}
        onKeyDown={(e) => { if (e.key === "Enter") submit(); }} className={field} />
      <input placeholder="Хук — первая фраза (необязательно)" value={f.hook} onChange={(e) => setF({ ...f, hook: e.target.value })} className={field} />
      <FormatPicker value={f.format} onChange={(format) => setF({ ...f, format, platforms: format === "long" ? ["YouTube"] : [...CONFIG.shortPlatforms] })} />
      <div className="grid grid-cols-2 gap-2">
        <select value={f.pillarId} onChange={(e) => setF({ ...f, pillarId: e.target.value })} className={field}>
          {pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={`${field} num`} />
      </div>
      <p className="text-[12px] text-mute -mt-1">Без даты — сохранится как идея. С датой — попадёт в план и на экран «Сегодня».</p>
      <Button variant="ok" className="py-3" onClick={submit}>Сохранить</Button>
    </Card>
  );
}

function FormatPicker({ value, onChange }) {
  return (
    <div className="flex gap-1.5">
      {CONFIG.contentFormats.map((fmt) => {
        const on = (value || "short") === fmt.id;
        return (
          <button key={fmt.id} type="button" onClick={() => onChange(fmt.id)}
            className="flex-1 text-[13px] py-2 rounded-xl border"
            style={{ background: on ? fmt.color : "transparent", borderColor: on ? fmt.color : "#2E1B47", color: on ? "#fff" : "#A59CAF", fontWeight: on ? 600 : 500 }}>
            {fmt.label}
          </button>
        );
      })}
    </div>
  );
}

function ContentCard({ c, pillars, open, onToggle }) {
  const { content: api } = useStore();
  const pillar = pillars.find((p) => p.id === c.pillarId);
  const fmt = CONFIG.contentFormats.find((f) => f.id === (c.format || "short"));
  const platforms = platformsOf(c);
  const published = isPublished(c);
  const next = nextStatus(c.status);
  const days = !published && c.date ? daysFromToday(c.date) : null;
  const overdue = days !== null && days < 0;

  const togglePlatform = (pl) => {
    const nextList = platforms.includes(pl) ? platforms.filter((x) => x !== pl) : [...platforms, pl];
    api.update(c.id, { platforms: nextList, platform: nextList[0] || "" });
  };

  return (
    <Card className={`overflow-hidden ${overdue ? "border-bad/40" : ""}`}>
      {/* Свёрнутая строка */}
      <div className="flex items-center gap-3 px-4 py-3">
        <button type="button" onClick={onToggle} className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: pillar?.color || "#6B6478" }} />
            <span className={`text-[15px] font-medium truncate ${published ? "text-sub" : "text-ink"}`}>{c.title || "Без названия"}</span>
          </div>
          <div className="flex items-center gap-2 mt-1 text-[12px] flex-wrap">
            <Badge color={published ? "#3D9A5C" : "#B892F2"}>{c.status}</Badge>
            <span style={{ color: fmt?.color }}>{fmt?.label}</span>
            {published && pubDate(c) && <span className="text-mute">{fmtDay(pubDate(c))}</span>}
            {!published && c.date && (
              <span className={overdue ? "text-bad" : days <= 1 ? "text-warn" : "text-mute"}>
                {days <= 1 ? dueLabel(days) : fmtDay(c.date)}
              </span>
            )}
          </div>
        </button>
        {next && (
          <button
            type="button"
            onClick={() => api.update(c.id, statusPatch(c, next))}
            title={stepFor(c.status)}
            className={`text-[12px] px-2.5 py-2 rounded-lg font-semibold flex-shrink-0 ${next === "Опубликовано" ? "bg-ok/20 text-ok" : "bg-accent/15 text-accent2"}`}
          >
            {next === "Опубликовано" ? "Вышло" : `→ ${next}`}
          </button>
        )}
      </div>

      {/* Развёрнутая карточка */}
      {open && (
        <div className="px-4 pb-4 pt-1 flex flex-col gap-3 border-t border-white/[0.05] animate-rise">
          <EditableText value={c.title} onSave={(v) => api.update(c.id, { title: v })} className="text-[16px] font-semibold text-ink mt-2" placeholder="Название" />
          <div className="flex flex-col gap-1">
            <Label>Хук</Label>
            <EditableText value={c.hook} onSave={(v) => api.update(c.id, { hook: v })} className="text-[14px] text-sub italic" placeholder="+ первая фраза ролика" />
          </div>
          {!published && stepFor(c.status) && (
            <div className="text-[13px] text-accent2 bg-accent/10 rounded-lg px-3 py-2">Следующий шаг: {stepFor(c.status)}</div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label>Стадия</Label>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {CONFIG.statuses.map((s) => (
                <Chip key={s.id} active={c.status === s.id} color={s.id === "Опубликовано" ? "#3D9A5C" : "#9146FF"} onClick={() => api.update(c.id, statusPatch(c, s.id))}>
                  {s.id}
                </Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label>{published ? "Вышло" : "Дата выхода"}</Label>
              <input
                type="date"
                value={published ? pubDate(c) : c.date || ""}
                onChange={(e) => api.update(c.id, published ? { publishedDate: e.target.value } : { date: e.target.value })}
                className={`${field} num py-2`}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Рубрика</Label>
              <select value={c.pillarId} onChange={(e) => api.update(c.id, { pillarId: e.target.value })} className={`${field} py-2`}>
                {pillars.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>

          <FormatPicker value={c.format} onChange={(format) => api.update(c.id, { format })} />

          <div className="flex flex-col gap-1.5">
            <Label>Где выходит</Label>
            <div className="flex gap-1.5 flex-wrap">
              {CONFIG.platforms.map((pl) => (
                <Chip key={pl} active={platforms.includes(pl)} onClick={() => togglePlatform(pl)}>{pl}</Chip>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <ScriptButton item={c} onSave={(script) => api.update(c.id, { script })} />
            <DeleteButton what="ролик" onDelete={() => api.remove(c.id)} />
          </div>
        </div>
      )}
    </Card>
  );
}

function MonthView({ content, pillars, onAdd, onOpen }) {
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(null);
  const now = new Date();
  const year = new Date(now.getFullYear(), now.getMonth() + offset, 1).getFullYear();
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1).getMonth();

  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => toDay(new Date(year, month, i + 1)))];

  // Опубликованное показываем в день выхода, остальное — в день плана
  const dayOf = (c) => (isPublished(c) ? pubDate(c) : c.date);
  const byDay = (d) => content.filter((c) => dayOf(c) === d);
  const monthCount = content.filter((c) => {
    const d = parseDay(dayOf(c));
    return d && d.getFullYear() === year && d.getMonth() === month;
  }).length;
  const t = today();
  const selectedItems = selected ? byDay(selected) : [];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <button onClick={() => { setOffset((m) => m - 1); setSelected(null); }} className="w-10 h-10 rounded-xl bg-card border border-line text-sub">‹</button>
        <div className="text-center">
          <div className="text-[15px] font-semibold text-ink">{MONTHS[month]} {year}</div>
          <div className="num text-[12px] text-mute">{monthCount} роликов</div>
        </div>
        <button onClick={() => { setOffset((m) => m + 1); setSelected(null); }} className="w-10 h-10 rounded-xl bg-card border border-line text-sub">›</button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => <div key={w} className="text-center text-[11px] text-mute py-1">{w}</div>)}
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} />;
          const items = byDay(d);
          const isToday = d === t;
          const isSel = d === selected;
          return (
            <button
              key={d}
              onClick={() => setSelected(isSel ? null : d)}
              className={`rounded-lg p-1 min-h-[54px] flex flex-col gap-0.5 items-stretch border ${isSel ? "bg-accent border-accent" : isToday ? "bg-accent/15 border-accent" : "bg-card border-line"}`}
            >
              <span className={`num text-[11px] text-left ${isSel ? "text-white font-semibold" : isToday ? "text-accent2 font-semibold" : "text-sub"}`}>{parseDay(d).getDate()}</span>
              <div className="flex flex-wrap gap-0.5">
                {items.slice(0, 4).map((c) => (
                  <span key={c.id} className="w-1.5 h-1.5 rounded-full" style={{ background: isPublished(c) ? "#3D9A5C" : pillars.find((p) => p.id === c.pillarId)?.color || "#6B6478" }} />
                ))}
                {items.length > 4 && <span className="text-[8px] text-mute leading-none">+{items.length - 4}</span>}
              </div>
            </button>
          );
        })}
      </div>

      {selected && (
        <Card className="p-4 animate-rise">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[15px] font-semibold text-ink">{fmtDay(selected)}</span>
            <Button className="text-[13px] px-3 py-1.5" onClick={() => onAdd(selected)}>+ Ролик</Button>
          </div>
          {selectedItems.length === 0 ? (
            <p className="text-[13px] text-mute">Пусто.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {selectedItems.map((c) => (
                <button key={c.id} onClick={() => onOpen(c.id)} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-field text-left">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: pillars.find((p) => p.id === c.pillarId)?.color }} />
                  <span className="text-[14px] text-ink flex-1 truncate">{c.title}</span>
                  <Badge color={isPublished(c) ? "#3D9A5C" : "#B892F2"}>{c.status}</Badge>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
