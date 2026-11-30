/* Сегодня — только то, что требует действия. Всё считается из данных. */
import React, { useState } from "react";
import CONFIG from "../config";
import { useStore, useMoney } from "../store";
import { Card, PageHeader, SectionTitle, Badge, Progress, NumInput, IconButton, field, useFlash } from "../ui";
import { Icon, IconTile } from "../icons";
import { today, toDay, startOfWeek, addDays, daysFromToday, dueLabel, fmtDay, fmtToday } from "../lib/dates";
import {
  isPublished, isPaid, nextStatus, stepFor, statusPatch, weekFacts, sumByCurrency,
  fmtMoney, newContent, pillarsWith,
} from "../lib/domain";

export default function Today({ go }) {
  const { data, content: contentApi, projects: projectsApi, setObjectField } = useStore();
  const { content, projects, tgPosts, outreach, weeklyTargets, pillarOverrides } = data;
  const pillars = pillarsWith(pillarOverrides);
  const money = useMoney();

  /* Клиенты: просрочено или срок в ближайшие 3 дня */
  const urgent = projects
    .filter((p) => !isPaid(p) && !p.archived && p.deadline && p.status !== "Сдано")
    .map((p) => ({ p, days: daysFromToday(p.deadline) }))
    .filter((x) => x.days !== null && x.days <= 3)
    .sort((a, b) => a.days - b.days);

  /* Сдано, но деньги не пришли */
  const awaiting = projects.filter((p) => !isPaid(p) && !p.archived && p.status === "Сдано");

  /* Контент: просрочено + ближайшие 7 дней + начатое без даты */
  const planned = content
    .filter((c) => !isPublished(c) && c.date && c.status !== "Идея")
    .map((c) => ({ c, days: daysFromToday(c.date) }))
    .filter((x) => x.days !== null && x.days <= 6)
    .sort((a, b) => a.days - b.days);
  const undated = content.filter((c) => !isPublished(c) && !c.date && c.status !== "Идея");
  // Идея — ещё не план, даже если ей когда-то поставили дату
  const ideas = content.filter((c) => c.status === "Идея");

  /* Неделя */
  const weekStart = startOfWeek();
  const facts = weekFacts({ content, tgPosts, outreach }, weekStart, addDays(weekStart, 6));

  /* Следующий ролик — главное на экране */
  const queue = [...planned.map((x) => x.c), ...undated];
  const nextVideo = queue[0] || null;
  const rest = queue.slice(1);
  const lastPub = content
    .filter(isPublished)
    .map((c) => c.publishedDate || c.date)
    .filter(Boolean)
    .sort()
    .pop();
  const sinceLast = lastPub ? -daysFromToday(lastPub) : null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Сегодня" subtitle={fmtToday()} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-6 lg:items-start">
      <div className="flex flex-col gap-4 min-w-0">
      <NextVideo
        c={nextVideo}
        pillar={nextVideo && pillars.find((p) => p.id === nextVideo.pillarId)}
        ideas={ideas}
        sinceLast={sinceLast}
        onAdvance={(c, next) => contentApi.update(c.id, statusPatch(c, next))}
        onPlan={(c) => contentApi.update(c.id, { date: toTomorrow(), status: "Сценарий" })}
        onOpen={() => go("content")}
      />

      <QuickIdea onAdd={(title) => contentApi.add(newContent({ title }))} />

      {rest.length > 0 && (
        <>
          <SectionTitle icon="list" right={<IconButton icon="chevron" label="Весь план" onClick={() => go("content")} />}>
            Дальше в плане
          </SectionTitle>
          <Card className="divide-y divide-white/[0.05]">
            {rest.map((c) => {
              const days = c.date ? daysFromToday(c.date) : null;
              const next = nextStatus(c.status);
              const pillar = pillars.find((p) => p.id === c.pillarId);
              return (
                <Row
                  key={c.id}
                  dot={pillar?.color}
                  title={c.title || "Без названия"}
                  sub={stepFor(c.status)}
                  meta={
                    <span className="flex items-center gap-1.5">
                      <Badge color="#B892F2">{c.status}</Badge>
                      {c.date && (
                        <span className={days < 0 ? "text-bad" : days === 0 ? "text-warn" : "text-mute"}>
                          {days <= 1 ? dueLabel(days) : fmtDay(c.date)}
                        </span>
                      )}
                    </span>
                  }
                  action={next && {
                    label: next === "Опубликовано" ? "Вышло" : `→ ${next}`,
                    tone: next === "Опубликовано" ? "ok" : "accent",
                    onClick: () => contentApi.update(c.id, statusPatch(c, next)),
                  }}
                />
              );
            })}
          </Card>
        </>
      )}

      </div>
      <div className="flex flex-col gap-4 min-w-0">
      {/* Клиенты */}
      {(urgent.length > 0 || awaiting.length > 0) && (
        <>
          <SectionTitle icon="clients" right={<IconButton icon="chevron" label="Все клиенты" onClick={() => go("clients")} />}>
            Клиенты
          </SectionTitle>
          <Card className="divide-y divide-white/[0.05]">
            {urgent.map(({ p, days }) => (
              <Row
                key={p.id}
                title={p.client || "Без имени"}
                sub={p.videoTitle || p.service}
                meta={<span className={days < 0 ? "text-bad" : days === 0 ? "text-warn" : "text-sub"}>{dueLabel(days)}</span>}
                action={{ label: "Сдал", onClick: () => projectsApi.update(p.id, { status: "Сдано" }) }}
              />
            ))}
            {awaiting.map((p) => (
              <Row
                key={p.id}
                title={p.client || "Без имени"}
                sub={`ждёт оплаты · ${fmtMoney(p.payment, p.currency)}`}
                meta={<span className="text-warn">напомнить</span>}
                action={{
                  label: "Оплачено",
                  tone: "ok",
                  onClick: () => projectsApi.update(p.id, { paid: true, status: "Оплачено", paidDate: today() }),
                }}
              />
            ))}
          </Card>
          {awaiting.length > 1 && (
            <p className="text-[12px] text-mute px-1 -mt-2">Всего ждёшь: {money.fmt(sumByCurrency(awaiting))}</p>
          )}
        </>
      )}

      {/* Недельный ритм */}
      <SectionTitle icon="calendar">Эта неделя</SectionTitle>
      <Card className="p-4 flex flex-col gap-3.5">
        {CONFIG.weeklyGoals.map((g) => {
          const target = Number(weeklyTargets[g.id]) || 0;
          const actual = facts[g.id] || 0;
          const done = target > 0 && actual >= target;
          return (
            <div key={g.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[14px]">
                <span className={done ? "text-ok" : "text-ink"}>{done ? "✓ " : ""}{g.label}</span>
                <span className="num flex items-center gap-1 text-sub">
                  <span className={done ? "text-ok" : "text-ink"}>{actual}</span>
                  <span>/</span>
                  <NumInput
                    value={target}
                    onCommit={(v) => setObjectField("weeklyTargets", g.id, Number(v) || 0)}
                    className="w-8 bg-transparent text-sub rounded focus:bg-field"
                  />
                </span>
              </div>
              <Progress value={actual} max={target} color={done ? "#3D9A5C" : "#9146FF"} />
            </div>
          );
        })}
      </Card>
      </div>
      </div>
    </div>
  );
}

const toTomorrow = () => toDay(addDays(new Date(), 1));

/* Один ролик, над которым работаешь сейчас, и один конкретный шаг */
function NextVideo({ c, pillar, ideas, sinceLast, onAdvance, onPlan, onOpen }) {
  const gap = sinceLast !== null && sinceLast >= 7
    ? `Последний ролик вышел ${sinceLast} дн назад.`
    : sinceLast === null ? "Роликов ещё не было." : "";

  if (!c) {
    return (
      <Card className="p-5 bg-gradient-to-br from-accent/15 to-card border-accent/30">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-accent2 mb-1"><Icon name="video" size={15} />Следующий ролик</div>
        <div className="text-[18px] font-medium text-ink">Ещё не выбран</div>
        <p className="text-[14px] text-sub mt-1 leading-relaxed">
          {gap} {ideas.length ? "Возьми одну идею на завтра — маленький ролик на 30–60 секунд." : "Запиши идею ниже — например, приём из последнего клиентского проекта."}
        </p>
        {ideas.length > 0 && (
          <div className="flex flex-col gap-2 mt-3">
            {ideas.slice(0, 3).map((i) => (
              <div key={i.id} className="flex items-center gap-2">
                <span className="text-[14px] text-ink flex-1 min-w-0 truncate">{i.title}</span>
                <button onClick={() => onPlan(i)} className="text-[12px] px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-accent2 flex-shrink-0">
                  на завтра
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    );
  }

  const days = c.date ? daysFromToday(c.date) : null;
  const next = nextStatus(c.status);
  return (
    <Card className="p-5 bg-gradient-to-br from-accent/15 to-card border-accent/30">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-accent2"><Icon name="video" size={15} />Следующий ролик</span>
        {c.date && (
          <span className={`text-[12px] ${days < 0 ? "text-bad" : days <= 1 ? "text-warn" : "text-sub"}`}>
            {days <= 1 ? dueLabel(days) : fmtDay(c.date)}
          </span>
        )}
      </div>
      <button onClick={onOpen} className="text-left flex items-center gap-2">
        {pillar && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: pillar.color }} />}
        <span className="text-[18px] font-medium text-ink leading-snug">{c.title || "Без названия"}</span>
      </button>
      <p className="text-[14px] text-sub mt-2 flex items-center gap-2"><Icon name="arrow" size={15} />{stepFor(c.status)}</p>
      {gap && <p className="text-[12px] text-mute mt-1 flex items-center gap-1.5"><Icon name="clock" size={13} />{gap}</p>}
      {next && (
        <button
          onClick={() => onAdvance(c, next)}
          className={`mt-4 w-full py-3 rounded-xl font-medium ${next === "Опубликовано" ? "bg-ok text-white" : "bg-accent text-white"}`}
        >
          {next === "Опубликовано" ? "Вышло ✓" : `Готово → ${next}`}
        </button>
      )}
    </Card>
  );
}

function QuickIdea({ onAdd }) {
  const [text, setText] = useState("");
  const [flash, fire] = useFlash();
  const submit = () => {
    const v = text.trim();
    if (!v) return;
    onAdd(v);
    setText("");
    fire();
  };
  return (
    <div className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
        placeholder="Идея для ролика"
        className={field}
      />
      <button onClick={submit} aria-label="Добавить идею" className={`px-3.5 rounded-xl font-semibold flex-shrink-0 ${flash ? "bg-ok text-white" : "bg-accent text-white"}`}>
        <Icon name={flash ? "check" : "plus"} size={20} stroke={2} />
      </button>
    </div>
  );
}

function Row({ dot, title, sub, meta, action }) {
  const tones = {
    accent: "bg-accent/15 text-accent2",
    ok: "bg-ok/20 text-ok",
  };
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      {dot && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: dot }} />}
      <div className="flex-1 min-w-0">
        <div className="text-[15px] text-ink font-medium truncate">{title}</div>
        {sub && <div className="text-[13px] text-mute truncate">{sub}</div>}
        {meta && <div className="text-[12px] mt-1">{meta}</div>}
      </div>
      {action && (
        <button
          onClick={action.onClick}
          className={`text-[13px] px-3 py-2 rounded-lg font-semibold flex-shrink-0 ${tones[action.tone || "accent"]}`}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
